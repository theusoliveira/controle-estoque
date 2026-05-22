'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { categorias } from '@/lib/db/schema';
import { schemaCategoria } from '@/lib/validations';
import { asc } from 'drizzle-orm';

export async function listarCategorias() {
  return db.select().from(categorias).orderBy(asc(categorias.nome));
}

export async function criarCategoria(data: unknown) {
  const validado = schemaCategoria.parse(data);
  const [nova] = await db.insert(categorias).values(validado).returning();
  revalidatePath('/produtos');
  return { sucesso: true, categoria: nova };
}
