'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { produtos, movimentacoes } from '@/lib/db/schema';
import { schemaProduto } from '@/lib/validations';
import { eq, and, ilike, lte, or, sql } from 'drizzle-orm';
import type { FiltrosProduto } from '@/types';
import { exigirOrganizacaoAtiva } from '@/lib/auth/organizacao-context';
import { tratarErroAction } from '@/lib/erros-action';

export async function listarProdutos(filtros?: FiltrosProduto) {
  const organizacao = await exigirOrganizacaoAtiva();

  const condicoes = [eq(produtos.organizacaoId, organizacao.id), eq(produtos.ativo, 1)];

  if (filtros?.busca) {
    condicoes.push(
      or(
        ilike(produtos.nome, `%${filtros.busca}%`),
        ilike(produtos.marca, `%${filtros.busca}%`),
        ilike(produtos.sku, `%${filtros.busca}%`),
        ilike(produtos.lote, `%${filtros.busca}%`),
        ilike(produtos.fornecedor, `%${filtros.busca}%`)
      )!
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
      and(sql`${produtos.validade} IS NOT NULL`, lte(produtos.validade, em30Dias))!
    );
  }

  return db.query.produtos.findMany({
    where: and(...condicoes),
    // Apenas as colunas que a listagem realmente renderiza ou filtra. O payload
    // desta query é serializado e enviado ao browser em toda navegação para
    // /produtos — campos longos como descricao e observacoes pesavam sem
    // aparecer em tela. Para editar, buscarProduto() traz o registro completo.
    columns: {
      id: true,
      nome: true,
      marca: true,
      sku: true,
      lote: true,
      fornecedor: true,
      validade: true,
      preco: true,
      quantidade: true,
      quantidadeMinima: true,
      unidade: true,
      categoriaId: true,
    },
    with: {
      categoria: { columns: { id: true, nome: true } },
    },
    orderBy: (p, { asc }) => [asc(p.nome)],
  });
}

/** Formato enxuto de produto usado na listagem (derivado da query acima). */
export type ProdutoListagem = Awaited<ReturnType<typeof listarProdutos>>[number];

export async function buscarProduto(id: number) {
  const organizacao = await exigirOrganizacaoAtiva();

  return db.query.produtos.findFirst({
    where: and(eq(produtos.id, id), eq(produtos.organizacaoId, organizacao.id)),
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
  const organizacao = await exigirOrganizacaoAtiva();

  try {
    const validado = schemaProduto.parse(data);
    const valores = prepararValoresProduto(validado);

    const [novo] = await db
      .insert(produtos)
      .values({ ...valores, organizacaoId: organizacao.id })
      .returning();

    revalidatePath('/produtos');
    revalidatePath('/dashboard');
    return { sucesso: true as const, produto: novo };
  } catch (err) {
    return tratarErroAction(err, 'criarProduto', 'Erro ao cadastrar produto');
  }
}

export async function atualizarProduto(id: number, data: unknown) {
  const organizacao = await exigirOrganizacaoAtiva();

  try {
    const validado = schemaProduto.parse(data);
    const valores = prepararValoresProduto(validado);

    const [atualizado] = await db
      .update(produtos)
      .set({ ...valores, atualizadoEm: new Date() })
      .where(and(eq(produtos.id, id), eq(produtos.organizacaoId, organizacao.id)))
      .returning();

    revalidatePath('/produtos');
    revalidatePath('/dashboard');
    return { sucesso: true as const, produto: atualizado };
  } catch (err) {
    return tratarErroAction(err, 'atualizarProduto', 'Erro ao atualizar produto');
  }
}

export async function excluirProduto(id: number) {
  const organizacao = await exigirOrganizacaoAtiva();

  try {
    await db
      .delete(produtos)
      .where(and(eq(produtos.id, id), eq(produtos.organizacaoId, organizacao.id)));

    revalidatePath('/produtos');
    revalidatePath('/dashboard');
    return { sucesso: true as const };
  } catch (err) {
    return tratarErroAction(err, 'excluirProduto', 'Erro ao excluir produto');
  }
}

export async function obterEstatisticas() {
  const organizacao = await exigirOrganizacaoAtiva();
  const orgId = organizacao.id;

  const em30Dias = new Date();
  em30Dias.setDate(em30Dias.getDate() + 30);

  const inicioMes = new Date();
  inicioMes.setDate(1);
  inicioMes.setHours(0, 0, 0, 0);

  // As 6 consultas são independentes entre si — rodar em paralelo em vez de
  // sequencialmente reduz o tempo total de ~6x a latência do banco para ~1x.
  const [
    [totalProdutos],
    [estoqueBaixoCount],
    [validadeProximaCount],
    [valorTotal],
    [entradasMes],
    [saidasMes],
  ] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)` })
      .from(produtos)
      .where(and(eq(produtos.organizacaoId, orgId), eq(produtos.ativo, 1))),
    db
      .select({ count: sql<number>`count(*)` })
      .from(produtos)
      .where(
        and(
          eq(produtos.organizacaoId, orgId),
          eq(produtos.ativo, 1),
          sql`${produtos.quantidade} <= ${produtos.quantidadeMinima}`
        )
      ),
    db
      .select({ count: sql<number>`count(*)` })
      .from(produtos)
      .where(
        and(
          eq(produtos.organizacaoId, orgId),
          eq(produtos.ativo, 1),
          sql`${produtos.validade} IS NOT NULL`,
          lte(produtos.validade, em30Dias)
        )
      ),
    db
      .select({
        valor: sql<number>`COALESCE(SUM(CAST(${produtos.preco} AS DECIMAL) * ${produtos.quantidade}), 0)`,
      })
      .from(produtos)
      .where(and(eq(produtos.organizacaoId, orgId), eq(produtos.ativo, 1))),
    db
      .select({ total: sql<number>`COALESCE(SUM(${movimentacoes.quantidade}), 0)` })
      .from(movimentacoes)
      .where(
        and(
          eq(movimentacoes.organizacaoId, orgId),
          eq(movimentacoes.tipo, 'entrada'),
          sql`${movimentacoes.criadoEm} >= ${inicioMes}`
        )
      ),
    db
      .select({ total: sql<number>`COALESCE(SUM(${movimentacoes.quantidade}), 0)` })
      .from(movimentacoes)
      .where(
        and(
          eq(movimentacoes.organizacaoId, orgId),
          eq(movimentacoes.tipo, 'saida'),
          sql`${movimentacoes.criadoEm} >= ${inicioMes}`
        )
      ),
  ]);

  return {
    totalProdutos: Number(totalProdutos.count),
    estoqueBaixo: Number(estoqueBaixoCount.count),
    validadeProxima: Number(validadeProximaCount.count),
    valorTotalEstoque: Number(valorTotal.valor),
    totalEntradas: Number(entradasMes.total),
    totalSaidas: Number(saidasMes.total),
  };
}
