'use client';

import { useState, useCallback } from 'react';
import { Trash2, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { alternarStatusUsuario, excluirUsuarioPermanentemente } from '@/actions/admin-usuarios';
import { formatarData } from '@/lib/utils';

interface UsuarioOrg {
  id: number;
  nome: string;
  papel: 'admin' | 'membro';
}

export interface UsuarioAdmin {
  id: string;
  nome: string;
  email: string;
  ativo: boolean;
  superAdmin: boolean;
  criadoEm: Date;
  organizacoes: UsuarioOrg[];
}

export function AdminUsuariosClient({
  usuariosIniciais,
  usuarioAtualId,
}: {
  usuariosIniciais: UsuarioAdmin[];
  usuarioAtualId: string;
}) {
  const { toast } = useToast();
  const confirmar = useConfirm();
  const [usuarios, setUsuarios] = useState(usuariosIniciais);
  const [carregandoId, setCarregandoId] = useState<string | null>(null);

  const handleAlternarStatus = useCallback(
    async (usuario: UsuarioAdmin) => {
      setCarregandoId(usuario.id);
      try {
        const resultado = await alternarStatusUsuario(usuario.id, !usuario.ativo);
        if (resultado.sucesso) {
          setUsuarios((lista) =>
            lista.map((u) => (u.id === usuario.id ? { ...u, ativo: !u.ativo } : u))
          );
          toast(!usuario.ativo ? 'Usuário ativado.' : 'Usuário desativado.');
        } else {
          toast(resultado.erro ?? 'Erro ao atualizar usuário.', 'error');
        }
      } finally {
        setCarregandoId(null);
      }
    },
    [toast]
  );

  const handleExcluir = useCallback(
    async (usuario: UsuarioAdmin) => {
      const confirmado = await confirmar({
        title: `Excluir "${usuario.nome}" permanentemente?`,
        description: `${usuario.email} — essa ação não pode ser desfeita e remove o acesso dele a todas as organizações.`,
        confirmLabel: 'Excluir permanentemente',
        destructive: true,
      });
      if (!confirmado) return;

      setCarregandoId(usuario.id);
      try {
        const resultado = await excluirUsuarioPermanentemente(usuario.id);
        if (resultado.sucesso) {
          setUsuarios((lista) => lista.filter((u) => u.id !== usuario.id));
          toast('Usuário excluído permanentemente.');
        } else {
          toast(resultado.erro ?? 'Erro ao excluir usuário.', 'error');
        }
      } finally {
        setCarregandoId(null);
      }
    },
    [toast, confirmar]
  );

  return (
    <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
      {usuarios.length === 0 && (
        <div className="p-12 text-center text-sm text-slate-400">Nenhum usuário cadastrado.</div>
      )}
      {usuarios.map((usuario) => {
        const carregando = carregandoId === usuario.id;
        const ehVoce = usuario.id === usuarioAtualId;

        return (
          <div key={usuario.id} className="flex items-center justify-between gap-3 px-5 py-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-sm font-medium text-slate-900 truncate">
                  {usuario.nome} {ehVoce && <span className="text-slate-400 font-normal">(você)</span>}
                </p>
                {usuario.superAdmin && (
                  <Badge variant="info">
                    <ShieldCheck size={11} className="mr-1" />
                    Super admin
                  </Badge>
                )}
                <Badge variant={usuario.ativo ? 'success' : 'danger'}>
                  {usuario.ativo ? 'Ativo' : 'Inativo'}
                </Badge>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">{usuario.email}</p>
              <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                {usuario.organizacoes.length === 0 ? (
                  <span className="text-xs text-slate-400">Sem organização vinculada</span>
                ) : (
                  usuario.organizacoes.map((org) => (
                    <Badge key={org.id} variant="outline">
                      {org.nome} · {org.papel === 'admin' ? 'admin' : 'membro'}
                    </Badge>
                  ))
                )}
              </div>
              <p className="text-xs text-slate-400 mt-1.5">Criado em {formatarData(usuario.criadoEm)}</p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="outline"
                size="sm"
                loading={carregando}
                disabled={ehVoce}
                onClick={() => handleAlternarStatus(usuario)}
              >
                {usuario.ativo ? 'Desativar' : 'Ativar'}
              </Button>
              <button
                onClick={() => handleExcluir(usuario)}
                disabled={ehVoce || carregando}
                className="text-slate-400 hover:text-red-600 disabled:opacity-30 disabled:pointer-events-none p-2 rounded-lg hover:bg-red-50"
                aria-label="Excluir usuário permanentemente"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
