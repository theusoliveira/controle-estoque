'use client';

import { LogOut } from 'lucide-react';
import { sair } from '@/actions/auth';
import { cn } from '@/lib/utils';

export function SairButton({ className, colapsada }: { className?: string; colapsada?: boolean }) {
  const handleClick = async () => {
    await sair();
    // Navegação "dura" (recarrega o documento) em vez de router.push/refresh:
    // em produção o Next.js mantém um cache de rotas no cliente, e um <Link>
    // para /login pode ter sido pré-buscado enquanto o usuário ainda estava
    // autenticado — nesse caso o router.push reaproveitaria esse cache e
    // devolveria o usuário para /dashboard mesmo com a sessão já encerrada.
    // window.location.href força uma requisição nova, sem esse cache.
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