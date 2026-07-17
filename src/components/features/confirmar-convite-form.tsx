'use client';

import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { aceitarConviteUsuarioExistente } from '@/actions/convites';

export function ConfirmarConviteForm({ token }: { token: string }) {
  const [pending, startTransition] = useTransition();
  const [erro, setErro] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-3">
      <Button
        className="w-full"
        loading={pending}
        onClick={() =>
          startTransition(async () => {
            const resultado = await aceitarConviteUsuarioExistente(token);
            if (resultado && !resultado.sucesso) {
              setErro(resultado.erro ?? 'Não foi possível aceitar o convite');
            }
          })
        }
      >
        Confirmar e entrar na organização
      </Button>
      {erro && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
          {erro}
        </p>
      )}
    </div>
  );
}
