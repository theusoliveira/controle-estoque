import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { eq, and } from 'drizzle-orm';
import { db } from '@/lib/db';
import { usuariosOrganizacoes, organizacoes } from '@/lib/db/schema';
import { auth } from '@/lib/auth/auth';
import type { OrganizacaoComPapel } from '@/lib/db/schema';

export const COOKIE_ORGANIZACAO_ATIVA = 'org_ativa';

/**
 * Retorna o usuário autenticado ou redireciona para /login.
 * Use em Server Components/Pages que exigem sessão.
 *
 * Envolvido em `cache()`: várias partes da árvore (layout, actions, outras
 * funções deste arquivo) chamam isso na mesma requisição — sem isso, cada
 * chamada reexecutaria `auth()` e potencialmente uma query ao banco.
 */
export const exigirUsuario = cache(async function exigirUsuario() {
  const session = await auth();
  if (!session?.user) {
    redirect('/login');
  }
  return session.user;
});

/** Retorna o usuário autenticado ou redireciona caso não seja super admin. */
export async function exigirSuperAdmin() {
  const usuario = await exigirUsuario();
  if (!usuario.superAdmin) {
    redirect('/dashboard');
  }
  return usuario;
}

/**
 * Lista as organizações (com papel) às quais o usuário pertence.
 * Também em `cache()` — evita repetir a mesma query quando o layout e uma
 * page/action pedem essa informação dentro da mesma requisição.
 */
export const listarOrganizacoesDoUsuario = cache(async function listarOrganizacoesDoUsuario(
  usuarioId: string
): Promise<OrganizacaoComPapel[]> {
  const vinculos = await db.query.usuariosOrganizacoes.findMany({
    where: eq(usuariosOrganizacoes.usuarioId, usuarioId),
    with: { organizacao: true },
    orderBy: (v, { asc }) => [asc(v.criadoEm)],
  });

  return vinculos
    .filter((v) => v.organizacao.ativa)
    .map((v) => ({ ...v.organizacao, papel: v.papel }));
});

/**
 * Garante que existe uma organização ativa válida para o usuário atual
 * (checando o cookie e o vínculo no banco). Se não houver nenhuma
 * organização selecionada/válida, usa a primeira disponível.
 * Redireciona para /sem-organizacao se o usuário não pertencer a nenhuma.
 */
export const exigirOrganizacaoAtiva = cache(async function exigirOrganizacaoAtiva(): Promise<OrganizacaoComPapel> {
  const usuario = await exigirUsuario();
  const organizacoesDoUsuario = await listarOrganizacoesDoUsuario(usuario.id);

  if (organizacoesDoUsuario.length === 0) {
    redirect('/sem-organizacao');
  }

  const cookieStore = await cookies();
  const idCookie = cookieStore.get(COOKIE_ORGANIZACAO_ATIVA)?.value;
  const idSelecionado = idCookie ? Number(idCookie) : null;

  const organizacaoValida = organizacoesDoUsuario.find((o) => o.id === idSelecionado);

  return organizacaoValida ?? organizacoesDoUsuario[0];
});

/** Retorna o papel do usuário em uma organização específica, ou null se não vinculado. */
export const obterPapelNaOrganizacao = cache(async function obterPapelNaOrganizacao(
  usuarioId: string,
  organizacaoId: number
) {
  const vinculo = await db.query.usuariosOrganizacoes.findFirst({
    where: and(
      eq(usuariosOrganizacoes.usuarioId, usuarioId),
      eq(usuariosOrganizacoes.organizacaoId, organizacaoId)
    ),
  });
  return vinculo?.papel ?? null;
});

/** Garante que o usuário atual é admin da organização informada (ou super admin). */
export async function exigirAdminDaOrganizacao(organizacaoId: number) {
  const usuario = await exigirUsuario();
  if (usuario.superAdmin) return usuario;

  const papel = await obterPapelNaOrganizacao(usuario.id, organizacaoId);
  if (papel !== 'admin') {
    redirect('/dashboard');
  }
  return usuario;
}

/** Busca uma organização pelo id (uso interno/admin). */
export const buscarOrganizacaoPorId = cache(async function buscarOrganizacaoPorId(id: number) {
  return db.query.organizacoes.findFirst({ where: eq(organizacoes.id, id) });
});
