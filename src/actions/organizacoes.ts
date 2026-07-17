'use server';

import { revalidatePath } from 'next/cache';
import { eq, asc, sql, ne, and } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/lib/db';
import { organizacoes, usuariosOrganizacoes } from '@/lib/db/schema';
import { exigirSuperAdmin } from '@/lib/auth/organizacao-context';
import { schemaOrganizacao } from '@/lib/validations';

function gerarSlug(nome: string) {
  return nome
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function prepararValoresOrganizacao(validado: z.infer<typeof schemaOrganizacao>) {
  return {
    nome: validado.nome,
    tipoDocumento: validado.tipoDocumento ?? null,
    documento: validado.documento ? validado.documento.trim() : null,
    telefone: validado.telefone ?? null,
    cep: validado.cep ?? null,
    logradouro: validado.logradouro ?? null,
    numero: validado.numero ?? null,
    complemento: validado.complemento ?? null,
    bairro: validado.bairro ?? null,
    cidade: validado.cidade ?? null,
    uf: validado.uf ? validado.uf.toUpperCase() : null,
    responsavelNome: validado.responsavelNome ?? null,
    responsavelEmail: validado.responsavelEmail ?? null,
    responsavelTelefone: validado.responsavelTelefone ?? null,
    observacoes: validado.observacoes ?? null,
  };
}

export async function listarOrganizacoes() {
  await exigirSuperAdmin();

  const orgs = await db
    .select({
      id: organizacoes.id,
      nome: organizacoes.nome,
      slug: organizacoes.slug,
      ativa: organizacoes.ativa,
      criadoEm: organizacoes.criadoEm,
      totalMembros: sql<number>`count(${usuariosOrganizacoes.id})`,
    })
    .from(organizacoes)
    .leftJoin(usuariosOrganizacoes, eq(usuariosOrganizacoes.organizacaoId, organizacoes.id))
    .groupBy(organizacoes.id)
    .orderBy(asc(organizacoes.nome));

  return orgs.map((o) => ({ ...o, totalMembros: Number(o.totalMembros) }));
}

export async function criarOrganizacao(data: unknown) {
  await exigirSuperAdmin();

  try {
    const validado = schemaOrganizacao.parse(data);

    if (validado.documento) {
      const duplicado = await db.query.organizacoes.findFirst({
        where: eq(organizacoes.documento, validado.documento.trim()),
      });
      if (duplicado) {
        return { sucesso: false, erro: `Já existe uma organização com esse ${validado.tipoDocumento === 'cpf' ? 'CPF' : 'CNPJ'}` };
      }
    }

    const slugBase = gerarSlug(validado.nome) || 'organizacao';
    let slug = slugBase;
    let tentativa = 1;
    while (await db.query.organizacoes.findFirst({ where: eq(organizacoes.slug, slug) })) {
      tentativa += 1;
      slug = `${slugBase}-${tentativa}`;
    }

    const [nova] = await db
      .insert(organizacoes)
      .values({ ...prepararValoresOrganizacao(validado), slug })
      .returning();

    revalidatePath('/admin');
    return { sucesso: true, organizacao: nova };
  } catch (err) {
    if (err instanceof z.ZodError) {
      return { sucesso: false, erro: err.issues[0]?.message ?? 'Dados inválidos' };
    }
    console.error('Erro ao criar organização:', err);
    return { sucesso: false, erro: 'Erro ao criar organização' };
  }
}

export async function atualizarOrganizacao(id: number, data: unknown) {
  await exigirSuperAdmin();

  try {
    const validado = schemaOrganizacao.parse(data);

    if (validado.documento) {
      const duplicado = await db.query.organizacoes.findFirst({
        where: and(eq(organizacoes.documento, validado.documento.trim()), ne(organizacoes.id, id)),
      });
      if (duplicado) {
        return { sucesso: false, erro: `Já existe uma organização com esse ${validado.tipoDocumento === 'cpf' ? 'CPF' : 'CNPJ'}` };
      }
    }

    const [atualizada] = await db
      .update(organizacoes)
      .set(prepararValoresOrganizacao(validado))
      .where(eq(organizacoes.id, id))
      .returning();

    revalidatePath('/admin');
    revalidatePath(`/admin/organizacoes/${id}`);
    return { sucesso: true, organizacao: atualizada };
  } catch (err) {
    if (err instanceof z.ZodError) {
      return { sucesso: false, erro: err.issues[0]?.message ?? 'Dados inválidos' };
    }
    console.error('Erro ao atualizar organização:', err);
    return { sucesso: false, erro: 'Erro ao atualizar organização' };
  }
}

export async function alternarStatusOrganizacao(id: number, ativa: boolean) {
  await exigirSuperAdmin();

  try {
    await db.update(organizacoes).set({ ativa }).where(eq(organizacoes.id, id));
    revalidatePath('/admin');
    revalidatePath(`/admin/organizacoes/${id}`);
    return { sucesso: true };
  } catch (err) {
    console.error('Erro ao atualizar organização:', err);
    return { sucesso: false, erro: 'Erro ao atualizar organização' };
  }
}
