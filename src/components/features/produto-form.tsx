'use client';

import { useEffect } from 'react';
import { useForm, Controller, type Resolver, type Path } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { schemaProduto, type ProdutoFormData } from '@/lib/validations';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { CurrencyInput } from '@/components/ui/currency-input';
import type { Categoria, Produto } from '@/lib/db/schema';

const UNIDADES = ['un', 'kg', 'g', 'l', 'ml', 'cx', 'pct', 'par', 'rolo', 'mt'];

interface ProdutoFormProps {
  produto?: Produto;
  categorias: Categoria[];
  onSubmit: (data: ProdutoFormData) => Promise<void>;
  onCancel: () => void;
  loading?: boolean;
  /**
   * Erros por campo devolvidos pelo servidor (ex.: SKU duplicado, que só o
   * banco sabe detectar). Aplicados nos inputs correspondentes.
   */
  camposErro?: Record<string, string>;
}

export function ProdutoForm({ produto, categorias, onSubmit, onCancel, loading, camposErro }: ProdutoFormProps) {
  // zodResolver infere seu próprio tipo interno a partir dos `z.preprocess()`
  // do schema (que aceitam string/"" antes de parsear), o que não bate
  // estruturalmente com o tipo já parseado de ProdutoFormData. O cast para
  // `Resolver<ProdutoFormData>` é seguro aqui: em runtime o resolver sempre
  // entrega o formato de ProdutoFormData para o handleSubmit.
  const { register, handleSubmit, control, setError, formState: { errors } } = useForm<ProdutoFormData>({
    resolver: zodResolver(schemaProduto) as Resolver<ProdutoFormData>,
    defaultValues: produto
      ? {
          nome: produto.nome,
          descricao: produto.descricao ?? '',
          categoriaId: produto.categoriaId ?? undefined,
          marca: produto.marca ?? '',
          sku: produto.sku ?? '',
          lote: produto.lote ?? '',
          validade: produto.validade ? new Date(produto.validade).toISOString().split('T')[0] : '',
          preco: produto.preco ? parseFloat(produto.preco) : undefined,
          precoCusto: produto.precoCusto ? parseFloat(produto.precoCusto) : undefined,
          quantidade: produto.quantidade,
          quantidadeMinima: produto.quantidadeMinima ?? 0,
          unidade: produto.unidade ?? 'un',
          localizacao: produto.localizacao ?? '',
          numeroNota: produto.numeroNota ?? '',
          fornecedor: produto.fornecedor ?? '',
          observacoes: produto.observacoes ?? '',
        }
      : { quantidade: 0, quantidadeMinima: 0, unidade: 'un' },
  });

  // Erros vindos do servidor viram erros de campo do formulário, para que
  // apareçam abaixo do input errado em vez de só em um toast passageiro.
  useEffect(() => {
    if (!camposErro) return;
    for (const [campo, mensagem] of Object.entries(camposErro)) {
      setError(campo as Path<ProdutoFormData>, { type: 'server', message: mensagem });
    }
  }, [camposErro, setError]);

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <div>
        <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Informações Básicas</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="col-span-1 sm:col-span-2">
            <Input label="Nome do Produto" required error={errors.nome?.message} {...register('nome')} placeholder="Ex: Detergente Líquido 500ml" />
          </div>
          <Select label="Categoria" options={categorias.map((c) => ({ value: c.id, label: c.nome }))} placeholder="Selecionar..." error={errors.categoriaId?.message} {...register('categoriaId')} />
          <Input label="Marca" error={errors.marca?.message} {...register('marca')} placeholder="Ex: Ypê" />
          <Input label="SKU / Código" error={errors.sku?.message} {...register('sku')} placeholder="Ex: DET-YPE-500" />
          <Input label="Fornecedor" error={errors.fornecedor?.message} {...register('fornecedor')} placeholder="Nome do fornecedor" />
        </div>
      </div>

      <div>
        <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Lote e Validade</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input label="Número do Lote" error={errors.lote?.message} {...register('lote')} placeholder="Ex: L2024001" />
          <Input label="Validade" type="date" error={errors.validade?.message} {...register('validade')} />
          <Input label="Número da Nota Fiscal" error={errors.numeroNota?.message} {...register('numeroNota')} placeholder="Ex: NF-12345" />
        </div>
      </div>

      <div>
        <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Estoque e Preços</h4>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <Input label="Quantidade" type="number" min="0" required error={errors.quantidade?.message} {...register('quantidade')} />
          <Input label="Qtd. Mínima" type="number" min="0" error={errors.quantidadeMinima?.message} {...register('quantidadeMinima')} hint="Alerta de estoque baixo" />
          <div className="col-span-2 sm:col-span-1">
            <Select label="Unidade" options={UNIDADES.map((u) => ({ value: u, label: u }))} error={errors.unidade?.message} {...register('unidade')} />
          </div>
          <Controller
            name="preco"
            control={control}
            render={({ field }) => (
              <CurrencyInput label="Preço de Venda" error={errors.preco?.message} value={field.value ?? null} onValueChange={(v) => field.onChange(v ?? null)} />
            )}
          />
          <Controller
            name="precoCusto"
            control={control}
            render={({ field }) => (
              <CurrencyInput label="Preço de Custo" error={errors.precoCusto?.message} value={field.value ?? null} onValueChange={(v) => field.onChange(v ?? null)} />
            )}
          />
          <Input label="Localização" error={errors.localizacao?.message} {...register('localizacao')} placeholder="Ex: Prateleira A3" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Textarea label="Descrição" {...register('descricao')} placeholder="Descrição detalhada do produto..." />
        <Textarea label="Observações" {...register('observacoes')} placeholder="Informações adicionais..." />
      </div>

      <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
        <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
        <Button type="submit" loading={loading}>
          {produto ? 'Salvar Alterações' : 'Cadastrar Produto'}
        </Button>
      </div>
    </form>
  );
}