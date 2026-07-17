'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronsUpDown, Check, Building2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { selecionarOrganizacao } from '@/actions/auth';

interface OrgOption {
  id: number;
  nome: string;
  papel: 'admin' | 'membro';
}

export function OrgSwitcher({ organizacoes, ativaId }: { organizacoes: OrgOption[]; ativaId: number }) {
  const [aberto, setAberto] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const ativa = organizacoes.find((o) => o.id === ativaId);

  if (organizacoes.length <= 1) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 text-sm text-slate-600">
        <Building2 size={15} className="shrink-0" />
        <span className="truncate font-medium">{ativa?.nome}</span>
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setAberto((v) => !v)}
        disabled={pending}
        className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 transition-colors"
      >
        <Building2 size={15} className="shrink-0 text-slate-400" />
        <span className="truncate font-medium flex-1 text-left">{ativa?.nome}</span>
        <ChevronsUpDown size={14} className="text-slate-400 shrink-0" />
      </button>

      {aberto && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setAberto(false)} />
          <div className="absolute z-20 left-0 right-0 mt-1 rounded-lg border border-slate-200 bg-white shadow-lg py-1 max-h-64 overflow-y-auto">
            {organizacoes.map((org) => (
              <button
                key={org.id}
                onClick={() => {
                  setAberto(false);
                  startTransition(async () => {
                    await selecionarOrganizacao(org.id);
                    router.refresh();
                  });
                }}
                className={cn(
                  'w-full flex items-center gap-2 px-3 py-2 text-sm text-left hover:bg-slate-50',
                  org.id === ativaId ? 'text-slate-900 font-medium' : 'text-slate-600'
                )}
              >
                <Check size={14} className={cn('text-brand-600', org.id === ativaId ? 'opacity-100' : 'opacity-0')} />
                <span className="truncate flex-1">{org.nome}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
