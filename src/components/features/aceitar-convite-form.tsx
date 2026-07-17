'use client';

import { useActionState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { aceitarConviteNovoUsuario } from '@/actions/convites';

interface Estado {
  erro: string | null;
}

export function AceitarConviteForm({ token, email }: { token: string; email: string }) {
  const [state, formAction, pending] = useActionState<Estado, FormData>(
    async (_prev, formData) => {
      const nome = String(formData.get('nome') ?? '');
      const senha = String(formData.get('senha') ?? '');
      const confirmarSenha = String(formData.get('confirmarSenha') ?? '');
      const resultado = await aceitarConviteNovoUsuario(token, { nome, senha, confirmarSenha });
      return { erro: resultado.sucesso ? null : resultado.erro ?? 'Erro ao aceitar convite' };
    },
    { erro: null }
  );

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <Input label="E-mail" value={email} disabled readOnly />
      <Input label="Nome completo" name="nome" placeholder="Seu nome" required autoFocus />
      <Input label="Senha" name="senha" type="password" placeholder="Mínimo 8 caracteres" required />
      <Input label="Confirmar senha" name="confirmarSenha" type="password" required />

      {state.erro && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
          {state.erro}
        </p>
      )}

      <Button type="submit" loading={pending} className="w-full mt-1">
        Criar conta
      </Button>
    </form>
  );
}
