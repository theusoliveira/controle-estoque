'use client';

import { LogOut } from 'lucide-react';
import { sair } from '@/actions/auth';
import { cn } from '@/lib/utils';

export function SairButton({ className, colapsada }: { className?: string; colapsada?: boolean }) {
  return (
    <button
      onClick={() => sair()}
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
