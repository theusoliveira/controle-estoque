'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { produtos, movimentacoes } from '@/lib/db/schema';
import { schemaProduto } from '@/lib/validations';
import { eq, and, ilike, lte, or, sql } from 'drizzle-orm';
import type { FiltrosProduto } from '@/types';

export async function listarProdutos(filtros?: FiltrosProduto) {
  const condicoes = [];

  condicoes.push(eq(produtos.ativo, 1));

  if (filtros?.busca) {
    condicoes.push(
      or(
        ilike(produtos.nome, `%${filtros.busca}%`),
        ilike(produtos.marca, `%${filtros.busca}%`),
        ilike(produtos.sku, `%${filtros.busca}%`),
        ilike(produtos.lote, `%${filtros.busca}%`),
        ilike(produtos.fornecedor, `%${filtros.busca}%`)
      )
    );
  }

  if (filtros?.categoriaId) {
    condicoes.push(eq(produtos.categoriaId, filtros.categoriaId));
  }

  if (filtros?.marca) {
    condicoes.push(ilike(produtos.marca, `%${filtros.marca}%`));
  }

  if (filtros?.estoqueBaixo) {
    condicoes.push(sql`${produtos.quantidade} <= ${produtos.quantidadeMinima}`);
  }

  if (filtros?.validadeProxima) {
    const em30Dias = new Date();
    em30Dias.setDate(em30Dias.getDate() + 30);
    condicoes.push(
      and(
        sql`${produtos.validade} IS NOT NULL`,
        lte(produtos.validade, em30Dias)
      )
    );
  }

  return db.query.produtos.findMany({
    where: condicoes.length > 0 ? and(...condicoes) : undefined,
    with: { categoria: true },
    orderBy: (p, { asc }) => [asc(p.nome)],
  });
}

export async function buscarProduto(id: number) {
  return db.query.produtos.findFirst({
    where: eq(produtos.id, id),
    with: { categoria: true },
  });
}

function prepararValoresProduto(validado: ReturnType<typeof schemaProduto.parse>) {
  return {
    nome: validado.nome,
    descricao: validado.descricao ?? null,
    categoriaId: validado.categoriaId ?? null,
    marca: validado.marca ?? null,
    sku: validado.sku ?? null,
    lote: validado.lote ?? null,
    validade: validado.validade ? new Date(validado.validade) : null,
    preco: validado.preco != null ? String(validado.preco) : null,
    precoCusto: validado.precoCusto != null ? String(validado.precoCusto) : null,
    quantidade: validado.quantidade,
    quantidadeMinima: validado.quantidadeMinima ?? 0,
    unidade: validado.unidade ?? 'un',
    localizacao: validado.localizacao ?? null,
    numeroNota: validado.numeroNota ?? null,
    fornecedor: validado.fornecedor ?? null,
    observacoes: validado.observacoes ?? null,
  };
}

export async function criarProduto(data: unknown) {
  try {
    const validado = schemaProduto.parse(data);
    const valores = prepararValoresProduto(validado);

    const [novo] = await db
      .insert(produtos)
      .values(valores)
      .returning();

    revalidatePath('/produtos');
    revalidatePath('/dashboard');
    return { sucesso: true, produto: novo };
  } catch (err) {
    console.error('Erro ao criar produto:', err);
    return { sucesso: false, erro: 'Erro ao cadastrar produto' };
  }
}

export async function atualizarProduto(id: number, data: unknown) {
  try {
    const validado = schemaProduto.parse(data);
    const valores = prepararValoresProduto(validado);

    const [atualizado] = await db
      .update(produtos)
      .set({ ...valores, atualizadoEm: new Date() })
      .where(eq(produtos.id, id))
      .returning();

    revalidatePath('/produtos');
    revalidatePath('/dashboard');
    return { sucesso: true, produto: atualizado };
  } catch (err) {
    console.error('Erro ao atualizar produto:', err);
    return { sucesso: false, erro: 'Erro ao atualizar produto' };
  }
}

export async function excluirProduto(id: number) {
  try {
    await db.delete(produtos).where(eq(produtos.id, id));

    revalidatePath('/produtos');
    revalidatePath('/dashboard');
    return { sucesso: true };
  } catch (err) {
    console.error('Erro ao excluir produto:', err);
    return { sucesso: false, erro: 'Erro ao excluir produto' };
  }
}

export async function obterEstatisticas() {
  const [totalProdutos] = await db
    .select({ count: sql<number>`count(*)` })
    .from(produtos)
    .where(eq(produtos.ativo, 1));

  const [estoqueBaixoCount] = await db
    .select({ count: sql<number>`count(*)` })
    .from(produtos)
    .where(
      and(
        eq(produtos.ativo, 1),
        sql`${produtos.quantidade} <= ${produtos.quantidadeMinima}`
      )
    );

  const em30Dias = new Date();
  em30Dias.setDate(em30Dias.getDate() + 30);

  const [validadeProximaCount] = await db
    .select({ count: sql<number>`count(*)` })
    .from(produtos)
    .where(
      and(
        eq(produtos.ativo, 1),
        sql`${produtos.validade} IS NOT NULL`,
        lte(produtos.validade, em30Dias)
      )
    );

  const [valorTotal] = await db
    .select({
      valor: sql<number>`COALESCE(SUM(CAST(${produtos.preco} AS DECIMAL) * ${produtos.quantidade}), 0)`,
    })
    .from(produtos)
    .where(eq(produtos.ativo, 1));

  const inicioMes = new Date();
  inicioMes.setDate(1);
  inicioMes.setHours(0, 0, 0, 0);

  const [entradasMes] = await db
    .select({ total: sql<number>`COALESCE(SUM(${movimentacoes.quantidade}), 0)` })
    .from(movimentacoes)
    .where(
      and(
        eq(movimentacoes.tipo, 'entrada'),
        sql`${movimentacoes.criadoEm} >= ${inicioMes}`
      )
    );

  const [saidasMes] = await db
    .select({ total: sql<number>`COALESCE(SUM(${movimentacoes.quantidade}), 0)` })
    .from(movimentacoes)
    .where(
      and(
        eq(movimentacoes.tipo, 'saida'),
        sql`${movimentacoes.criadoEm} >= ${inicioMes}`
      )
    );

  return {
    totalProdutos: Number(totalProdutos.count),
    estoqueBaixo: Number(estoqueBaixoCount.count),
    validadeProxima: Number(validadeProximaCount.count),
    valorTotalEstoque: Number(valorTotal.valor),
    totalEntradas: Number(entradasMes.total),
    totalSaidas: Number(saidasMes.total),
  };
}