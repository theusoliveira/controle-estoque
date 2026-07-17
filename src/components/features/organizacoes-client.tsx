'use client';

import { useState, useCallback } from 'react';
import Link from 'next/link';
import { Plus, Users, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/toast';
import { criarOrganizacao } from '@/actions/organizacoes';
import { OrganizacaoForm } from './organizacao-form';
import type { OrganizacaoFormData } from '@/lib/validations';

interface OrganizacaoResumo {
  id: number;
  nome: string;
  slug: string;
  ativa: boolean;
  totalMembros: number;
}

export function OrganizacoesClient({
  organizacoesIniciais,
}: {
  organizacoesIniciais: OrganizacaoResumo[];
}) {
  const { toast } = useToast();
  const [modalAberto, setModalAberto] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleCriar = useCallback(
    async (data: OrganizacaoFormData) => {
      setLoading(true);
      try {
        const resultado = await criarOrganizacao(data);
        if (resultado.sucesso) {
          toast('Organização criada com sucesso!');
          setModalAberto(false);
        } else {
          toast(resultado.erro ?? 'Erro ao criar organização.', 'error');
        }
      } catch {
        toast('Erro ao criar organização.', 'error');
      } finally {
        setLoading(false);
      }
    },
    [toast]
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <Button onClick={() => setModalAberto(true)}>
          <Plus size={16} />
          Nova organização
        </Button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
        {organizacoesIniciais.length === 0 && (
          <div className="p-12 text-center text-sm text-slate-400">
            Nenhuma organização cadastrada ainda.
          </div>
        )}
        {organizacoesIniciais.map((org) => (
          <Link
            key={org.id}
            href={`/admin/organizacoes/${org.id}`}
            className="flex items-center justify-between px-5 py-4 hover:bg-slate-50 transition-colors"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-slate-900">{org.nome}</span>
                <Badge variant={org.ativa ? 'success' : 'danger'}>
                  {org.ativa ? 'Ativa' : 'Inativa'}
                </Badge>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                <Users size={12} />
                {org.totalMembros} {org.totalMembros === 1 ? 'membro' : 'membros'}
              </div>
            </div>
            <ChevronRight size={18} className="text-slate-300" />
          </Link>
        ))}
      </div>

      <Modal open={modalAberto} onClose={() => setModalAberto(false)} title="Nova organização" size="lg">
        <OrganizacaoForm onSubmit={handleCriar} onCancel={() => setModalAberto(false)} loading={loading} />
      </Modal>
    </div>
  );
}
