import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Building2 } from 'lucide-react';
import { exigirUsuario, listarOrganizacoesDoUsuario } from '@/lib/auth/organizacao-context';
import { SairButton } from '@/components/features/sair-button';

export const metadata: Metadata = { title: 'Sem organização' };
export const dynamic = 'force-dynamic';

export default async function SemOrganizacaoPage() {
  const usuario = await exigirUsuario();
  const organizacoes = await listarOrganizacoesDoUsuario(usuario.id);

  if (organizacoes.length > 0) {
    redirect('/dashboard');
  }

  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm text-center">
        <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
          <Building2 size={22} className="text-slate-500" />
        </div>
        <h1 className="text-base font-semibold text-slate-900 mb-1">
          Você ainda não está em nenhuma organização
        </h1>
        <p className="text-sm text-slate-500 mb-6">
          {usuario.superAdmin
            ? 'Como super admin, você pode criar organizações e se vincular a elas na área administrativa.'
            : 'Peça a um administrador para te enviar um convite de acesso.'}
        </p>
        <div className="flex flex-col gap-2">
          {usuario.superAdmin && (
            <a
              href="/admin"
              className="h-10 inline-flex items-center justify-center rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700"
            >
              Ir para área administrativa
            </a>
          )}
          <SairButton />
        </div>
      </div>
    </div>
  );
}
