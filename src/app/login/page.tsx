import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { BarChart3 } from 'lucide-react';
import { auth } from '@/lib/auth/auth';
import { LoginForm } from '@/components/features/login-form';

export const metadata: Metadata = { title: 'Entrar' };
export const dynamic = 'force-dynamic';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; conta?: string }>;
}) {
  const session = await auth();
  if (session?.user) {
    redirect('/dashboard');
  }

  const { callbackUrl, conta } = await searchParams;

  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-xl bg-brand-600 flex items-center justify-center">
            <BarChart3 size={20} className="text-white" />
          </div>
          <h1 className="text-lg font-semibold text-slate-900">EstoqueApp</h1>
        </div>

        {conta === 'criada' && (
          <div className="mb-4 rounded-lg border border-green-100 bg-green-50 px-3 py-2.5 text-sm text-green-700">
            Conta criada com sucesso! Faça login para continuar.
          </div>
        )}

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-1">Entrar</h2>
          <p className="text-sm text-slate-500 mb-6">Acesse sua conta para continuar</p>
          <LoginForm callbackUrl={callbackUrl ?? '/dashboard'} />
        </div>

        <p className="text-xs text-center text-slate-400 mt-6">
          Não tem uma conta? Você precisa de um convite do administrador da sua organização.
        </p>
      </div>
    </div>
  );
}
