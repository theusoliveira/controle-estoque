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
    return { erro: 'Informe e-mail e senha' };
  }

  try {
    await signIn('credentials', {
      email,
      senha,
      redirectTo: callbackUrl || '/dashboard',
    });
    return { erro: null };
  } catch (err) {
    if (err instanceof ContaBloqueadaError) {
      return { erro: 'Muitas tentativas incorretas. Tente novamente em alguns minutos.' };
    }
    if (err instanceof AuthError) {
      return { erro: 'E-mail ou senha inválidos' };
    }
    // NEXT_REDIRECT é lançado pelo signIn em caso de sucesso — deixa propagar
    throw err;
  }
}

export async function sair() {
  await signOut({ redirectTo: '/login' });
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
