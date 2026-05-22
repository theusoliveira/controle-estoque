import { z } from 'zod';

export const schemaProduto = z.object({
  nome: z.string().min(1, 'Nome é obrigatório').max(255),
  descricao: z.string().optional().nullable(),
  categoriaId: z.coerce.number().optional().nullable(),
  marca: z.string().optional().nullable(),
  sku: z.string().optional().nullable(),
  lote: z.string().optional().nullable(),
  validade: z.string().optional().nullable(),
  preco: z.coerce.number().min(0).optional().nullable(),
  precoCusto: z.coerce.number().min(0).optional().nullable(),
  quantidade: z.coerce.number().int().min(0).default(0),
  quantidadeMinima: z.coerce.number().int().min(0).default(0),
  unidade: z.string().default('un'),
  localizacao: z.string().optional().nullable(),
  numeroNota: z.string().optional().nullable(),
  fornecedor: z.string().optional().nullable(),
  observacoes: z.string().optional().nullable(),
});

export const schemaMovimentacao = z.object({
  produtoId: z.coerce.number().int().positive('Produto é obrigatório'),
  tipo: z.enum(['entrada', 'saida']),
  quantidade: z.coerce.number().int().positive('Quantidade deve ser maior que zero'),
  motivo: z.string().optional().nullable(),
  numeroNota: z.string().optional().nullable(),
  responsavel: z.string().optional().nullable(),
  observacoes: z.string().optional().nullable(),
});

export const schemaCategoria = z.object({
  nome: z.string().min(1, 'Nome é obrigatório').max(100),
  descricao: z.string().optional().nullable(),
});

export type ProdutoFormData = z.infer<typeof schemaProduto>;
export type MovimentacaoFormData = z.infer<typeof schemaMovimentacao>;
export type CategoriaFormData = z.infer<typeof schemaCategoria>;
