'use server';

import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { usuarios } from '@/lib/db/schema';
import { exigirSuperAdmin } from '@/lib/auth/organizacao-context';

export async function listarTodosUsuarios() {
  await exigirSuperAdmin();

  const todos = await db.query.usuarios.findMany({
    with: {
      organizacoes: { with: { organizacao: true } },
    },
    orderBy: (u, { asc }) => [asc(u.nome)],
  });

  return todos.map((u) => ({
    id: u.id,
    nome: u.nome,
    email: u.email,
    ativo: u.ativo,
    superAdmin: u.superAdmin,
    criadoEm: u.criadoEm,
    organizacoes: u.organizacoes.map((v) => ({
      id: v.organizacao.id,
      nome: v.organizacao.nome,
      papel: v.papel,
    })),
  }));
}

export async function alternarStatusUsuario(usuarioId: string, ativo: boolean) {
  const usuarioAtual = await exigirSuperAdmin();

  if (usuarioAtual.id === usuarioId) {
    return { sucesso: false, erro: 'Você não pode desativar sua própria conta' };
  }

  try {
    await db.update(usuarios).set({ ativo }).where(eq(usuarios.id, usuarioId));
    revalidatePath('/admin/usuarios');
    return { sucesso: true };
  } catch (err) {
    console.error('Erro ao atualizar status do usuário:', err);
    return { sucesso: false, erro: 'Erro ao atualizar usuário' };
  }
}

/**
 * Exclui a conta do usuário permanentemente do banco de dados.
 * Remove também, em cascata, seus vínculos com organizações
 * (tabela usuarios_organizacoes). Convites que ele criou são
 * preservados, apenas perdem a referência de quem os criou.
 */
export async function excluirUsuarioPermanentemente(usuarioId: string) {
  const usuarioAtual = await exigirSuperAdmin();

  if (usuarioAtual.id === usuarioId) {
    return { sucesso: false, erro: 'Você não pode excluir sua própria conta' };
  }

  try {
    await db.delete(usuarios).where(eq(usuarios.id, usuarioId));
    revalidatePath('/admin/usuarios');
    revalidatePath('/admin');
    return { sucesso: true };
  } catch (err) {
    console.error('Erro ao excluir usuário:', err);
    return { sucesso: false, erro: 'Erro ao excluir usuário' };
  }
}
