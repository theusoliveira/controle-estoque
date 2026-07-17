'use client';

import { useState, useCallback } from 'react';
import { Pencil, Building2, MapPin, User } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast';
import { alternarStatusOrganizacao, atualizarOrganizacao } from '@/actions/organizacoes';
import { OrganizacaoForm } from './organizacao-form';
import {
  MembrosOrganizacaoClient,
  type MembroOrganizacao,
  type ConviteOrganizacao,
} from '@/components/features/membros-organizacao-client';
import type { Organizacao } from '@/lib/db/schema';
import type { OrganizacaoFormData } from '@/lib/validations';

function formatarDocumento(org: Organizacao) {
  if (!org.documento) return null;
  return `${org.tipoDocumento === 'cpf' ? 'CPF' : 'CNPJ'}: ${org.documento}`;
}

function formatarEndereco(org: Organizacao) {
  const partes = [
    [org.logradouro, org.numero].filter(Boolean).join(', '),
    org.complemento,
    org.bairro,
    [org.cidade, org.uf].filter(Boolean).join('/'),
    org.cep,
  ].filter(Boolean);
  return partes.length > 0 ? partes.join(' — ') : null;
}

export function OrganizacaoDetalheClient({
  organizacao: organizacaoInicial,
  membrosIniciais,
  convitesIniciais,
}: {
  organizacao: Organizacao;
  membrosIniciais: MembroOrganizacao[];
  convitesIniciais: ConviteOrganizacao[];
}) {
  const { toast } = useToast();
  const [organizacao, setOrganizacao] = useState(organizacaoInicial);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [modalEdicao, setModalEdicao] = useState(false);
  const [loadingEdicao, setLoadingEdicao] = useState(false);

  const alternar = useCallback(async () => {
    setLoadingStatus(true);
    try {
      const resultado = await alternarStatusOrganizacao(organizacao.id, !organizacao.ativa);
      if (resultado.sucesso) {
        setOrganizacao((o) => ({ ...o, ativa: !o.ativa }));
        toast(!organizacao.ativa ? 'Organização ativada.' : 'Organização desativada.');
      } else {
        toast(resultado.erro ?? 'Erro ao atualizar organização.', 'error');
      }
    } finally {
      setLoadingStatus(false);
    }
  }, [organizacao.ativa, organizacao.id, toast]);

  const handleEditar = useCallback(
    async (data: OrganizacaoFormData) => {
      setLoadingEdicao(true);
      try {
        const resultado = await atualizarOrganizacao(organizacao.id, data);
        if (resultado.sucesso && resultado.organizacao) {
          setOrganizacao(resultado.organizacao);
          toast('Organização atualizada!');
          setModalEdicao(false);
        } else {
          toast(resultado.erro ?? 'Erro ao atualizar organização.', 'error');
        }
      } finally {
        setLoadingEdicao(false);
      }
    },
    [organizacao.id, toast]
  );

  const documento = formatarDocumento(organizacao);
  const endereco = formatarEndereco(organizacao);

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl border border-slate-200 bg-white px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-semibold text-slate-900">{organizacao.nome}</h1>
              <Badge variant={organizacao.ativa ? 'success' : 'danger'}>
                {organizacao.ativa ? 'Ativa' : 'Inativa'}
              </Badge>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">/{organizacao.slug}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button variant="outline" size="sm" onClick={() => setModalEdicao(true)}>
              <Pencil size={14} />
              Editar
            </Button>
            <Button
              variant={organizacao.ativa ? 'outline' : 'default'}
              size="sm"
              loading={loadingStatus}
              onClick={alternar}
            >
              {organizacao.ativa ? 'Desativar' : 'Ativar'}
            </Button>
          </div>
        </div>

        {(documento || endereco || organizacao.telefone || organizacao.responsavelNome) && (
          <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            {(documento || organizacao.telefone) && (
              <div className="flex items-start gap-2 text-slate-600">
                <Building2 size={15} className="mt-0.5 shrink-0 text-slate-400" />
                <div>
                  {documento && <p>{documento}</p>}
                  {organizacao.telefone && <p>{organizacao.telefone}</p>}
                </div>
              </div>
            )}
            {endereco && (
              <div className="flex items-start gap-2 text-slate-600">
                <MapPin size={15} className="mt-0.5 shrink-0 text-slate-400" />
                <p>{endereco}</p>
              </div>
            )}
            {organizacao.responsavelNome && (
              <div className="flex items-start gap-2 text-slate-600 sm:col-span-2">
                <User size={15} className="mt-0.5 shrink-0 text-slate-400" />
                <p>
                  {organizacao.responsavelNome}
                  {organizacao.responsavelEmail && ` · ${organizacao.responsavelEmail}`}
                  {organizacao.responsavelTelefone && ` · ${organizacao.responsavelTelefone}`}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      <MembrosOrganizacaoClient
        organizacaoId={organizacao.id}
        membrosIniciais={membrosIniciais}
        convitesIniciais={convitesIniciais}
      />

      <Modal open={modalEdicao} onClose={() => setModalEdicao(false)} title="Editar organização" size="lg">
        <OrganizacaoForm
          organizacao={organizacao}
          onSubmit={handleEditar}
          onCancel={() => setModalEdicao(false)}
          loading={loadingEdicao}
        />
      </Modal>
    </div>
  );
}
