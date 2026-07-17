'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { categorias } from '@/lib/db/schema';
import { schemaCategoria } from '@/lib/validations';
import { asc, eq, and } from 'drizzle-orm';
import { exigirOrganizacaoAtiva } from '@/lib/auth/organizacao-context';

export async function listarCategorias() {
  const organizacao = await exigirOrganizacaoAtiva();

  return db
    .select()
    .from(categorias)
    .where(eq(categorias.organizacaoId, organizacao.id))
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
    revalidatePath('/produtos');
    return { sucesso: true, categoria: nova };
  } catch (err) {
    console.error('Erro ao criar categoria:', err);
    return { sucesso: false, erro: 'Erro ao criar categoria' };
  }
}
