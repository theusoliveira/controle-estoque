import {
  pgTable,
  text,
  integer,
  decimal,
  timestamp,
  serial,
  pgEnum,
  index,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const movimentacaoTipoEnum = pgEnum('movimentacao_tipo', ['entrada', 'saida']);

export const categorias = pgTable('categorias', {
  id: serial('id').primaryKey(),
  nome: text('nome').notNull().unique(),
  descricao: text('descricao'),
  criadoEm: timestamp('criado_em').defaultNow().notNull(),
});

export const produtos = pgTable(
  'produtos',
  {
    id: serial('id').primaryKey(),
    nome: text('nome').notNull(),
    descricao: text('descricao'),
    categoriaId: integer('categoria_id').references(() => categorias.id),
    marca: text('marca'),
    sku: text('sku').unique(),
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
    nomeIdx: index('produtos_nome_idx').on(table.nome),
    categoriaIdx: index('produtos_categoria_idx').on(table.categoriaId),
    skuIdx: index('produtos_sku_idx').on(table.sku),
  })
);

export const movimentacoes = pgTable(
  'movimentacoes',
  {
    id: serial('id').primaryKey(),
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
    produtoIdx: index('movimentacoes_produto_idx').on(table.produtoId),
    tipoIdx: index('movimentacoes_tipo_idx').on(table.tipo),
    criadoEmIdx: index('movimentacoes_criado_em_idx').on(table.criadoEm),
  })
);

// Relations
export const produtosRelations = relations(produtos, ({ one, many }) => ({
  categoria: one(categorias, {
    fields: [produtos.categoriaId],
    references: [categorias.id],
  }),
  movimentacoes: many(movimentacoes),
}));

export const categoriasRelations = relations(categorias, ({ many }) => ({
  produtos: many(produtos),
}));

export const movimentacoesRelations = relations(movimentacoes, ({ one }) => ({
  produto: one(produtos, {
    fields: [movimentacoes.produtoId],
    references: [produtos.id],
  }),
}));

// Types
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
