'use client';

import { useEffect } from 'react';
import { useToast } from '@/components/ui/toast';

export function PwaUpdater() {
  const { toast } = useToast();

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    const avisarAtualizacaoDisponivel = (worker: ServiceWorker) => {
      toast('Uma nova versão do app está disponível.', 'success', {
        label: 'Atualizar agora',
        onClick: () => {
          worker.postMessage({ type: 'SKIP_WAITING' });
        },
      });
    };

    navigator.serviceWorker.register('/sw.js').then((reg) => {
      // Já existe um worker esperando (ex: usuário abriu o app depois de um
      // deploy novo, sem estar com a aba aberta durante a atualização).
      if (reg.waiting && reg.active) {
        avisarAtualizacaoDisponivel(reg.waiting);
      }

      reg.addEventListener('updatefound', () => {
        const novoWorker = reg.installing;
        if (!novoWorker) return;

        novoWorker.addEventListener('statechange', () => {
          // 'installed' + já existe um controller ativo = é uma atualização
          // (não a primeira instalação do service worker).
          if (novoWorker.state === 'installed' && navigator.serviceWorker.controller) {
            avisarAtualizacaoDisponivel(novoWorker);
          }
        });
      });
    }).catch(() => {});

    // Quando o novo worker assume o controle, recarrega para servir os
    // assets mais recentes.
    let recarregando = false;
    const aoTrocarController = () => {
      if (recarregando) return;
      recarregando = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', aoTrocarController);

    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', aoTrocarController);
    };
  }, [toast]);

  return null;
}
