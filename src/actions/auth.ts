'use server';

import { cookies } from 'next/headers';
import { AuthError } from 'next-auth';
import { signIn, signOut, ContaBloqueadaError } from '@/lib/auth/auth';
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

export async function sair() {
  await signOut({ redirect: false }); // idem — sem redirect interno

  // Reforço defensivo: em produção (Netlify), o Set-Cookie de exclusão gerado
  // pelo signOut() às vezes não chega a limpar a sessão no navegador quando a
  // action roda atrás do proxy/edge da Netlify. Apagamos os cookies de auth
  // manualmente aqui para garantir que a sessão realmente termine, usando os
  // mesmos nomes/prefixos que o Auth.js usa (o prefixo muda com useSecureCookies).
  const cookieStore = await cookies();
  const seguro = process.env.NODE_ENV === 'production';

  cookieStore.delete(`${seguro ? '__Secure-' : ''}authjs.session-token`);
  cookieStore.delete(`${seguro ? '__Secure-' : ''}authjs.callback-url`);
  cookieStore.delete(`${seguro ? '__Host-' : ''}authjs.csrf-token`);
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
