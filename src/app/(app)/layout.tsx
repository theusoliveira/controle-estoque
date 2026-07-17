import { Sidebar } from '@/components/features/sidebar';
import { BottomNav } from '@/components/features/bottom-nav';
import { exigirUsuario, exigirOrganizacaoAtiva, listarOrganizacoesDoUsuario } from '@/lib/auth/organizacao-context';

export const dynamic = 'force-dynamic';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const usuario = await exigirUsuario();
  const organizacaoAtiva = await exigirOrganizacaoAtiva();
  const organizacoes = await listarOrganizacoesDoUsuario(usuario.id);

  return (
    <div className="flex h-[100dvh] overflow-hidden">
      {/* Sidebar — visível apenas em telas >= md */}
      <div className="hidden md:flex md:shrink-0">
        <Sidebar
          usuario={{
            nome: usuario.name ?? usuario.email ?? '',
            email: usuario.email ?? '',
            superAdmin: usuario.superAdmin,
          }}
          organizacoes={organizacoes.map((o) => ({ id: o.id, nome: o.nome, papel: o.papel }))}
          organizacaoAtivaId={organizacaoAtiva.id}
        />
      </div>

      {/* Conteúdo principal */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-4 md:py-6 pb-24 md:pb-6">
          {children}
        </div>
      </main>

      {/* Bottom navigation — visível apenas em mobile */}
      <div className="md:hidden">
        <BottomNav superAdmin={usuario.superAdmin} />
      </div>
    </div>
  );
}
