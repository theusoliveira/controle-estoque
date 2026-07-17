import {
  pgTable,
  text,
  integer,
  decimal,
  timestamp,
  serial,
  boolean,
  pgEnum,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const movimentacaoTipoEnum = pgEnum('movimentacao_tipo', ['entrada', 'saida']);
export const organizacaoPapelEnum = pgEnum('organizacao_papel', ['admin', 'membro']);
export const tipoDocumentoEnum = pgEnum('tipo_documento', ['cnpj', 'cpf']);

// ---------------------------------------------------------------------------
// Organizações e autenticação
// ---------------------------------------------------------------------------

export const organizacoes = pgTable('organizacoes', {
  id: serial('id').primaryKey(),
  nome: text('nome').notNull(),
  slug: text('slug').notNull().unique(),
  ativa: boolean('ativa').notNull().default(true),

  // Documento (CNPJ ou CPF, para organizações de pessoa física)
  tipoDocumento: tipoDocumentoEnum('tipo_documento'),
  documento: text('documento'),

  // Contato
  telefone: text('telefone'),

  // Endereço
  cep: text('cep'),
  logradouro: text('logradouro'),
  numero: text('numero'),
  complemento: text('complemento'),
  bairro: text('bairro'),
  cidade: text('cidade'),
  uf: text('uf'),

  // Responsável pela organização
  responsavelNome: text('responsavel_nome'),
  responsavelEmail: text('responsavel_email'),
  responsavelTelefone: text('responsavel_telefone'),

  observacoes: text('observacoes'),

  criadoEm: timestamp('criado_em').defaultNow().notNull(),
}, (table) => ({
  documentoIdx: uniqueIndex('organizacoes_documento_idx').on(table.documento),
}));

export const usuarios = pgTable('usuarios', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  nome: text('nome').notNull(),
  email: text('email').notNull().unique(),
  senhaHash: text('senha_hash').notNull(),
  superAdmin: boolean('super_admin').notNull().default(false),
  ativo: boolean('ativo').notNull().default(true),
  // Controle de tentativas de login para mitigar força bruta (ver lib/auth/rate-limit.ts)
  tentativasLoginFalhas: integer('tentativas_login_falhas').notNull().default(0),
  bloqueadoAte: timestamp('bloqueado_ate'),
  criadoEm: timestamp('criado_em').defaultNow().notNull(),
});

// Vínculo N:N entre usuários e organizações, com papel por organização
export const usuariosOrganizacoes = pgTable(
  'usuarios_organizacoes',
  {
    id: serial('id').primaryKey(),
    usuarioId: text('usuario_id')
      .notNull()
      .references(() => usuarios.id, { onDelete: 'cascade' }),
    organizacaoId: integer('organizacao_id')
      .notNull()
      .references(() => organizacoes.id, { onDelete: 'cascade' }),
    papel: organizacaoPapelEnum('papel').notNull().default('membro'),
    criadoEm: timestamp('criado_em').defaultNow().notNull(),
  },
  (table) => ({
    usuarioOrgUnica: uniqueIndex('usuarios_organizacoes_usuario_org_idx').on(
      table.usuarioId,
      table.organizacaoId
    ),
    organizacaoIdx: index('usuarios_organizacoes_organizacao_idx').on(table.organizacaoId),
  })
);

// Convites pendentes (usuário ainda não existe ou está sendo adicionado a uma nova organização)
export const convites = pgTable(
  'convites',
  {
    id: serial('id').primaryKey(),
    email: text('email').notNull(),
    organizacaoId: integer('organizacao_id')
      .notNull()
      .references(() => organizacoes.id, { onDelete: 'cascade' }),
    papel: organizacaoPapelEnum('papel').notNull().default('membro'),
    token: text('token').notNull().unique(),
    criadoPorUsuarioId: text('criado_por_usuario_id').references(() => usuarios.id, {
      onDelete: 'set null',
    }),
    expiraEm: timestamp('expira_em').notNull(),
    aceitoEm: timestamp('aceito_em'),
    criadoEm: timestamp('criado_em').defaultNow().notNull(),
  },
  (table) => ({
    tokenIdx: index('convites_token_idx').on(table.token),
    emailOrgIdx: index('convites_email_organizacao_idx').on(table.email, table.organizacaoId),
  })
);

// ---------------------------------------------------------------------------
// Domínio: estoque (agora escopado por organização)
// ---------------------------------------------------------------------------

export const categorias = pgTable(
  'categorias',
  {
    id: serial('id').primaryKey(),
    organizacaoId: integer('organizacao_id')
      .notNull()
      .references(() => organizacoes.id, { onDelete: 'cascade' }),
    nome: text('nome').notNull(),
    descricao: text('descricao'),
    criadoEm: timestamp('criado_em').defaultNow().notNull(),
  },
  (table) => ({
    organizacaoIdx: index('categorias_organizacao_idx').on(table.organizacaoId),
    nomePorOrgUnico: uniqueIndex('categorias_organizacao_nome_idx').on(
      table.organizacaoId,
      table.nome
    ),
  })
);

export const produtos = pgTable(
  'produtos',
  {
    id: serial('id').primaryKey(),
    organizacaoId: integer('organizacao_id')
      .notNull()
      .references(() => organizacoes.id, { onDelete: 'cascade' }),
    nome: text('nome').notNull(),
    descricao: text('descricao'),
    categoriaId: integer('categoria_id').references(() => categorias.id),
    marca: text('marca'),
    sku: text('sku'),
    lote: text('lote'),
    validade: timestamp('validade'),
    preco: decimal('preco', { precision: 10, scale: 2 }),
    precoCusto: decimal('preco_custo', { precision: 10, scale: 2 }),
    quantidade: integer('quantidade').notNull().default(0),
    quantidadeMinima: integer('quantidade_minima').default(0),
    unidade: text('unidade').default('un'),
    localizacao: text('localizacao'),
    numeroNota: text('numero_nota'),
    fornecedor: text('fornecedor'),
    observacoes: text('observacoes'),
    ativo: integer('ativo').notNull().default(1),
    criadoEm: timestamp('criado_em').defaultNow().notNull(),
    atualizadoEm: timestamp('atualizado_em').defaultNow().notNull(),
  },
  (table) => ({
    organizacaoIdx: index('produtos_organizacao_idx').on(table.organizacaoId),
    nomeIdx: index('produtos_nome_idx').on(table.nome),
    categoriaIdx: index('produtos_categoria_idx').on(table.categoriaId),
    skuIdx: index('produtos_sku_idx').on(table.sku),
    skuPorOrgUnico: uniqueIndex('produtos_organizacao_sku_idx').on(
      table.organizacaoId,
      table.sku
    ),
  })
);

export const movimentacoes = pgTable(
  'movimentacoes',
  {
    id: serial('id').primaryKey(),
    organizacaoId: integer('organizacao_id')
      .notNull()
      .references(() => organizacoes.id, { onDelete: 'cascade' }),
    produtoId: integer('produto_id')
      .notNull()
      .references(() => produtos.id),
    tipo: movimentacaoTipoEnum('tipo').notNull(),
    quantidade: integer('quantidade').notNull(),
    quantidadeAnterior: integer('quantidade_anterior').notNull(),
    quantidadeNova: integer('quantidade_nova').notNull(),
    motivo: text('motivo'),
    numeroNota: text('numero_nota'),
    responsavel: text('responsavel'),
    observacoes: text('observacoes'),
    criadoEm: timestamp('criado_em').defaultNow().notNull(),
  },
  (table) => ({
    organizacaoIdx: index('movimentacoes_organizacao_idx').on(table.organizacaoId),
    produtoIdx: index('movimentacoes_produto_idx').on(table.produtoId),
    tipoIdx: index('movimentacoes_tipo_idx').on(table.tipo),
    criadoEmIdx: index('movimentacoes_criado_em_idx').on(table.criadoEm),
  })
);

// ---------------------------------------------------------------------------
// Relations
// ---------------------------------------------------------------------------

export const organizacoesRelations = relations(organizacoes, ({ many }) => ({
  membros: many(usuariosOrganizacoes),
  convites: many(convites),
  categorias: many(categorias),
  produtos: many(produtos),
  movimentacoes: many(movimentacoes),
}));

export const usuariosRelations = relations(usuarios, ({ many }) => ({
  organizacoes: many(usuariosOrganizacoes),
}));

export const usuariosOrganizacoesRelations = relations(usuariosOrganizacoes, ({ one }) => ({
  usuario: one(usuarios, {
    fields: [usuariosOrganizacoes.usuarioId],
    references: [usuarios.id],
  }),
  organizacao: one(organizacoes, {
    fields: [usuariosOrganizacoes.organizacaoId],
    references: [organizacoes.id],
  }),
}));

export const convitesRelations = relations(convites, ({ one }) => ({
  organizacao: one(organizacoes, {
    fields: [convites.organizacaoId],
    references: [organizacoes.id],
  }),
  criadoPor: one(usuarios, {
    fields: [convites.criadoPorUsuarioId],
    references: [usuarios.id],
  }),
}));

export const produtosRelations = relations(produtos, ({ one, many }) => ({
  categoria: one(categorias, {
    fields: [produtos.categoriaId],
    references: [categorias.id],
  }),
  organizacao: one(organizacoes, {
    fields: [produtos.organizacaoId],
    references: [organizacoes.id],
  }),
  movimentacoes: many(movimentacoes),
}));

export const categoriasRelations = relations(categorias, ({ one, many }) => ({
  organizacao: one(organizacoes, {
    fields: [categorias.organizacaoId],
    references: [organizacoes.id],
  }),
  produtos: many(produtos),
}));

export const movimentacoesRelations = relations(movimentacoes, ({ one }) => ({
  produto: one(produtos, {
    fields: [movimentacoes.produtoId],
    references: [produtos.id],
  }),
  organizacao: one(organizacoes, {
    fields: [movimentacoes.organizacaoId],
    references: [organizacoes.id],
  }),
}));

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type Organizacao = typeof organizacoes.$inferSelect;
export type NovaOrganizacao = typeof organizacoes.$inferInsert;
export type Usuario = typeof usuarios.$inferSelect;
export type NovoUsuario = typeof usuarios.$inferInsert;
export type UsuarioOrganizacao = typeof usuariosOrganizacoes.$inferSelect;
export type Convite = typeof convites.$inferSelect;
export type NovoConvite = typeof convites.$inferInsert;

export type Categoria = typeof categorias.$inferSelect;
export type NovaCategoria = typeof categorias.$inferInsert;
export type Produto = typeof produtos.$inferSelect;
export type NovoProduto = typeof produtos.$inferInsert;
export type Movimentacao = typeof movimentacoes.$inferSelect;
export type NovaMovimentacao = typeof movimentacoes.$inferInsert;

export type ProdutoComCategoria = Produto & {
  categoria: Categoria | null;
};

export type MovimentacaoComProduto = Movimentacao & {
  produto: Produto;
};

export type OrganizacaoComPapel = Organizacao & {
  papel: 'admin' | 'membro';
};
