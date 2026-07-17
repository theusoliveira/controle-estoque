'use client';

import * as React from 'react';
import { Modal } from './modal';
import { Button } from './button';

interface ConfirmOptions {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
}

interface PedidoConfirmacao {
  options: ConfirmOptions;
  resolve: (valor: boolean) => void;
}

type ConfirmarFn = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = React.createContext<ConfirmarFn>(async () => false);

/**
 * Hook para confirmações destrutivas/importantes sem usar `window.confirm()`
 * (que bloqueia a thread principal, não é estilizável e quebra a
 * consistência visual/de acessibilidade do resto do app).
 *
 * Uso: const confirmar = useConfirm();
 *      if (!(await confirmar({ title: 'Excluir produto?', destructive: true }))) return;
 */
export function useConfirm() {
  return React.useContext(ConfirmContext);
}

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [pedido, setPedido] = React.useState<PedidoConfirmacao | null>(null);

  const confirmar = React.useCallback<ConfirmarFn>((options) => {
    return new Promise<boolean>((resolve) => {
      setPedido({ options, resolve });
    });
  }, []);

  const responder = (valor: boolean) => {
    pedido?.resolve(valor);
    setPedido(null);
  };

  return (
    <ConfirmContext.Provider value={confirmar}>
      {children}
      <Modal
        open={pedido !== null}
        onClose={() => responder(false)}
        title={pedido?.options.title ?? ''}
        description={pedido?.options.description}
        size="sm"
      >
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => responder(false)}>
            {pedido?.options.cancelLabel ?? 'Cancelar'}
          </Button>
          <Button
            type="button"
            variant={pedido?.options.destructive ? 'destructive' : 'default'}
            onClick={() => responder(true)}
            autoFocus
          >
            {pedido?.options.confirmLabel ?? 'Confirmar'}
          </Button>
        </div>
      </Modal>
    </ConfirmContext.Provider>
  );
}
