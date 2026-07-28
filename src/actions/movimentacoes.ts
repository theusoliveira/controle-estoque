'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { movimentacoes, produtos } from '@/lib/db/schema';
import { schemaMovimentacao } from '@/lib/validations';
import { eq, and, gte, lte, desc, sql } from 'drizzle-orm';
import type { FiltrosMovimentacao } from '@/types';
import { exigirOrganizacaoAtiva } from '@/lib/auth/organizacao-context';
import { tratarErroAction } from '@/lib/erros-action';

/**
 * Converte tipo + quantidade no efeito assinado sobre o saldo do produto.
 * Centralizado para que registrar/atualizar/excluir não repitam a regra de
 * sinal — era daí que vinham as divergências entre as três funções.
 */
function calcularDelta(tipo: 'entrada' | 'saida', quantidade: number): number {
  return tipo === 'entrada' ? quantidade : -quantidade;
}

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
    const delta = calcularDelta(validado.tipo, validado.quantidade);

    // O saldo é lido e escrito em UMA única instrução SQL. Ler o produto antes
    // e depois gravar `quantidadeNova` calculada em JS abre uma janela de race
    // condition: duas saídas simultâneas leem o mesmo saldo e a segunda
    // sobrescreve a primeira (estoque "some" ou fica negativo). Aqui o próprio
    // Postgres soma sobre o valor corrente, e a checagem de saldo suficiente
    // vive no WHERE — se não houver estoque, nenhuma linha é atualizada.
    const [atualizado] = await db
      .update(produtos)
      .set({
        quantidade: sql`${produtos.quantidade} + ${delta}`,
        atualizadoEm: new Date(),
      })
      .where(
        and(
          eq(produtos.id, validado.produtoId),
          eq(produtos.organizacaoId, organizacao.id),
          sql`${produtos.quantidade} + ${delta} >= 0`
        )
      )
      .returning({ quantidadeNova: produtos.quantidade });

    if (!atualizado) {
      // Ou o produto não existe/não é da organização, ou faltaria estoque.
      const existe = await db.query.produtos.findFirst({
        where: and(eq(produtos.id, validado.produtoId), eq(produtos.organizacaoId, organizacao.id)),
        columns: { id: true },
      });
      return {
        sucesso: false,
        erro: existe ? 'Quantidade insuficiente em estoque' : 'Produto não encontrado',
      };
    }

    await db.insert(movimentacoes).values({
      organizacaoId: organizacao.id,
      produtoId: validado.produtoId,
      tipo: validado.tipo,
      quantidade: validado.quantidade,
      quantidadeAnterior: atualizado.quantidadeNova - delta,
      quantidadeNova: atualizado.quantidadeNova,
      motivo: validado.motivo ?? null,
      numeroNota: validado.numeroNota ?? null,
      responsavel: validado.responsavel ?? null,
      observacoes: validado.observacoes ?? null,
    });

    revalidatePath('/produtos');
    revalidatePath('/movimentacoes');
    revalidatePath('/dashboard');
    return { sucesso: true as const };
  } catch (err) {
    return tratarErroAction(err, 'registrarMovimentacao', 'Erro interno ao registrar movimentação');
  }
}

export async function atualizarMovimentacao(id: number, data: unknown) {
  const organizacao = await exigirOrganizacaoAtiva();

  try {
    const validado = schemaMovimentacao.parse(data);

    // Busca movimentação atual (escopada pela organização) para saber qual
    // efeito precisa ser desfeito antes de aplicar o novo.
    const movAtual = await db.query.movimentacoes.findFirst({
      where: and(eq(movimentacoes.id, id), eq(movimentacoes.organizacaoId, organizacao.id)),
    });

    if (!movAtual) {
      return { sucesso: false, erro: 'Movimentação não encontrada' };
    }

    // O formulário aceita trocar o produto, mas esta action sempre ajustou o
    // saldo do produto original — a troca era ignorada em silêncio, deixando os
    // dois saldos errados. Melhor recusar de forma explícita.
    if (validado.produtoId !== movAtual.produtoId) {
      return {
        sucesso: false,
        erro: 'Não é possível trocar o produto de uma movimentação. Exclua e registre uma nova.',
      };
    }

    // Em vez de reverter e reaplicar em dois passos sobre um saldo lido antes,
    // calculamos o ajuste líquido e deixamos o Postgres aplicá-lo sobre o valor
    // corrente da linha. A garantia de saldo não-negativo fica no WHERE.
    const deltaAntigo = calcularDelta(movAtual.tipo, movAtual.quantidade);
    const deltaNovo = calcularDelta(validado.tipo, validado.quantidade);
    const ajuste = deltaNovo - deltaAntigo;

    const [atualizado] = await db
      .update(produtos)
      .set({
        quantidade: sql`${produtos.quantidade} + ${ajuste}`,
        atualizadoEm: new Date(),
      })
      .where(
        and(
          eq(produtos.id, movAtual.produtoId),
          eq(produtos.organizacaoId, organizacao.id),
          sql`${produtos.quantidade} + ${ajuste} >= 0`
        )
      )
      .returning({ quantidadeNova: produtos.quantidade });

    if (!atualizado) {
      const existe = await db.query.produtos.findFirst({
        where: and(eq(produtos.id, movAtual.produtoId), eq(produtos.organizacaoId, organizacao.id)),
        columns: { id: true },
      });
      return {
        sucesso: false,
        erro: existe ? 'Quantidade insuficiente em estoque' : 'Produto não encontrado',
      };
    }

    await db
      .update(movimentacoes)
      .set({
        tipo: validado.tipo,
        quantidade: validado.quantidade,
        quantidadeAnterior: atualizado.quantidadeNova - deltaNovo,
        quantidadeNova: atualizado.quantidadeNova,
        motivo: validado.motivo ?? null,
        numeroNota: validado.numeroNota ?? null,
        responsavel: validado.responsavel ?? null,
        observacoes: validado.observacoes ?? null,
      })
      .where(and(eq(movimentacoes.id, id), eq(movimentacoes.organizacaoId, organizacao.id)));

    revalidatePath('/produtos');
    revalidatePath('/movimentacoes');
    revalidatePath('/dashboard');
    return { sucesso: true as const };
  } catch (err) {
    return tratarErroAction(err, 'atualizarMovimentacao', 'Erro interno ao atualizar movimentação');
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

    // Desfaz o efeito da movimentação no estoque em uma única instrução, sobre
    // o saldo corrente. O WHERE impede que a reversão deixe o estoque negativo.
    const ajuste = -calcularDelta(movAtual.tipo, movAtual.quantidade);

    const [atualizado] = await db
      .update(produtos)
      .set({
        quantidade: sql`${produtos.quantidade} + ${ajuste}`,
        atualizadoEm: new Date(),
      })
      .where(
        and(
          eq(produtos.id, movAtual.produtoId),
          eq(produtos.organizacaoId, organizacao.id),
          sql`${produtos.quantidade} + ${ajuste} >= 0`
        )
      )
      .returning({ id: produtos.id });

    if (!atualizado) {
      const existe = await db.query.produtos.findFirst({
        where: and(eq(produtos.id, movAtual.produtoId), eq(produtos.organizacaoId, organizacao.id)),
        columns: { id: true },
      });
      return {
        sucesso: false,
        erro: existe
          ? 'Não é possível excluir: o estoque ficaria negativo'
          : 'Produto não encontrado',
      };
    }

    await db
      .delete(movimentacoes)
      .where(and(eq(movimentacoes.id, id), eq(movimentacoes.organizacaoId, organizacao.id)));

    revalidatePath('/produtos');
    revalidatePath('/movimentacoes');
    revalidatePath('/dashboard');
    return { sucesso: true as const };
  } catch (err) {
    return tratarErroAction(err, 'excluirMovimentacao', 'Erro interno ao excluir movimentação');
  }
}
