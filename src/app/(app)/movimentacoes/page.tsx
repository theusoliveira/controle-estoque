import type { Metadata } from 'next';
import { listarMovimentacoes } from '@/actions/movimentacoes';
import { listarProdutos } from '@/actions/produtos';
import { MovimentacoesClient } from '@/components/features/movimentacoes-client';

export const metadata: Metadata = { title: 'Movimentações' };
export const dynamic = 'force-dynamic';

export default async function MovimentacoesPage() {
  const [movimentacoes, produtos] = await Promise.all([
    listarMovimentacoes(),
    listarProdutos(),
  ]);

  return <MovimentacoesClient movimentacoes={movimentacoes} produtos={produtos} />;
}
