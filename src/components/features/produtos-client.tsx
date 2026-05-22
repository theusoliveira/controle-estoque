'use client';

import { useState, useTransition, useCallback } from 'react';
import { Plus, Search, Edit2, TrendingUp, TrendingDown, Trash2, X, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { Spinner } from '@/components/ui/spinner';
import { ProdutoForm } from './produto-form';
import { MovimentacaoForm } from './movimentacao-form';
import { useToast } from '@/components/ui/toast';
import { criarProduto, atualizarProduto, excluirProduto } from '@/actions/produtos';
import { registrarMovimentacao } from '@/actions/movimentacoes';
import type { ProdutoComCategoria, Categoria } from '@/lib/db/schema';
import type { ProdutoFormData, MovimentacaoFormData } from '@/lib/validations';
import { formatarMoeda, formatarData, validadeProxima, estoqueBaixo, cn } from '@/lib/utils';

interface ProdutosClientProps {
  produtos: ProdutoComCategoria[];
  categorias: Categoria[];
}

export function ProdutosClient({ produtos: produtosIniciais, categorias }: ProdutosClientProps) {
  const { toast } = useToast();
  const [, startTransition] = useTransition();

  const [busca, setBusca] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState('');
  const [estoqueBaixoFiltro, setEstoqueBaixoFiltro] = useState(false);
  const [validadeProximaFiltro, setValidadeProximaFiltro] = useState(false);
  const [mostrarFiltros, setMostrarFiltros] = useState(false);

  const [modalProduto, setModalProduto] = useState(false);
  const [modalMovimentacao, setModalMovimentacao] = useState(false);
  const [produtoEditando, setProdutoEditando] = useState<ProdutoComCategoria | null>(null);
  const [produtoMovimentacao, setProdutoMovimentacao] = useState<ProdutoComCategoria | null>(null);
  const [tipoMovimentacao, setTipoMovimentacao] = useState<'entrada' | 'saida'>('entrada');
  const [loadingForm, setLoadingForm] = useState(false);
  const [excluindoId, setExcluindoId] = useState<number | null>(null);

  const produtosFiltrados = produtosIniciais.filter((p) => {
    if (busca) {
      const q = busca.toLowerCase();
      const match =
        p.nome.toLowerCase().includes(q) ||
        (p.marca?.toLowerCase().includes(q) ?? false) ||
        (p.sku?.toLowerCase().includes(q) ?? false) ||
        (p.lote?.toLowerCase().includes(q) ?? false) ||
        (p.fornecedor?.toLowerCase().includes(q) ?? false);
      if (!match) return false;
    }
    if (categoriaFiltro && p.categoriaId !== Number(categoriaFiltro)) return false;
    if (estoqueBaixoFiltro && !estoqueBaixo(p.quantidade, p.quantidadeMinima)) return false;
    if (validadeProximaFiltro && !validadeProxima(p.validade)) return false;
    return true;
  });

  const handleCriarProduto = useCallback(async (data: ProdutoFormData) => {
    setLoadingForm(true);
    try {
      const result = await criarProduto(data);
      if (result.sucesso) {
        toast('Produto cadastrado com sucesso!');
        setModalProduto(false);
        startTransition(() => {});
      } else {
        toast((result as any).erro ?? 'Erro ao cadastrar produto.', 'error');
      }
    } catch {
      toast('Erro ao cadastrar produto.', 'error');
    } finally {
      setLoadingForm(false);
    }
  }, [toast]);

  const handleEditarProduto = useCallback(async (data: ProdutoFormData) => {
    if (!produtoEditando) return;
    setLoadingForm(true);
    try {
      const result = await atualizarProduto(produtoEditando.id, data);
      if (result.sucesso) {
        toast('Produto atualizado com sucesso!');
        setModalProduto(false);
        setProdutoEditando(null);
      } else {
        toast((result as any).erro ?? 'Erro ao atualizar produto.', 'error');
      }
    } catch {
      toast('Erro ao atualizar produto.', 'error');
    } finally {
      setLoadingForm(false);
    }
  }, [produtoEditando, toast]);

  const handleExcluir = useCallback(async (id: number) => {
    if (!confirm('Deseja excluir este produto permanentemente?')) return;
    setExcluindoId(id);
    try {
      const result = await excluirProduto(id);
      if (result.sucesso) {
        toast('Produto excluído.');
      } else {
        toast((result as any).erro ?? 'Erro ao excluir produto.', 'error');
      }
    } finally {
      setExcluindoId(null);
    }
  }, [toast]);

  const handleMovimentacao = useCallback(async (data: MovimentacaoFormData) => {
    setLoadingForm(true);
    try {
      const result = await registrarMovimentacao(data);
      if (result.sucesso) {
        toast(`${data.tipo === 'entrada' ? 'Entrada' : 'Saída'} registrada com sucesso!`);
        setModalMovimentacao(false);
        setProdutoMovimentacao(null);
      } else {
        toast(result.erro ?? 'Erro ao registrar movimentação.', 'error');
      }
    } catch {
      toast('Erro ao registrar movimentação.', 'error');
    } finally {
      setLoadingForm(false);
    }
  }, [toast]);

  const abrirEntrada = (p: ProdutoComCategoria) => { setProdutoMovimentacao(p); setTipoMovimentacao('entrada'); setModalMovimentacao(true); };
  const abrirSaida = (p: ProdutoComCategoria) => { setProdutoMovimentacao(p); setTipoMovimentacao('saida'); setModalMovimentacao(true); };
  const filtrosAtivos = !!busca || !!categoriaFiltro || estoqueBaixoFiltro || validadeProximaFiltro;
  const limparFiltros = () => { setBusca(''); setCategoriaFiltro(''); setEstoqueBaixoFiltro(false); setValidadeProximaFiltro(false); };

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg md:text-xl font-semibold text-gray-900">Produtos</h1>
          <p className="text-sm text-gray-500 mt-0.5">{produtosFiltrados.length} produto(s)</p>
        </div>
        <Button onClick={() => { setProdutoEditando(null); setModalProduto(true); }} size="sm">
          <Plus size={15} />
          <span className="hidden sm:inline">Novo Produto</span>
          <span className="sm:hidden">Novo</span>
        </Button>
      </div>

      {/* Busca + filtros */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            className="h-10 w-full rounded-lg border border-gray-200 bg-white pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent"
            placeholder="Buscar produto..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>
        <button
          onClick={() => setMostrarFiltros((v) => !v)}
          className={cn(
            'flex items-center gap-1.5 h-10 rounded-lg border px-3 text-sm font-medium transition-colors',
            mostrarFiltros || (filtrosAtivos && !busca)
              ? 'border-gray-900 bg-gray-900 text-white'
              : 'border-gray-200 text-gray-600 hover:bg-gray-50'
          )}
        >
          <SlidersHorizontal size={15} />
          <span className="hidden sm:inline">Filtros</span>
        </button>
        {filtrosAtivos && (
          <button onClick={limparFiltros} className="h-10 rounded-lg px-2 text-gray-400 hover:text-gray-600 flex items-center">
            <X size={16} />
          </button>
        )}
      </div>

      {/* Painel de filtros */}
      {mostrarFiltros && (
        <div className="flex flex-wrap gap-2 p-3 rounded-xl border border-gray-200 bg-gray-50">
          <div className="w-full sm:w-48">
            <Select
              options={categorias.map((c) => ({ value: c.id, label: c.nome }))}
              placeholder="Todas as categorias"
              value={categoriaFiltro}
              onChange={(e) => setCategoriaFiltro(e.target.value)}
            />
          </div>
          <button
            onClick={() => setEstoqueBaixoFiltro((v) => !v)}
            className={cn('h-10 rounded-lg border px-3 text-sm font-medium transition-colors', estoqueBaixoFiltro ? 'border-amber-400 bg-amber-50 text-amber-700' : 'border-gray-200 bg-white text-gray-600')}
          >
            ⚠️ Estoque baixo
          </button>
          <button
            onClick={() => setValidadeProximaFiltro((v) => !v)}
            className={cn('h-10 rounded-lg border px-3 text-sm font-medium transition-colors', validadeProximaFiltro ? 'border-red-400 bg-red-50 text-red-700' : 'border-gray-200 bg-white text-gray-600')}
          >
            🕐 Validade próxima
          </button>
        </div>
      )}

      {/* MOBILE: Cards */}
      <div className="flex flex-col gap-2 md:hidden">
        {produtosFiltrados.length === 0 && (
          <div className="py-12 text-center text-sm text-gray-400 rounded-xl border border-gray-200 bg-white">
            {filtrosAtivos ? 'Nenhum produto encontrado.' : 'Nenhum produto cadastrado ainda.'}
          </div>
        )}
        {produtosFiltrados.map((produto) => {
          const baixo = estoqueBaixo(produto.quantidade, produto.quantidadeMinima);
          const vencendo = validadeProxima(produto.validade);
          const excluindo = excluindoId === produto.id;
          return (
            <div key={produto.id} className={cn('rounded-xl border border-gray-200 bg-white p-4 transition-opacity', excluindo && 'opacity-50')}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 truncate">{produto.nome}</p>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {produto.categoria && <Badge variant="outline">{produto.categoria.nome}</Badge>}
                    {produto.marca && <span className="text-xs text-gray-400">{produto.marca}</span>}
                    {baixo && <Badge variant="warning">Estoque baixo</Badge>}
                    {vencendo && <Badge variant="danger">Vencendo</Badge>}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className={cn('text-base font-bold', baixo ? 'text-amber-600' : 'text-gray-900')}>
                    {produto.quantidade}
                    <span className="text-xs font-normal text-gray-400 ml-1">{produto.unidade}</span>
                  </p>
                  {produto.preco && <p className="text-xs text-gray-500">{formatarMoeda(produto.preco)}</p>}
                </div>
              </div>
              {(produto.lote || produto.validade) && (
                <div className="flex gap-3 mt-2 text-xs text-gray-500">
                  {produto.lote && <span>Lote: {produto.lote}</span>}
                  {produto.validade && (
                    <span className={vencendo ? 'text-red-600 font-medium' : ''}>Val: {formatarData(produto.validade)}</span>
                  )}
                </div>
              )}
              <div className="flex gap-2 mt-3 pt-3 border-t border-gray-100">
                <button onClick={() => abrirEntrada(produto)} disabled={excluindo} className="flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium text-green-700 bg-green-50 hover:bg-green-100 transition-colors disabled:opacity-50">
                  <TrendingUp size={13} /> Entrada
                </button>
                <button onClick={() => abrirSaida(produto)} disabled={excluindo} className="flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 transition-colors disabled:opacity-50">
                  <TrendingDown size={13} /> Saída
                </button>
                <button onClick={() => { setProdutoEditando(produto); setModalProduto(true); }} disabled={excluindo} className="flex items-center justify-center w-9 rounded-lg py-2 text-gray-500 bg-gray-100 hover:bg-gray-200 transition-colors disabled:opacity-50">
                  <Edit2 size={14} />
                </button>
                <button onClick={() => handleExcluir(produto.id)} disabled={excluindo} className="flex items-center justify-center w-9 rounded-lg py-2 text-gray-400 bg-gray-100 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50">
                  {excluindo ? <Spinner size="sm" /> : <Trash2 size={14} />}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* DESKTOP: Tabela */}
      <div className="hidden md:block rounded-xl border border-gray-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Produto</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Categoria</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Lote</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Validade</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Qtd.</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Preço</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {produtosFiltrados.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-sm text-gray-400">
                    {filtrosAtivos ? 'Nenhum produto encontrado com os filtros aplicados.' : 'Nenhum produto cadastrado ainda.'}
                  </td>
                </tr>
              )}
              {produtosFiltrados.map((produto) => {
                const baixo = estoqueBaixo(produto.quantidade, produto.quantidadeMinima);
                const vencendo = validadeProxima(produto.validade);
                const excluindo = excluindoId === produto.id;
                return (
                  <tr key={produto.id} className={cn('hover:bg-gray-50/50 transition-colors', excluindo && 'opacity-50')}>
                    <td className="px-4 py-3">
                      <div className="flex flex-col">
                        <span className="text-sm font-medium text-gray-900">{produto.nome}</span>
                        <div className="flex gap-1.5 mt-0.5 flex-wrap">
                          {produto.marca && <span className="text-xs text-gray-400">{produto.marca}</span>}
                          {produto.sku && <span className="text-xs text-gray-400 font-mono">#{produto.sku}</span>}
                          {baixo && <Badge variant="warning">Estoque baixo</Badge>}
                          {vencendo && <Badge variant="danger">Vencendo</Badge>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {produto.categoria ? <Badge variant="outline">{produto.categoria.nome}</Badge> : <span className="text-xs text-gray-400">—</span>}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">{produto.lote ?? '—'}</td>
                    <td className="px-4 py-3">
                      <span className={cn('text-sm', vencendo ? 'text-red-600 font-medium' : 'text-gray-600')}>{formatarData(produto.validade)}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className={cn('text-sm font-semibold', baixo ? 'text-amber-600' : 'text-gray-900')}>{produto.quantidade}</span>
                      <span className="text-xs text-gray-400 ml-1">{produto.unidade}</span>
                    </td>
                    <td className="px-4 py-3 text-right text-sm text-gray-600">{formatarMoeda(produto.preco)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => abrirEntrada(produto)} disabled={excluindo} className="rounded p-1.5 text-green-600 hover:bg-green-50 transition-colors disabled:opacity-50" title="Entrada"><TrendingUp size={15} /></button>
                        <button onClick={() => abrirSaida(produto)} disabled={excluindo} className="rounded p-1.5 text-red-500 hover:bg-red-50 transition-colors disabled:opacity-50" title="Saída"><TrendingDown size={15} /></button>
                        <button onClick={() => { setProdutoEditando(produto); setModalProduto(true); }} disabled={excluindo} className="rounded p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors disabled:opacity-50" title="Editar"><Edit2 size={15} /></button>
                        <button onClick={() => handleExcluir(produto.id)} disabled={excluindo} className="rounded p-1.5 text-gray-300 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50" title="Excluir">
                          {excluindo ? <Spinner size="sm" /> : <Trash2 size={15} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalProduto} onClose={() => { setModalProduto(false); setProdutoEditando(null); }} title={produtoEditando ? 'Editar Produto' : 'Novo Produto'} size="xl">
        <ProdutoForm
          produto={produtoEditando ?? undefined}
          categorias={categorias}
          onSubmit={produtoEditando ? handleEditarProduto : handleCriarProduto}
          onCancel={() => { setModalProduto(false); setProdutoEditando(null); }}
          loading={loadingForm}
        />
      </Modal>

      <Modal open={modalMovimentacao} onClose={() => { setModalMovimentacao(false); setProdutoMovimentacao(null); }} title="Registrar Movimentação" size="md">
        <MovimentacaoForm
          produtos={produtosIniciais}
          produtoIdInicial={produtoMovimentacao?.id}
          tipoInicial={tipoMovimentacao}
          onSubmit={handleMovimentacao}
          onCancel={() => { setModalMovimentacao(false); setProdutoMovimentacao(null); }}
          loading={loadingForm}
        />
      </Modal>
    </div>
  );
}