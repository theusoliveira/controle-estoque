import type { Metadata } from 'next';
import { Suspense } from 'react';
import {
  Package,
  AlertTriangle,
  Clock,
  TrendingUp,
  TrendingDown,
  DollarSign,
} from 'lucide-react';
import { obterEstatisticas } from '@/actions/produtos';
import { listarMovimentacoes } from '@/actions/movimentacoes';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatarMoeda, formatarDataHora, cn } from '@/lib/utils';

export const metadata: Metadata = { title: 'Dashboard' };
export const dynamic = 'force-dynamic';

async function Stats() {
  const stats = await obterEstatisticas();

  const cards = [
    {
      label: 'Total de Produtos',
      value: stats.totalProdutos,
      icon: Package,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
    },
    {
      label: 'Estoque Baixo',
      value: stats.estoqueBaixo,
      icon: AlertTriangle,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
      alert: stats.estoqueBaixo > 0,
    },
    {
      label: 'Vencendo em 30 dias',
      value: stats.validadeProxima,
      icon: Clock,
      color: 'text-red-600',
      bg: 'bg-red-50',
      alert: stats.validadeProxima > 0,
    },
    {
      label: 'Valor em Estoque',
      value: formatarMoeda(stats.valorTotalEstoque),
      icon: DollarSign,
      color: 'text-green-600',
      bg: 'bg-green-50',
    },
    {
      label: 'Entradas (mês)',
      value: stats.totalEntradas,
      icon: TrendingUp,
      color: 'text-green-600',
      bg: 'bg-green-50',
    },
    {
      label: 'Saídas (mês)',
      value: stats.totalSaidas,
      icon: TrendingDown,
      color: 'text-red-600',
      bg: 'bg-red-50',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
      {cards.map(({ label, value, icon: Icon, color, bg, alert }) => (
        <Card key={label}>
          <CardContent className="flex items-start justify-between gap-3 py-4 md:py-5">
            <div className="min-w-0">
              <p className="text-xs md:text-sm text-slate-500 truncate">{label}</p>
              <p className={cn('font-mono tabular-nums text-xl md:text-2xl font-semibold mt-1', alert ? color : 'text-slate-900')}>
                {value}
              </p>
            </div>
            <div className={cn('rounded-lg p-2 md:p-2.5 shrink-0', bg)}>
              <Icon size={18} className={color} />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

async function UltimasMovimentacoes() {
  const movs = await listarMovimentacoes();
  const ultimas = movs.slice(0, 10);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Últimas Movimentações</CardTitle>
      </CardHeader>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50">
              <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Tipo</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Produto</th>
              <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Qtd.</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase hidden sm:table-cell">Data</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {ultimas.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-sm text-slate-400">
                  Nenhuma movimentação registrada.
                </td>
              </tr>
            )}
            {ultimas.map((m) => (
              <tr key={m.id} className="hover:bg-slate-50/50">
                <td className="px-4 py-2.5">
                  {m.tipo === 'entrada' ? (
                    <Badge variant="success">Entrada</Badge>
                  ) : (
                    <Badge variant="danger">Saída</Badge>
                  )}
                </td>
                <td className="px-4 py-2.5 text-sm text-slate-900 max-w-[160px] truncate">{m.produto.nome}</td>
                <td className="px-4 py-2.5 text-right font-mono tabular-nums text-sm font-semibold text-slate-900">
                  {m.tipo === 'entrada' ? '+' : '-'}{m.quantidade}
                </td>
                <td className="px-4 py-2.5 font-mono tabular-nums text-xs text-slate-500 whitespace-nowrap hidden sm:table-cell">
                  {formatarDataHora(m.criadoEm)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <div>
        <h1 className="text-lg md:text-xl font-semibold text-slate-900">Dashboard</h1>
        <p className="text-sm text-slate-500 mt-0.5">Visão geral do estoque</p>
      </div>
      <Suspense fallback={
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      }>
        <Stats />
      </Suspense>
      <Suspense fallback={<div className="h-64 rounded-xl bg-slate-100 animate-pulse" />}>
        <UltimasMovimentacoes />
      </Suspense>
    </div>
  );
}