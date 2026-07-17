import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { buscarOrganizacaoPorId } from '@/lib/auth/organizacao-context';
import { listarMembrosDaOrganizacao } from '@/actions/usuarios';
import { listarConvitesPendentes } from '@/actions/convites';
import { OrganizacaoDetalheClient } from '@/components/features/organizacao-detalhe-client';

export const metadata: Metadata = { title: 'Detalhes da organização' };
export const dynamic = 'force-dynamic';

export default async function OrganizacaoDetalhePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const organizacaoId = Number(id);
  if (!organizacaoId || Number.isNaN(organizacaoId)) notFound();

  const organizacao = await buscarOrganizacaoPorId(organizacaoId);
  if (!organizacao) notFound();

  const [membros, convites] = await Promise.all([
    listarMembrosDaOrganizacao(organizacaoId),
    listarConvitesPendentes(organizacaoId),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <Link href="/admin" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 w-fit">
        <ArrowLeft size={15} />
        Organizações
      </Link>

      <OrganizacaoDetalheClient
        organizacao={organizacao}
        membrosIniciais={membros}
        convitesIniciais={convites}
      />
    </div>
  );
}
