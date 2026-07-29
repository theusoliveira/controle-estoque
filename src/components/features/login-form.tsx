'use client';

import { useActionState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { autenticar } from '@/actions/auth';

export function LoginForm({ callbackUrl }: { callbackUrl: string }) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(autenticar, {
    erro: null as string | null,
    redirecionarPara: null as string | null,
  });

  useEffect(() => {
    if (state?.redirecionarPara) {
      router.push(state.redirecionarPara);
      router.refresh(); // garante que o layout autenticado busque a sessão nova
    }
  }, [state?.redirecionarPara, router]);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <Input label="E-mail" name="email" type="email" placeholder="voce@empresa.com" required autoFocus />
      <Input label="Senha" name="senha" type="password" placeholder="••••••••" required />

      {state?.erro && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
          {state.erro}
        </p>
      )}

      <Button type="submit" loading={pending} className="w-full mt-1">
        Entrar
      </Button>
    </form>
  );
}