import { z } from 'zod';

export const schemaProduto = z.object({
  nome: z.string().min(1, 'Nome é obrigatório').max(255),
  descricao: z.string().optional().nullable(),
  // string vazia ("") vira null em vez de NaN
  categoriaId: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
    z.number().int().positive().nullable().optional()
  ),
  marca: z.preprocess((v) => (v === '' ? null : v), z.string().nullable().optional()),
  sku: z.preprocess((v) => (v === '' ? null : v), z.string().nullable().optional()),
  lote: z.preprocess((v) => (v === '' ? null : v), z.string().nullable().optional()),
  validade: z.preprocess((v) => (v === '' ? null : v), z.string().nullable().optional()),
  preco: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
    z.number().min(0).nullable().optional()
  ),
  precoCusto: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
    z.number().min(0).nullable().optional()
  ),
  quantidade: z.coerce.number().int().min(0).default(0),
  quantidadeMinima: z.coerce.number().int().min(0).default(0),
  unidade: z.string().default('un'),
  localizacao: z.preprocess((v) => (v === '' ? null : v), z.string().nullable().optional()),
  numeroNota: z.preprocess((v) => (v === '' ? null : v), z.string().nullable().optional()),
  fornecedor: z.preprocess((v) => (v === '' ? null : v), z.string().nullable().optional()),
  observacoes: z.preprocess((v) => (v === '' ? null : v), z.string().nullable().optional()),
});

export const schemaMovimentacao = z.object({
  produtoId: z.coerce.number().int().positive('Produto é obrigatório'),
  tipo: z.enum(['entrada', 'saida']),
  quantidade: z.coerce.number().int().positive('Quantidade deve ser maior que zero'),
  motivo: z.preprocess((v) => (v === '' ? null : v), z.string().nullable().optional()),
  numeroNota: z.preprocess((v) => (v === '' ? null : v), z.string().nullable().optional()),
  responsavel: z.preprocess((v) => (v === '' ? null : v), z.string().nullable().optional()),
  observacoes: z.preprocess((v) => (v === '' ? null : v), z.string().nullable().optional()),
});

export const schemaCategoria = z.object({
  nome: z.string().min(1, 'Nome é obrigatório').max(100),
  descricao: z.preprocess((v) => (v === '' ? null : v), z.string().nullable().optional()),
});

function opcional<T extends z.ZodTypeAny>(schema: T) {
  return z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : v),
    schema.nullable().optional()
  );
}

export const schemaOrganizacao = z
  .object({
    nome: z.string().min(2, 'Nome é obrigatório').max(150),
    tipoDocumento: z.preprocess(
      (v) => (v === '' || v === null || v === undefined ? null : v),
      z.enum(['cnpj', 'cpf']).nullable().optional()
    ),
    documento: opcional(z.string().max(30)),
    telefone: opcional(z.string().max(30)),
    cep: opcional(z.string().max(15)),
    logradouro: opcional(z.string().max(200)),
    numero: opcional(z.string().max(20)),
    complemento: opcional(z.string().max(100)),
    bairro: opcional(z.string().max(100)),
    cidade: opcional(z.string().max(100)),
    uf: opcional(z.string().max(2)),
    responsavelNome: opcional(z.string().max(150)),
    responsavelEmail: opcional(z.string().email('E-mail do responsável inválido').max(150)),
    responsavelTelefone: opcional(z.string().max(30)),
    observacoes: opcional(z.string().max(1000)),
  })
  .refine(
    (v) => {
      if (!v.documento) return true;
      const digitos = v.documento.replace(/\D/g, '');
      if (v.tipoDocumento === 'cnpj') return digitos.length === 14;
      if (v.tipoDocumento === 'cpf') return digitos.length === 11;
      // Documento informado sem tipo definido
      return false;
    },
    {
      message: 'Informe o tipo do documento e confira a quantidade de dígitos (CNPJ: 14, CPF: 11)',
      path: ['documento'],
    }
  );

export type OrganizacaoFormData = z.infer<typeof schemaOrganizacao>;

export type ProdutoFormData = z.infer<typeof schemaProduto>;
export type MovimentacaoFormData = z.infer<typeof schemaMovimentacao>;
export type CategoriaFormData = z.infer<typeof schemaCategoria>;