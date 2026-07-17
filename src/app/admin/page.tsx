import type { Metadata } from 'next';
import { listarOrganizacoes } from '@/actions/organizacoes';
import { OrganizacoesClient } from '@/components/features/organizacoes-client';

export const metadata: Metadata = { title: 'Organizações' };
export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const organizacoes = await listarOrganizacoes();

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Organizações</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Crie organizações e convide usuários para cada uma delas
        </p>
      </div>
      <OrganizacoesClient organizacoesIniciais={organizacoes} />
    </div>
  );
}
