import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertCircle } from 'lucide-react';
import { exigirUsuario } from '@/lib/auth/organizacao-context';
import { buscarConvitePorToken } from '@/actions/convites';
import { ConfirmarConviteForm } from '@/components/features/confirmar-convite-form';

export const metadata: Metadata = { title: 'Confirmar convite' };
export const dynamic = 'force-dynamic';

export default async function ConfirmarConvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const usuario = await exigirUsuario();
  const { token } = await params;
  const resultado = await buscarConvitePorToken(token);

  const emailNaoConfere =
    resultado.valido && resultado.convite.email !== usuario.email?.toLowerCase();

  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm">
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-center">
          {!resultado.valido || emailNaoConfere ? (
            <>
              <div className="w-11 h-11 rounded-xl bg-red-50 flex items-center justify-center mx-auto mb-3">
                <AlertCircle size={20} className="text-red-500" />
              </div>
              <h1 className="text-base font-semibold text-slate-900 mb-1">
                Não foi possível confirmar
              </h1>
              <p className="text-sm text-slate-500 mb-4">
                {!resultado.valido
                  ? resultado.motivo
                  : `Este convite foi enviado para outro e-mail (você está logado como ${usuario.email}).`}
              </p>
              <Link href="/dashboard" className="text-sm font-medium text-slate-900 hover:underline">
                Ir para o dashboard
              </Link>
            </>
          ) : (
            <>
              <h1 className="text-base font-semibold text-slate-900 mb-1">
                Entrar em {resultado.convite.organizacao.nome}
              </h1>
              <p className="text-sm text-slate-500 mb-6">
                Você está logado como <strong>{usuario.email}</strong>. Confirme para se vincular a
                essa organização como <strong>{resultado.convite.papel === 'admin' ? 'admin' : 'membro'}</strong>.
              </p>
              <ConfirmarConviteForm token={token} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
