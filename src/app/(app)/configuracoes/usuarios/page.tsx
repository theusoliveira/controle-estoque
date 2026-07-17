import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { exigirOrganizacaoAtiva, exigirUsuario } from '@/lib/auth/organizacao-context';
import { listarMembrosDaOrganizacao } from '@/actions/usuarios';
import { listarConvitesPendentes } from '@/actions/convites';
import { MembrosOrganizacaoClient } from '@/components/features/membros-organizacao-client';

export const metadata: Metadata = { title: 'Usuários' };
export const dynamic = 'force-dynamic';

export default async function UsuariosPage() {
  const usuario = await exigirUsuario();
  const organizacao = await exigirOrganizacaoAtiva();

  if (organizacao.papel !== 'admin' && !usuario.superAdmin) {
    redirect('/configuracoes');
  }

  const [membros, convites] = await Promise.all([
    listarMembrosDaOrganizacao(organizacao.id),
    listarConvitesPendentes(organizacao.id),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Usuários</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Gerencie quem tem acesso a <strong>{organizacao.nome}</strong>
        </p>
      </div>

      <MembrosOrganizacaoClient
        organizacaoId={organizacao.id}
        membrosIniciais={membros}
        convitesIniciais={convites}
        usuarioAtualId={usuario.id}
      />
    </div>
  );
}
