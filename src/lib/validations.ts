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

export type ProdutoFormData = z.infer<typeof schemaProduto>;
export type MovimentacaoFormData = z.infer<typeof schemaMovimentacao>;
export type CategoriaFormData = z.infer<typeof schemaCategoria>;