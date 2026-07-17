import type { Metadata } from 'next';
import { WifiOff } from 'lucide-react';

export const metadata: Metadata = { title: 'Você está offline' };

// Página 100% estática (sem sessão, sem banco) para poder ser pré-cacheada
// pelo service worker e servida quando não há rede disponível.
export const dynamic = 'force-static';

export default function OfflinePage() {
  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-600">
          <WifiOff size={22} className="text-white" />
        </div>
        <h1 className="text-lg font-semibold text-slate-900">Sem conexão</h1>
        <p className="mt-2 text-sm text-slate-500">
          Não foi possível carregar esta página porque você está offline. As telas que já foram
          visitadas continuam disponíveis; o resto volta assim que a conexão retornar.
        </p>
      </div>
    </div>
  );
}
