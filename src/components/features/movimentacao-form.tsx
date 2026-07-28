'use client';

import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { schemaMovimentacao, type MovimentacaoFormData } from '@/lib/validations';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import type { Movimentacao } from '@/lib/db/schema';

/**
 * Só o que o seletor e o resumo de saldo precisam. Tipo estrutural em vez de
 * `Produto` completo para que a listagem enxuta também sirva aqui.
 */
type ProdutoSelecionavel = {
  id: number;
  nome: string;
  sku: string | null;
  quantidade: number;
  unidade: string | null;
};
import { cn } from '@/lib/utils';

interface MovimentacaoFormProps {
  produtos: ProdutoSelecionavel[];
  movimentacao?: Movimentacao;
  produtoIdInicial?: number;
  tipoInicial?: 'entrada' | 'saida';
  onSubmit: (data: MovimentacaoFormData) => Promise<void>;
  onCancel: () => void;
  loading?: boolean;
}

export function MovimentacaoForm({
  produtos,
  movimentacao,
  produtoIdInicial,
  tipoInicial,
  onSubmit,
  onCancel,
  loading,
}: MovimentacaoFormProps) {
  const { register, handleSubmit, watch, formState: { errors } } = useForm<MovimentacaoFormData>({
    resolver: zodResolver(schemaMovimentacao) as Resolver<MovimentacaoFormData>,
    defaultValues: movimentacao
      ? {
          produtoId: movimentacao.produtoId,
          tipo: movimentacao.tipo,
          quantidade: movimentacao.quantidade,
          motivo: movimentacao.motivo ?? '',
          numeroNota: movimentacao.numeroNota ?? '',
          responsavel: movimentacao.responsavel ?? '',
          observacoes: movimentacao.observacoes ?? '',
        }
      : {
          produtoId: produtoIdInicial,
          tipo: tipoInicial ?? 'entrada',
        },
  });

  const tipo = watch('tipo');
  const produtoId = watch('produtoId');
  const produtoSelecionado = produtos.find((p) => p.id === Number(produtoId));

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {/* Tipo */}
      <div className="grid grid-cols-2 gap-2">
        {(['entrada', 'saida'] as const).map((t) => (
          <label
            key={t}
            className={cn(
              'flex items-center justify-center gap-2 rounded-lg border-2 py-3 cursor-pointer transition-all',
              tipo === t
                ? t === 'entrada'
                  ? 'border-green-500 bg-green-50 text-green-700'
                  : 'border-red-500 bg-red-50 text-red-700'
                : 'border-slate-200 text-slate-500 hover:border-slate-300'
            )}
          >
            <input type="radio" value={t} className="sr-only" {...register('tipo')} />
            <span className="text-sm font-semibold">
              {t === 'entrada' ? '↑ Entrada' : '↓ Saída'}
            </span>
          </label>
        ))}
      </div>
      {errors.tipo && <p className="text-xs text-red-600">{errors.tipo.message}</p>}

      {/* Produto */}
      <Select
        label="Produto"
        required
        options={produtos.map((p) => ({ value: p.id, label: `${p.nome}${p.sku ? ` (${p.sku})` : ''}` }))}
        placeholder="Selecionar produto..."
        error={errors.produtoId?.message}
        // Campo já travado na edição; o hint explica o porquê, que antes ficava
        // implícito — um select cinza sem motivo parece bug.
        disabled={!!movimentacao}
        hint={movimentacao ? 'Para movimentar outro produto, exclua esta movimentação e registre uma nova.' : undefined}
        {...register('produtoId')}
      />

      {/* Estoque atual */}
      {produtoSelecionado && (
        <div className="rounded-lg bg-slate-50 px-4 py-3 text-sm">
          <span className="text-slate-500">Estoque atual: </span>
          <span className="font-semibold text-slate-900">
            {produtoSelecionado.quantidade} {produtoSelecionado.unidade}
          </span>
        </div>
      )}

      {/* Quantidade */}
      <Input
        label="Quantidade"
        type="number"
        min="1"
        required
        error={errors.quantidade?.message}
        {...register('quantidade')}
        placeholder="0"
      />

      <div className="grid grid-cols-2 gap-3">
        <Input label="Número da Nota" {...register('numeroNota')} placeholder="NF-00000" />
        <Input label="Responsável" {...register('responsavel')} placeholder="Nome do responsável" />
      </div>

      <Input
        label="Motivo"
        {...register('motivo')}
        placeholder={tipo === 'saida' ? 'Ex: Venda, consumo interno...' : 'Ex: Compra, devolução...'}
      />

      <Textarea label="Observações" {...register('observacoes')} placeholder="Informações adicionais..." />

      <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
        <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
        <Button
          type="submit"
          loading={loading}
          className={tipo === 'saida' ? 'bg-red-600 hover:bg-red-700' : ''}
        >
          {movimentacao
            ? 'Salvar Alterações'
            : `Registrar ${tipo === 'entrada' ? 'Entrada' : 'Saída'}`}
        </Button>
      </div>
    </form>
  );
}