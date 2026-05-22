'use client';

import { useState } from 'react';
import { Plus, TrendingUp, TrendingDown, Edit2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { Spinner } from '@/components/ui/spinner';
import { MovimentacaoForm } from './movimentacao-form';
import { useToast } from '@/components/ui/toast';
import { registrarMovimentacao, atualizarMovimentacao, excluirMovimentacao } from '@/actions/movimentacoes';
import type { MovimentacaoComProduto, Produto } from '@/lib/db/schema';
import type { MovimentacaoFormData } from '@/lib/validations';
import { formatarDataHora, cn } from '@/lib/utils';

interface MovimentacoesClientProps {
  movimentacoes: MovimentacaoComProduto[];
  produtos: Produto[];
}

export function MovimentacoesClient({ movimentacoes: mov, produtos }: MovimentacoesClientProps) {
  const { toast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [tipoFiltro, setTipoFiltro] = useState('');
  const [produtoFiltro, setProdutoFiltro] = useState('');
  const [movEditando, setMovEditando] = useState<MovimentacaoComProduto | null>(null);
  const [excluindoId, setExcluindoId] = useState<number | null>(null);

  const filtradas = mov.filter((m) => {
    if (tipoFiltro && m.tipo !== tipoFiltro) return false;
    if (produtoFiltro && m.produtoId !== Number(produtoFiltro)) return false;
    return true;
  });

  const handleSubmit = async (data: MovimentacaoFormData) => {
    setLoading(true);
    try {
      const result = movEditando
        ? await atualizarMovimentacao(movEditando.id, data)
        : await registrarMovimentacao(data);

      if (result.sucesso) {
        toast(movEditando ? 'Movimentação atualizada!' : `${data.tipo === 'entrada' ? 'Entrada' : 'Saída'} registrada!`);
        setModalOpen(false);
        setMovEditando(null);
      } else {
        toast(result.erro ?? 'Erro ao registrar.', 'error');
      }
    } catch {
      toast('Erro ao registrar movimentação.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleExcluir = async (m: MovimentacaoComProduto) => {
    if (!confirm(`Excluir esta movimentação? O estoque de "${m.produto.nome}" será revertido.`)) return;
    setExcluindoId(m.id);
    try {
      const result = await excluirMovimentacao(m.id);
      if (result.sucesso) {
        toast('Movimentação excluída e estoque revertido.');
      } else {
        toast(result.erro ?? 'Erro ao excluir.', 'error');
      }
    } finally {
      setExcluindoId(null);
    }
  };

  const abrirEditar = (m: MovimentacaoComProduto) => { setMovEditando(m); setModalOpen(true); };
  const fecharModal = () => { setModalOpen(false); setMovEditando(null); };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg md:text-xl font-semibold text-gray-900">Movimentações</h1>
          <p className="text-sm text-gray-500 mt-0.5">{filtradas.length} registro(s)</p>
        </div>
        <Button onClick={() => { setMovEditando(null); setModalOpen(true); }} size="sm">
          <Plus size={15} />
          <span className="hidden sm:inline">Nova Movimentação</span>
          <span className="sm:hidden">Nova</span>
        </Button>
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap gap-2">
        <div className="w-full sm:w-44">
          <Select
            options={[{ value: 'entrada', label: 'Entradas' }, { value: 'saida', label: 'Saídas' }]}
            placeholder="Todos os tipos"
            value={tipoFiltro}
            onChange={(e) => setTipoFiltro(e.target.value)}
          />
        </div>
        <div className="w-full sm:w-56">
          <Select
            options={produtos.map((p) => ({ value: p.id, label: p.nome }))}
            placeholder="Todos os produtos"
            value={produtoFiltro}
            onChange={(e) => setProdutoFiltro(e.target.value)}
          />
        </div>
      </div>

      {/* MOBILE: Cards */}
      <div className="flex flex-col gap-2 md:hidden">
        {filtradas.length === 0 && (
          <div className="py-12 text-center text-sm text-gray-400 rounded-xl border border-gray-200 bg-white">
            Nenhuma movimentação encontrada.
          </div>
        )}
        {filtradas.map((m) => {
          const excluindo = excluindoId === m.id;
          return (
            <div key={m.id} className={cn('rounded-xl border border-gray-200 bg-white p-4 transition-opacity', excluindo && 'opacity-50')}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{m.produto.nome}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{formatarDataHora(m.criadoEm)}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant={m.tipo === 'entrada' ? 'success' : 'danger'}>
                    {m.tipo === 'entrada' ? 'Entrada' : 'Saída'}
                  </Badge>
                  <span className={cn('text-base font-bold', m.tipo === 'entrada' ? 'text-green-700' : 'text-red-600')}>
                    {m.tipo === 'entrada' ? '+' : '-'}{m.quantidade}
                  </span>
                </div>
              </div>
              <div className="flex gap-4 mt-2 text-xs text-gray-500">
                <span>Antes: <strong className="text-gray-700">{m.quantidadeAnterior}</strong></span>
                <span>Depois: <strong className="text-gray-700">{m.quantidadeNova}</strong></span>
                {m.motivo && <span className="truncate">Motivo: {m.motivo}</span>}
              </div>
              <div className="flex gap-2 mt-3 pt-3 border-t border-gray-100">
                <button
                  onClick={() => abrirEditar(m)}
                  disabled={excluindo}
                  className="flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors disabled:opacity-50"
                >
                  <Edit2 size={13} /> Editar
                </button>
                <button
                  onClick={() => handleExcluir(m)}
                  disabled={excluindo}
                  className="flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 transition-colors disabled:opacity-50"
                >
                  {excluindo ? <Spinner size="sm" className="text-red-500" /> : <Trash2 size={13} />}
                  {excluindo ? 'Excluindo...' : 'Excluir'}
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
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Tipo</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Produto</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Qtd.</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Antes</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Depois</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Motivo</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Responsável</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Data</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtradas.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-sm text-gray-400">Nenhuma movimentação encontrada.</td>
                </tr>
              )}
              {filtradas.map((m) => {
                const excluindo = excluindoId === m.id;
                return (
                  <tr key={m.id} className={cn('hover:bg-gray-50/50 transition-colors', excluindo && 'opacity-50')}>
                    <td className="px-4 py-3">
                      <div className={cn('flex items-center gap-1.5', m.tipo === 'entrada' ? 'text-green-700' : 'text-red-600')}>
                        {m.tipo === 'entrada' ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                        <Badge variant={m.tipo === 'entrada' ? 'success' : 'danger'}>
                          {m.tipo === 'entrada' ? 'Entrada' : 'Saída'}
                        </Badge>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{m.produto.nome}</td>
                    <td className="px-4 py-3 text-right">
                      <span className={cn('text-sm font-semibold', m.tipo === 'entrada' ? 'text-green-700' : 'text-red-600')}>
                        {m.tipo === 'entrada' ? '+' : '-'}{m.quantidade}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-sm text-gray-500">{m.quantidadeAnterior}</td>
                    <td className="px-4 py-3 text-right text-sm font-medium text-gray-900">{m.quantidadeNova}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{m.motivo ?? '—'}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{m.responsavel ?? '—'}</td>
                    <td className="px-4 py-3 text-sm text-gray-500 whitespace-nowrap">{formatarDataHora(m.criadoEm)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => abrirEditar(m)}
                          disabled={excluindo}
                          className="rounded p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors disabled:opacity-50"
                          title="Editar"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          onClick={() => handleExcluir(m)}
                          disabled={excluindo}
                          className="rounded p-1.5 text-gray-300 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
                          title="Excluir"
                        >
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

      <Modal open={modalOpen} onClose={fecharModal} title={movEditando ? 'Editar Movimentação' : 'Nova Movimentação'} size="md">
        <MovimentacaoForm
          produtos={produtos}
          movimentacao={movEditando ?? undefined}
          produtoIdInicial={movEditando?.produtoId}
          tipoInicial={movEditando?.tipo ?? 'entrada'}
          onSubmit={handleSubmit}
          onCancel={fecharModal}
          loading={loading}
        />
      </Modal>
    </div>
  );
}