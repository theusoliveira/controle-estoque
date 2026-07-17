'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { movimentacoes, produtos } from '@/lib/db/schema';
import { schemaMovimentacao } from '@/lib/validations';
import { eq, and, gte, lte, desc } from 'drizzle-orm';
import type { FiltrosMovimentacao } from '@/types';
import { exigirOrganizacaoAtiva } from '@/lib/auth/organizacao-context';

export async function listarMovimentacoes(filtros?: FiltrosMovimentacao) {
  const organizacao = await exigirOrganizacaoAtiva();
  const condicoes = [eq(movimentacoes.organizacaoId, organizacao.id)];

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
    where: and(...condicoes),
    with: { produto: true },
    orderBy: [desc(movimentacoes.criadoEm)],
    limit: 200,
  });
}

export async function registrarMovimentacao(data: unknown) {
  const organizacao = await exigirOrganizacaoAtiva();

  try {
    const validado = schemaMovimentacao.parse(data);

    const produto = await db.query.produtos.findFirst({
      where: and(eq(produtos.id, validado.produtoId), eq(produtos.organizacaoId, organizacao.id)),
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

    await db.insert(movimentacoes).values({
      organizacaoId: organizacao.id,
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

    await db
      .update(produtos)
      .set({ quantidade: quantidadeNova, atualizadoEm: new Date() })
      .where(and(eq(produtos.id, validado.produtoId), eq(produtos.organizacaoId, organizacao.id)));

    revalidatePath('/produtos');
    revalidatePath('/movimentacoes');
    revalidatePath('/dashboard');
    return { sucesso: true };
  } catch (err) {
    console.error('Erro ao registrar movimentação:', err);
    return { sucesso: false, erro: 'Erro interno ao registrar movimentação' };
  }
}

export async function atualizarMovimentacao(id: number, data: unknown) {
  const organizacao = await exigirOrganizacaoAtiva();

  try {
    const validado = schemaMovimentacao.parse(data);

    // Busca movimentação atual (escopada pela organização) para reverter o estoque
    const movAtual = await db.query.movimentacoes.findFirst({
      where: and(eq(movimentacoes.id, id), eq(movimentacoes.organizacaoId, organizacao.id)),
    });

    if (!movAtual) {
      return { sucesso: false, erro: 'Movimentação não encontrada' };
    }

    const produto = await db.query.produtos.findFirst({
      where: and(eq(produtos.id, movAtual.produtoId), eq(produtos.organizacaoId, organizacao.id)),
    });

    if (!produto) {
      return { sucesso: false, erro: 'Produto não encontrado' };
    }

    // Reverte o efeito da movimentação antiga no estoque
    let estoqueRevertido: number;
    if (movAtual.tipo === 'entrada') {
      estoqueRevertido = produto.quantidade - movAtual.quantidade;
    } else {
      estoqueRevertido = produto.quantidade + movAtual.quantidade;
    }

    // Aplica o efeito da nova movimentação
    let quantidadeNova: number;
    if (validado.tipo === 'entrada') {
      quantidadeNova = estoqueRevertido + validado.quantidade;
    } else {
      if (validado.quantidade > estoqueRevertido) {
        return { sucesso: false, erro: 'Quantidade insuficiente em estoque' };
      }
      quantidadeNova = estoqueRevertido - validado.quantidade;
    }

    await db
      .update(movimentacoes)
      .set({
        tipo: validado.tipo,
        quantidade: validado.quantidade,
        quantidadeAnterior: estoqueRevertido,
        quantidadeNova,
        motivo: validado.motivo ?? null,
        numeroNota: validado.numeroNota ?? null,
        responsavel: validado.responsavel ?? null,
        observacoes: validado.observacoes ?? null,
      })
      .where(and(eq(movimentacoes.id, id), eq(movimentacoes.organizacaoId, organizacao.id)));

    await db
      .update(produtos)
      .set({ quantidade: quantidadeNova, atualizadoEm: new Date() })
      .where(and(eq(produtos.id, movAtual.produtoId), eq(produtos.organizacaoId, organizacao.id)));

    revalidatePath('/produtos');
    revalidatePath('/movimentacoes');
    revalidatePath('/dashboard');
    return { sucesso: true };
  } catch (err) {
    console.error('Erro ao atualizar movimentação:', err);
    return { sucesso: false, erro: 'Erro interno ao atualizar movimentação' };
  }
}

export async function excluirMovimentacao(id: number) {
  const organizacao = await exigirOrganizacaoAtiva();

  try {
    // Busca movimentação (escopada) para reverter o estoque antes de deletar
    const movAtual = await db.query.movimentacoes.findFirst({
      where: and(eq(movimentacoes.id, id), eq(movimentacoes.organizacaoId, organizacao.id)),
    });

    if (!movAtual) {
      return { sucesso: false, erro: 'Movimentação não encontrada' };
    }

    const produto = await db.query.produtos.findFirst({
      where: and(eq(produtos.id, movAtual.produtoId), eq(produtos.organizacaoId, organizacao.id)),
    });

    if (!produto) {
      return { sucesso: false, erro: 'Produto não encontrado' };
    }

    // Reverte o efeito da movimentação no estoque
    let quantidadeRevertida: number;
    if (movAtual.tipo === 'entrada') {
      quantidadeRevertida = produto.quantidade - movAtual.quantidade;
    } else {
      quantidadeRevertida = produto.quantidade + movAtual.quantidade;
    }

    if (quantidadeRevertida < 0) {
      return { sucesso: false, erro: 'Não é possível excluir: o estoque ficaria negativo' };
    }

    await db
      .delete(movimentacoes)
      .where(and(eq(movimentacoes.id, id), eq(movimentacoes.organizacaoId, organizacao.id)));

    await db
      .update(produtos)
      .set({ quantidade: quantidadeRevertida, atualizadoEm: new Date() })
      .where(and(eq(produtos.id, movAtual.produtoId), eq(produtos.organizacaoId, organizacao.id)));

    revalidatePath('/produtos');
    revalidatePath('/movimentacoes');
    revalidatePath('/dashboard');
    return { sucesso: true };
  } catch (err) {
    console.error('Erro ao excluir movimentação:', err);
    return { sucesso: false, erro: 'Erro interno ao excluir movimentação' };
  }
}
