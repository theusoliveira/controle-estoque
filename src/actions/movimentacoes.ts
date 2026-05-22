'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { movimentacoes, produtos } from '@/lib/db/schema';
import { schemaMovimentacao } from '@/lib/validations';
import { eq, and, gte, lte, desc } from 'drizzle-orm';
import type { FiltrosMovimentacao } from '@/types';

export async function listarMovimentacoes(filtros?: FiltrosMovimentacao) {
  const condicoes = [];

  if (filtros?.produtoId) {
    condicoes.push(eq(movimentacoes.produtoId, filtros.produtoId));
  }

  if (filtros?.tipo) {
    condicoes.push(eq(movimentacoes.tipo, filtros.tipo));
  }

  if (filtros?.dataInicio) {
    condicoes.push(gte(movimentacoes.criadoEm, new Date(filtros.dataInicio)));
  }

  if (filtros?.dataFim) {
    const fim = new Date(filtros.dataFim);
    fim.setHours(23, 59, 59, 999);
    condicoes.push(lte(movimentacoes.criadoEm, fim));
  }

  return db.query.movimentacoes.findMany({
    where: condicoes.length > 0 ? and(...condicoes) : undefined,
    with: { produto: true },
    orderBy: [desc(movimentacoes.criadoEm)],
    limit: 200,
  });
}

export async function registrarMovimentacao(data: unknown) {
  const validado = schemaMovimentacao.parse(data);

  // Busca produto atual
  const produto = await db.query.produtos.findFirst({
    where: eq(produtos.id, validado.produtoId),
  });

  if (!produto) {
    return { sucesso: false, erro: 'Produto não encontrado' };
  }

  const quantidadeAnterior = produto.quantidade;
  let quantidadeNova: number;

  if (validado.tipo === 'entrada') {
    quantidadeNova = quantidadeAnterior + validado.quantidade;
  } else {
    if (validado.quantidade > quantidadeAnterior) {
      return { sucesso: false, erro: 'Quantidade insuficiente em estoque' };
    }
    quantidadeNova = quantidadeAnterior - validado.quantidade;
  }

  // Registra movimentação e atualiza produto em transação
  await db.transaction(async (tx) => {
    await tx.insert(movimentacoes).values({
      produtoId: validado.produtoId,
      tipo: validado.tipo,
      quantidade: validado.quantidade,
      quantidadeAnterior,
      quantidadeNova,
      motivo: validado.motivo ?? null,
      numeroNota: validado.numeroNota ?? null,
      responsavel: validado.responsavel ?? null,
      observacoes: validado.observacoes ?? null,
    });

    await tx
      .update(produtos)
      .set({ quantidade: quantidadeNova, atualizadoEm: new Date() })
      .where(eq(produtos.id, validado.produtoId));
  });

  revalidatePath('/produtos');
  revalidatePath('/movimentacoes');
  revalidatePath('/dashboard');
  return { sucesso: true };
}
