'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { categorias, produtos } from '@/lib/db/schema';
import { schemaCategoria } from '@/lib/validations';
import { asc, eq, and, ne, sql } from 'drizzle-orm';
import { exigirOrganizacaoAtiva } from '@/lib/auth/organizacao-context';
import { tratarErroAction } from '@/lib/erros-action';

function revalidarTelas() {
  revalidatePath('/produtos');
  revalidatePath('/categorias');
}

export async function listarCategorias() {
  const organizacao = await exigirOrganizacaoAtiva();

  return db
    .select()
    .from(categorias)
    .where(eq(categorias.organizacaoId, organizacao.id))
    .orderBy(asc(categorias.nome));
}

// Mesma listagem, mas com a contagem de produtos vinculados a cada categoria
// — usada na tela de gerenciamento para decidir se a exclusão é permitida.
export async function listarCategoriasComContagem() {
  const organizacao = await exigirOrganizacaoAtiva();

  return db
    .select({
      id: categorias.id,
      organizacaoId: categorias.organizacaoId,
      nome: categorias.nome,
      descricao: categorias.descricao,
      criadoEm: categorias.criadoEm,
      totalProdutos: sql<number>`count(${produtos.id})`.mapWith(Number),
    })
    .from(categorias)
    .leftJoin(
      produtos,
      and(eq(produtos.categoriaId, categorias.id), eq(produtos.organizacaoId, organizacao.id))
    )
    .where(eq(categorias.organizacaoId, organizacao.id))
    .groupBy(categorias.id)
    .orderBy(asc(categorias.nome));
}

export async function criarCategoria(data: unknown) {
  const organizacao = await exigirOrganizacaoAtiva();

  try {
    const validado = schemaCategoria.parse(data);

    const duplicada = await db.query.categorias.findFirst({
      where: and(eq(categorias.organizacaoId, organizacao.id), eq(categorias.nome, validado.nome)),
    });
    if (duplicada) {
      return { sucesso: false, erro: 'Já existe uma categoria com esse nome' };
    }

    const [nova] = await db
      .insert(categorias)
      .values({ ...validado, organizacaoId: organizacao.id })
      .returning();
    revalidarTelas();
    return { sucesso: true as const, categoria: nova };
  } catch (err) {
    return tratarErroAction(err, 'criarCategoria', 'Erro ao criar categoria');
  }
}

export async function atualizarCategoria(id: number, data: unknown) {
  const organizacao = await exigirOrganizacaoAtiva();

  try {
    const validado = schemaCategoria.parse(data);

    const duplicada = await db.query.categorias.findFirst({
      where: and(
        eq(categorias.organizacaoId, organizacao.id),
        eq(categorias.nome, validado.nome),
        ne(categorias.id, id)
      ),
    });
    if (duplicada) {
      return { sucesso: false, erro: 'Já existe uma categoria com esse nome' };
    }

    const [atualizada] = await db
      .update(categorias)
      .set(validado)
      .where(and(eq(categorias.id, id), eq(categorias.organizacaoId, organizacao.id)))
      .returning();

    if (!atualizada) {
      return { sucesso: false, erro: 'Categoria não encontrada' };
    }

    revalidarTelas();
    return { sucesso: true as const, categoria: atualizada };
  } catch (err) {
    return tratarErroAction(err, 'atualizarCategoria', 'Erro ao atualizar categoria');
  }
}

export async function excluirCategoria(id: number) {
  const organizacao = await exigirOrganizacaoAtiva();

  try {
    const categoria = await db.query.categorias.findFirst({
      where: and(eq(categorias.id, id), eq(categorias.organizacaoId, organizacao.id)),
    });
    if (!categoria) {
      return { sucesso: false, erro: 'Categoria não encontrada' };
    }

    const [{ total }] = await db
      .select({ total: sql<number>`count(*)`.mapWith(Number) })
      .from(produtos)
      .where(and(eq(produtos.categoriaId, id), eq(produtos.organizacaoId, organizacao.id)));

    if (total > 0) {
      return {
        sucesso: false,
        erro: `Não é possível excluir: há ${total} produto${total === 1 ? '' : 's'} vinculado${total === 1 ? '' : 's'} a esta categoria`,
      };
    }

    await db
      .delete(categorias)
      .where(and(eq(categorias.id, id), eq(categorias.organizacaoId, organizacao.id)));

    revalidarTelas();
    return { sucesso: true as const };
  } catch (err) {
    return tratarErroAction(err, 'excluirCategoria', 'Erro ao excluir categoria');
  }
}
