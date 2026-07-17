import type { Metadata } from 'next';
import Link from 'next/link';
import { Users, ShieldCheck, ChevronRight, Building2 } from 'lucide-react';
import { exigirUsuario, exigirOrganizacaoAtiva } from '@/lib/auth/organizacao-context';

export const metadata: Metadata = { title: 'Configurações' };
export const dynamic = 'force-dynamic';

export default async function ConfiguracoesPage() {
  const usuario = await exigirUsuario();
  const organizacao = await exigirOrganizacaoAtiva();
  const ehAdmin = organizacao.papel === 'admin' || usuario.superAdmin;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Configurações</h1>
        <p className="text-sm text-slate-500 mt-0.5">Configurações gerais do sistema</p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white px-5 py-4 flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
          <Building2 size={16} className="text-slate-500" />
        </div>
        <div>
          <p className="text-sm font-medium text-slate-900">{organizacao.nome}</p>
          <p className="text-xs text-slate-500">
            Seu papel: {organizacao.papel === 'admin' ? 'Admin da organização' : 'Membro'}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
        {ehAdmin && (
          <Link
            href="/configuracoes/usuarios"
            className="flex items-center justify-between px-5 py-4 hover:bg-slate-50 transition-colors"
          >
            <div className="flex items-center gap-3">
              <Users size={16} className="text-slate-400" />
              <div>
                <p className="text-sm font-medium text-slate-900">Usuários</p>
                <p className="text-xs text-slate-500">Convide e gerencie os membros da organização</p>
              </div>
            </div>
            <ChevronRight size={18} className="text-slate-300" />
          </Link>
        )}

        {usuario.superAdmin && (
          <Link
            href="/admin"
            className="flex items-center justify-between px-5 py-4 hover:bg-slate-50 transition-colors"
          >
            <div className="flex items-center gap-3">
              <ShieldCheck size={16} className="text-slate-400" />
              <div>
                <p className="text-sm font-medium text-slate-900">Área administrativa</p>
                <p className="text-xs text-slate-500">Criar e gerenciar organizações</p>
              </div>
            </div>
            <ChevronRight size={18} className="text-slate-300" />
          </Link>
        )}

        {!ehAdmin && !usuario.superAdmin && (
          <div className="px-5 py-8 text-center text-sm text-slate-400">
            Fale com o admin da sua organização para alterar usuários e permissões.
          </div>
        )}
      </div>
    </div>
  );
}
