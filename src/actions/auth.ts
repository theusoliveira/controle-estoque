'use server';

import { cookies } from 'next/headers';
import { AuthError } from 'next-auth';
import { signIn, ContaBloqueadaError } from '@/lib/auth/auth';
import { COOKIE_ORGANIZACAO_ATIVA, listarOrganizacoesDoUsuario, exigirUsuario } from '@/lib/auth/organizacao-context';

export async function autenticar(_prevState: unknown, formData: FormData) {
  const email = String(formData.get('email') ?? '');
  const senha = String(formData.get('senha') ?? '');
  const callbackUrl = String(formData.get('callbackUrl') ?? '/dashboard');

  if (!email || !senha) {
    return { erro: 'Informe e-mail e senha', redirecionarPara: null };
  }

  try {
    await signIn('credentials', {
      email,
      senha,
      redirect: false, // sem redirect dentro da action — evita o 303 que a Netlify mangla
    });
    return { erro: null, redirecionarPara: callbackUrl || '/dashboard' };
  } catch (err) {
    if (err instanceof ContaBloqueadaError) {
      return { erro: 'Muitas tentativas incorretas. Tente novamente em alguns minutos.', redirecionarPara: null };
    }
    if (err instanceof AuthError) {
      return { erro: 'E-mail ou senha inválidos', redirecionarPara: null };
    }
    throw err;
  }
}

/**
 * Limpa apenas o cookie de organização ativa.
 *
 * O encerramento da sessão do NextAuth propriamente dito NÃO acontece mais
 * aqui — foi movido para o client, via `signOut()` de `next-auth/react`
 * (ver `sair-button.tsx`). Motivo: essa chamada de servidor rodava como
 * Server Action em cima de uma rota protegida (ex.: POST em /dashboard), e
 * toda requisição para uma rota protegida passa pelo middleware, que chama
 * `auth()` e — por causa do `session.updateAge` (sessão "rolante") —
 * reemite um Set-Cookie *renovando* a sessão antiga na mesma resposta em
 * que o signOut() emitia o Set-Cookie de exclusão. Os dois chegavam juntos
 * ao navegador (um apagando, outro recriando o mesmo cookie), e em
 * produção o efeito vencedor era o de renovação — por isso o usuário
 * continuava logado e caía de volta no /dashboard. Chamando signOut() do
 * client contra /api/auth/signout, que está fora do matcher do middleware
 * (`matcher` já exclui `api/auth`), o middleware nunca roda nessa
 * requisição e não há mais essa corrida entre dois Set-Cookie.
 */
export async function limparOrganizacaoAtiva() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_ORGANIZACAO_ATIVA);
}

export async function selecionarOrganizacao(organizacaoId: number) {
  const usuario = await exigirUsuario();
  const organizacoesDoUsuario = await listarOrganizacoesDoUsuario(usuario.id);

  const pertence = organizacoesDoUsuario.some((o) => o.id === organizacaoId);
  if (!pertence) {
    return { sucesso: false, erro: 'Você não pertence a essa organização' };
  }

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_ORGANIZACAO_ATIVA, String(organizacaoId), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  });

  return { sucesso: true };
}
