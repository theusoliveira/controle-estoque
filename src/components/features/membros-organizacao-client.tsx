'use client';

import { useState, useCallback } from 'react';
import { UserPlus, Trash2, Copy, Check, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Modal } from '@/components/ui/modal';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/toast';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { criarConvite, revogarConvite } from '@/actions/convites';
import { alterarPapelMembro, removerMembro } from '@/actions/usuarios';
import { formatarData } from '@/lib/utils';

export interface MembroOrganizacao {
  vinculoId: number;
  usuarioId: string;
  nome: string;
  email: string;
  papel: 'admin' | 'membro';
  ativo: boolean;
  membroDesde: Date;
}

export interface ConviteOrganizacao {
  id: number;
  email: string;
  papel: 'admin' | 'membro';
  token: string;
  expiraEm: Date;
}

export function MembrosOrganizacaoClient({
  organizacaoId,
  membrosIniciais,
  convitesIniciais,
  usuarioAtualId,
}: {
  organizacaoId: number;
  membrosIniciais: MembroOrganizacao[];
  convitesIniciais: ConviteOrganizacao[];
  usuarioAtualId?: string;
}) {
  const { toast } = useToast();
  const confirmar = useConfirm();
  const [modalConvite, setModalConvite] = useState(false);
  const [email, setEmail] = useState('');
  const [papel, setPapel] = useState<'admin' | 'membro'>('membro');
  const [loading, setLoading] = useState(false);
  const [linkGerado, setLinkGerado] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);

  const fecharModal = useCallback(() => {
    setModalConvite(false);
    setEmail('');
    setPapel('membro');
    setLinkGerado(null);
    setCopiado(false);
  }, []);

  const handleConvidar = useCallback(async () => {
    setLoading(true);
    try {
      const resultado = await criarConvite(organizacaoId, { email, papel });
      if (resultado.sucesso && resultado.linkConvite) {
        const urlCompleta = `${window.location.origin}${resultado.linkConvite}`;
        setLinkGerado(urlCompleta);
        toast('Convite criado com sucesso!');
      } else {
        toast(resultado.erro ?? 'Erro ao criar convite.', 'error');
      }
    } catch {
      toast('Erro ao criar convite.', 'error');
    } finally {
      setLoading(false);
    }
  }, [email, papel, organizacaoId, toast]);

  const copiarLink = useCallback(() => {
    if (!linkGerado) return;
    navigator.clipboard.writeText(linkGerado);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  }, [linkGerado]);

  const handleAlterarPapel = useCallback(
    async (usuarioId: string, novoPapel: 'admin' | 'membro') => {
      const resultado = await alterarPapelMembro(organizacaoId, usuarioId, novoPapel);
      if (!resultado.sucesso) toast(resultado.erro ?? 'Erro ao alterar papel.', 'error');
      else toast('Papel atualizado!');
    },
    [organizacaoId, toast]
  );

  const handleRemover = useCallback(
    async (usuarioId: string, nome: string) => {
      const confirmado = await confirmar({
        title: `Remover ${nome} desta organização?`,
        confirmLabel: 'Remover',
        destructive: true,
      });
      if (!confirmado) return;
      const resultado = await removerMembro(organizacaoId, usuarioId);
      if (!resultado.sucesso) toast(resultado.erro ?? 'Erro ao remover membro.', 'error');
      else toast('Membro removido.');
    },
    [organizacaoId, toast, confirmar]
  );

  const handleRevogar = useCallback(
    async (id: number) => {
      const resultado = await revogarConvite(id, organizacaoId);
      if (!resultado.sucesso) toast(resultado.erro ?? 'Erro ao revogar convite.', 'error');
      else toast('Convite revogado.');
    },
    [organizacaoId, toast]
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <Button onClick={() => setModalConvite(true)}>
          <UserPlus size={16} />
          Convidar usuário
        </Button>
      </div>

      {/* Membros */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-900">Membros</h3>
        </div>
        <div className="divide-y divide-slate-100">
          {membrosIniciais.length === 0 && (
            <div className="p-8 text-center text-sm text-slate-400">Nenhum membro ainda.</div>
          )}
          {membrosIniciais.map((m) => (
            <div key={m.vinculoId} className="flex items-center justify-between gap-3 px-5 py-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900 truncate">
                  {m.nome} {m.usuarioId === usuarioAtualId && <span className="text-slate-400">(você)</span>}
                </p>
                <p className="text-xs text-slate-500 truncate">{m.email}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <select
                  value={m.papel}
                  onChange={(e) => handleAlterarPapel(m.usuarioId, e.target.value as 'admin' | 'membro')}
                  disabled={m.usuarioId === usuarioAtualId}
                  className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700 disabled:opacity-50"
                >
                  <option value="membro">Membro</option>
                  <option value="admin">Admin</option>
                </select>
                <button
                  onClick={() => handleRemover(m.usuarioId, m.nome)}
                  disabled={m.usuarioId === usuarioAtualId}
                  className="text-slate-400 hover:text-red-600 disabled:opacity-30 disabled:pointer-events-none p-1.5 rounded-lg hover:bg-red-50"
                  aria-label="Remover membro"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Convites pendentes */}
      {convitesIniciais.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900">Convites pendentes</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {convitesIniciais.map((c) => (
              <div key={c.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{c.email}</p>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                    <Clock size={11} />
                    Expira em {formatarData(c.expiraEm)}
                    <Badge variant="outline" className="ml-1">
                      {c.papel === 'admin' ? 'Admin' : 'Membro'}
                    </Badge>
                  </div>
                </div>
                <button
                  onClick={() => handleRevogar(c.id)}
                  className="text-slate-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50 shrink-0"
                  aria-label="Revogar convite"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal open={modalConvite} onClose={fecharModal} title="Convidar usuário" size="sm">
        {linkGerado ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-slate-600">
              Copie o link abaixo e envie para <strong>{email}</strong>. Ele expira em 7 dias.
            </p>
            <div className="flex items-center gap-2">
              <input
                readOnly
                value={linkGerado}
                className="h-10 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-600"
                onFocus={(e) => e.currentTarget.select()}
              />
              <Button variant="outline" size="icon" onClick={copiarLink} aria-label="Copiar link">
                {copiado ? <Check size={15} className="text-green-600" /> : <Copy size={15} />}
              </Button>
            </div>
            <Button variant="secondary" onClick={fecharModal} className="w-full">
              Concluir
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <Input
              label="E-mail"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="usuario@empresa.com"
              required
              autoFocus
            />
            <Select
              label="Papel"
              value={papel}
              onChange={(e) => setPapel(e.target.value as 'admin' | 'membro')}
              options={[
                { value: 'membro', label: 'Membro' },
                { value: 'admin', label: 'Admin da organização' },
              ]}
            />
            <Button onClick={handleConvidar} loading={loading} disabled={!email.trim()} className="w-full">
              Gerar convite
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
