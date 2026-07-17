import type { Metadata } from 'next';
import { listarTodosUsuarios } from '@/actions/admin-usuarios';
import { exigirUsuario } from '@/lib/auth/organizacao-context';
import { AdminUsuariosClient } from '@/components/features/admin-usuarios-client';

export const metadata: Metadata = { title: 'Usuários' };
export const dynamic = 'force-dynamic';

export default async function AdminUsuariosPage() {
  const usuarioAtual = await exigirUsuario();
  const usuarios = await listarTodosUsuarios();

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Usuários</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Todos os usuários cadastrados, em todas as organizações
        </p>
      </div>
      <AdminUsuariosClient usuariosIniciais={usuarios} usuarioAtualId={usuarioAtual.id} />
    </div>
  );
}
