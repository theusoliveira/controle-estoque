import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertCircle } from 'lucide-react';
import { buscarConvitePorToken } from '@/actions/convites';
import { AceitarConviteForm } from '@/components/features/aceitar-convite-form';

export const metadata: Metadata = { title: 'Aceitar convite' };
export const dynamic = 'force-dynamic';

export default async function ConvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const resultado = await buscarConvitePorToken(token);

  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          {!resultado.valido ? (
            <div className="text-center">
              <div className="w-11 h-11 rounded-xl bg-red-50 flex items-center justify-center mx-auto mb-3">
                <AlertCircle size={20} className="text-red-500" />
              </div>
              <h1 className="text-base font-semibold text-slate-900 mb-1">Convite inválido</h1>
              <p className="text-sm text-slate-500 mb-4">{resultado.motivo}</p>
              <Link href="/login" className="text-sm font-medium text-slate-900 hover:underline">
                Ir para o login
              </Link>
            </div>
          ) : resultado.usuarioJaExiste ? (
            <div className="text-center">
              <h1 className="text-base font-semibold text-slate-900 mb-1">
                Convite para {resultado.convite.organizacao.nome}
              </h1>
              <p className="text-sm text-slate-500 mb-4">
                Já existe uma conta com o e-mail <strong>{resultado.convite.email}</strong>. Faça
                login para vincular essa conta à organização.
              </p>
              <Link
                href={`/login?callbackUrl=${encodeURIComponent(`/convite/${token}/confirmar`)}`}
                className="h-10 inline-flex items-center justify-center w-full rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700"
              >
                Fazer login e aceitar
              </Link>
            </div>
          ) : (
            <div>
              <h1 className="text-base font-semibold text-slate-900 mb-1">
                Convite para {resultado.convite.organizacao.nome}
              </h1>
              <p className="text-sm text-slate-500 mb-6">
                Crie sua conta como <strong>{resultado.convite.email}</strong>. Depois é só fazer
                login normalmente.
              </p>
              <AceitarConviteForm token={token} email={resultado.convite.email} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
