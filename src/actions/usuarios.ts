'use server';

import { revalidatePath } from 'next/cache';
import { eq, and } from 'drizzle-orm';
import { db } from '@/lib/db';
import { usuariosOrganizacoes } from '@/lib/db/schema';
import { exigirAdminDaOrganizacao } from '@/lib/auth/organizacao-context';

export async function listarMembrosDaOrganizacao(organizacaoId: number) {
  await exigirAdminDaOrganizacao(organizacaoId);

  const vinculos = await db.query.usuariosOrganizacoes.findMany({
    where: eq(usuariosOrganizacoes.organizacaoId, organizacaoId),
    with: { usuario: true },
    orderBy: (v, { asc }) => [asc(v.criadoEm)],
  });

  return vinculos.map((v) => ({
    vinculoId: v.id,
    usuarioId: v.usuario.id,
    nome: v.usuario.nome,
    email: v.usuario.email,
    papel: v.papel,
    ativo: v.usuario.ativo,
    membroDesde: v.criadoEm,
  }));
}

export async function alterarPapelMembro(
  organizacaoId: number,
  usuarioId: string,
  papel: 'admin' | 'membro'
) {
  const usuarioAtual = await exigirAdminDaOrganizacao(organizacaoId);

  if (usuarioAtual.id === usuarioId && papel === 'membro') {
    return { sucesso: false, erro: 'Você não pode remover seu próprio papel de admin' };
  }

  try {
    await db
      .update(usuariosOrganizacoes)
      .set({ papel })
      .where(
        and(
          eq(usuariosOrganizacoes.usuarioId, usuarioId),
          eq(usuariosOrganizacoes.organizacaoId, organizacaoId)
        )
      );

    revalidatePath('/configuracoes/usuarios');
    revalidatePath(`/admin/organizacoes/${organizacaoId}`);
    return { sucesso: true };
  } catch (err) {
    console.error('Erro ao alterar papel do membro:', err);
    return { sucesso: false, erro: 'Erro ao alterar papel do membro' };
  }
}

export async function removerMembro(organizacaoId: number, usuarioId: string) {
  const usuarioAtual = await exigirAdminDaOrganizacao(organizacaoId);

  if (usuarioAtual.id === usuarioId) {
    return { sucesso: false, erro: 'Você não pode remover a si mesmo da organização' };
  }

  try {
    await db
      .delete(usuariosOrganizacoes)
      .where(
        and(
          eq(usuariosOrganizacoes.usuarioId, usuarioId),
          eq(usuariosOrganizacoes.organizacaoId, organizacaoId)
        )
      );

    revalidatePath('/configuracoes/usuarios');
    revalidatePath(`/admin/organizacoes/${organizacaoId}`);
    return { sucesso: true };
  } catch (err) {
    console.error('Erro ao remover membro:', err);
    return { sucesso: false, erro: 'Erro ao remover membro' };
  }
}
