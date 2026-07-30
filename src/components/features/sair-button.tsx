'use client';

import { signOut } from 'next-auth/react';
import { LogOut } from 'lucide-react';
import { limparOrganizacaoAtiva } from '@/actions/auth';
import { cn } from '@/lib/utils';

export function SairButton({ className, colapsada }: { className?: string; colapsada?: boolean }) {
  const handleClick = async () => {
    // signOut() do next-auth/react chama /api/auth/signout — rota que o
    // middleware.ts explicitly exclui do matcher. Isso evita a corrida com
    // a renovação automática de sessão do middleware (ver comentário em
    // limparOrganizacaoAtiva, em @/actions/auth) que fazia o logout não
    // "pegar" em produção.
    await signOut({ redirect: false });
    await limparOrganizacaoAtiva();
    // Navegação "dura" (recarrega o documento) em vez de router.push: evita
    // que um cache de rota do Next no cliente devolva uma versão antiga,
    // ainda autenticada, de /login.
    window.location.href = '/login';
  };

  return (
    <button
      onClick={handleClick}
      title={colapsada ? 'Sair' : undefined}
      className={cn(
        'h-10 inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50',
        className
      )}
    >
      <LogOut size={15} />
      {!colapsada && 'Sair'}
    </button>
  );
}