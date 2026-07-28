'use client';

import { useState, useCallback } from 'react';
import { Plus, Edit2, Trash2, Tag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Modal } from '@/components/ui/modal';
import { Badge } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/toast';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { criarCategoria, atualizarCategoria, excluirCategoria } from '@/actions/categorias';
import type { CategoriaFormData } from '@/lib/validations';

export interface CategoriaComContagem {
  id: number;
  organizacaoId: number;
  nome: string;
  descricao: string | null;
  criadoEm: Date;
  totalProdutos: number;
}

interface CategoriasClientProps {
  categoriasIniciais: CategoriaComContagem[];
}

export function CategoriasClient({ categoriasIniciais }: CategoriasClientProps) {
  const { toast } = useToast();
  const confirmar = useConfirm();

  const [modalAberto, setModalAberto] = useState(false);
  const [categoriaEditando, setCategoriaEditando] = useState<CategoriaComContagem | null>(null);
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [erroNome, setErroNome] = useState<string | undefined>();
  const [loadingForm, setLoadingForm] = useState(false);
  const [excluindoId, setExcluindoId] = useState<number | null>(null);

  const abrirNovo = useCallback(() => {
    setCategoriaEditando(null);
    setNome('');
    setDescricao('');
    setErroNome(undefined);
    setModalAberto(true);
  }, []);

  const abrirEdicao = useCallback((categoria: CategoriaComContagem) => {
    setCategoriaEditando(categoria);
    setNome(categoria.nome);
    setDescricao(categoria.descricao ?? '');
    setErroNome(undefined);
    setModalAberto(true);
  }, []);

  const fecharModal = useCallback(() => {
    setModalAberto(false);
    setCategoriaEditando(null);
    setNome('');
    setDescricao('');
    setErroNome(undefined);
  }, []);

  const handleSalvar = useCallback(async () => {
    if (!nome.trim()) {
      setErroNome('Nome é obrigatório');
      return;
    }
    setErroNome(undefined);
    setLoadingForm(true);
    const data: CategoriaFormData = { nome: nome.trim(), descricao: descricao.trim() || null };
    try {
      const resultado = categoriaEditando
        ? await atualizarCategoria(categoriaEditando.id, data)
        : await criarCategoria(data);

      if (resultado.sucesso) {
        toast(categoriaEditando ? 'Categoria atualizada com sucesso!' : 'Categoria cadastrada com sucesso!');
        fecharModal();
      } else {
        toast(resultado.erro ?? 'Erro ao salvar categoria.', 'error');
      }
    } catch {
      toast('Erro ao salvar categoria.', 'error');
    } finally {
      setLoadingForm(false);
    }
  }, [nome, descricao, categoriaEditando, toast, fecharModal]);

  const handleExcluir = useCallback(
    async (categoria: CategoriaComContagem) => {
      if (categoria.totalProdutos > 0) {
        toast(
          `Não é possível excluir "${categoria.nome}": há ${categoria.totalProdutos} produto${categoria.totalProdutos === 1 ? '' : 's'} vinculado${categoria.totalProdutos === 1 ? '' : 's'} a ela.`,
          'error'
        );
        return;
      }
      const confirmado = await confirmar({
        title: `Excluir a categoria "${categoria.nome}"?`,
        confirmLabel: 'Excluir',
        destructive: true,
      });
      if (!confirmado) return;
      setExcluindoId(categoria.id);
      try {
        const resultado = await excluirCategoria(categoria.id);
        if (resultado.sucesso) {
          toast('Categoria excluída.');
        } else {
          toast(resultado.erro ?? 'Erro ao excluir categoria.', 'error');
        }
      } finally {
        setExcluindoId(null);
      }
    },
    [toast, confirmar]
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <Button onClick={abrirNovo}>
          <Plus size={16} />
          Nova categoria
        </Button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="divide-y divide-slate-100">
          {categoriasIniciais.length === 0 && (
            <div className="p-8 text-center text-sm text-slate-400 flex flex-col items-center gap-2">
              <Tag size={22} className="text-slate-300" />
              Nenhuma categoria cadastrada ainda.
            </div>
          )}
          {categoriasIniciais.map((categoria) => {
            const excluindo = excluindoId === categoria.id;
            const semProdutos = categoria.totalProdutos === 0;
            return (
              <div
                key={categoria.id}
                className={`flex items-center justify-between gap-3 px-5 py-3 transition-opacity ${excluindo ? 'opacity-50' : ''}`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-slate-900 truncate">{categoria.nome}</p>
                    <Badge variant={semProdutos ? 'outline' : 'info'}>
                      {categoria.totalProdutos} produto{categoria.totalProdutos === 1 ? '' : 's'}
                    </Badge>
                  </div>
                  {categoria.descricao && (
                    <p className="text-xs text-slate-500 truncate mt-0.5">{categoria.descricao}</p>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => abrirEdicao(categoria)}
                    disabled={excluindo}
                    className="text-slate-400 hover:text-slate-700 disabled:opacity-30 disabled:pointer-events-none p-1.5 rounded-lg hover:bg-slate-100"
                    aria-label="Editar categoria"
                  >
                    <Edit2 size={15} />
                  </button>
                  <button
                    onClick={() => handleExcluir(categoria)}
                    disabled={excluindo || !semProdutos}
                    title={!semProdutos ? 'Só é possível excluir categorias sem produtos vinculados' : undefined}
                    className="text-slate-400 hover:text-red-600 disabled:opacity-30 disabled:pointer-events-none p-1.5 rounded-lg hover:bg-red-50"
                    aria-label="Excluir categoria"
                  >
                    {excluindo ? <Spinner size="sm" /> : <Trash2 size={15} />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <Modal
        open={modalAberto}
        onClose={fecharModal}
        title={categoriaEditando ? 'Editar categoria' : 'Nova categoria'}
        size="sm"
      >
        <div className="flex flex-col gap-4">
          <Input
            label="Nome"
            required
            autoFocus
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            error={erroNome}
            placeholder="Ex: Limpeza"
          />
          <Textarea
            label="Descrição"
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="Descrição opcional da categoria..."
          />
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={fecharModal}>
              Cancelar
            </Button>
            <Button type="button" onClick={handleSalvar} loading={loadingForm}>
              {categoriaEditando ? 'Salvar alterações' : 'Cadastrar categoria'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
