'use server';

import { randomBytes } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { eq, and, isNull, asc } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/lib/db';
import { convites, usuarios, usuariosOrganizacoes } from '@/lib/db/schema';
import { gerarHashSenha } from '@/lib/auth/senha';
import {
  exigirAdminDaOrganizacao,
  exigirUsuario,
  COOKIE_ORGANIZACAO_ATIVA,
} from '@/lib/auth/organizacao-context';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

const DIAS_EXPIRACAO_CONVITE = 7;

const schemaConvite = z.object({
  email: z.string().email('E-mail inválido'),
  papel: z.enum(['admin', 'membro']).default('membro'),
});

const schemaCriarConta = z
  .object({
    nome: z.string().min(2, 'Nome é obrigatório').max(150),
    senha: z.string().min(8, 'A senha deve ter ao menos 8 caracteres'),
    confirmarSenha: z.string(),
  })
  .refine((v) => v.senha === v.confirmarSenha, {
    message: 'As senhas não coincidem',
    path: ['confirmarSenha'],
  });

export async function criarConvite(organizacaoId: number, data: unknown) {
  await exigirAdminDaOrganizacao(organizacaoId);

  try {
    const validado = schemaConvite.parse(data);
    const emailNormalizado = validado.email.toLowerCase().trim();

    // Já é membro da organização?
    const usuarioExistente = await db.query.usuarios.findFirst({
      where: eq(usuarios.email, emailNormalizado),
    });
    if (usuarioExistente) {
      const jaMembro = await db.query.usuariosOrganizacoes.findFirst({
        where: and(
          eq(usuariosOrganizacoes.usuarioId, usuarioExistente.id),
          eq(usuariosOrganizacoes.organizacaoId, organizacaoId)
        ),
      });
      if (jaMembro) {
        return { sucesso: false, erro: 'Esse usuário já pertence a essa organização' };
      }
    }

    const token = randomBytes(32).toString('hex');
    const expiraEm = new Date();
    expiraEm.setDate(expiraEm.getDate() + DIAS_EXPIRACAO_CONVITE);

    const usuarioAtual = await exigirUsuario();

    const [convite] = await db
      .insert(convites)
      .values({
        email: emailNormalizado,
        organizacaoId,
        papel: validado.papel,
        token,
        criadoPorUsuarioId: usuarioAtual.id,
        expiraEm,
      })
      .returning();

    revalidatePath('/admin');
    revalidatePath(`/admin/organizacoes/${organizacaoId}`);
    revalidatePath('/configuracoes/usuarios');

    return { sucesso: true, convite, linkConvite: `/convite/${token}` };
  } catch (err) {
    if (err instanceof z.ZodError) {
      return { sucesso: false, erro: err.issues[0]?.message ?? 'Dados inválidos' };
    }
    console.error('Erro ao criar convite:', err);
    return { sucesso: false, erro: 'Erro ao criar convite' };
  }
}

export async function listarConvitesPendentes(organizacaoId: number) {
  await exigirAdminDaOrganizacao(organizacaoId);

  return db.query.convites.findMany({
    where: and(eq(convites.organizacaoId, organizacaoId), isNull(convites.aceitoEm)),
    orderBy: [asc(convites.criadoEm)],
  });
}

export async function revogarConvite(id: number, organizacaoId: number) {
  await exigirAdminDaOrganizacao(organizacaoId);

  try {
    await db.delete(convites).where(and(eq(convites.id, id), eq(convites.organizacaoId, organizacaoId)));
    revalidatePath('/admin');
    revalidatePath(`/admin/organizacoes/${organizacaoId}`);
    revalidatePath('/configuracoes/usuarios');
    return { sucesso: true };
  } catch (err) {
    console.error('Erro ao revogar convite:', err);
    return { sucesso: false, erro: 'Erro ao revogar convite' };
  }
}

/** Busca pública de um convite pelo token (para a tela de aceite). */
export async function buscarConvitePorToken(token: string) {
  const convite = await db.query.convites.findFirst({
    where: eq(convites.token, token),
    with: { organizacao: true },
  });

  if (!convite) return { valido: false as const, motivo: 'Convite não encontrado' };
  if (convite.aceitoEm) return { valido: false as const, motivo: 'Este convite já foi utilizado' };
  if (convite.expiraEm < new Date()) return { valido: false as const, motivo: 'Este convite expirou' };
  if (!convite.organizacao.ativa) return { valido: false as const, motivo: 'Organização inativa' };

  const usuarioExistente = await db.query.usuarios.findFirst({
    where: eq(usuarios.email, convite.email),
  });

  return { valido: true as const, convite, usuarioJaExiste: Boolean(usuarioExistente) };
}

async function vincularUsuarioNaOrganizacao(usuarioId: string, organizacaoId: number, papel: 'admin' | 'membro') {
  const jaVinculado = await db.query.usuariosOrganizacoes.findFirst({
    where: and(
      eq(usuariosOrganizacoes.usuarioId, usuarioId),
      eq(usuariosOrganizacoes.organizacaoId, organizacaoId)
    ),
  });
  if (!jaVinculado) {
    await db.insert(usuariosOrganizacoes).values({ usuarioId, organizacaoId, papel });
  }
}

/** Aceita um convite criando uma nova conta (usuário ainda não existe). */
export async function aceitarConviteNovoUsuario(token: string, data: unknown) {
  try {
    const resultado = await buscarConvitePorToken(token);
    if (!resultado.valido) {
      return { sucesso: false, erro: resultado.motivo };
    }
    if (resultado.usuarioJaExiste) {
      return { sucesso: false, erro: 'Já existe uma conta com esse e-mail. Faça login para aceitar o convite.' };
    }

    const validado = schemaCriarConta.parse(data);
    const senhaHash = await gerarHashSenha(validado.senha);

    const [novoUsuario] = await db
      .insert(usuarios)
      .values({
        nome: validado.nome,
        email: resultado.convite.email,
        senhaHash,
      })
      .returning();

    await vincularUsuarioNaOrganizacao(novoUsuario.id, resultado.convite.organizacaoId, resultado.convite.papel);
    await db.update(convites).set({ aceitoEm: new Date() }).where(eq(convites.id, resultado.convite.id));

    // Deixa a organização já selecionada para quando o usuário fizer login
    const cookieStore = await cookies();
    cookieStore.set(COOKIE_ORGANIZACAO_ATIVA, String(resultado.convite.organizacaoId), {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
    });

    redirect('/login?conta=criada');
  } catch (err) {
    if (err instanceof z.ZodError) {
      return { sucesso: false, erro: err.issues[0]?.message ?? 'Dados inválidos' };
    }
    // NEXT_REDIRECT do redirect() acima — deixa propagar
    if (err && typeof err === 'object' && 'digest' in err && String(err.digest).startsWith('NEXT_REDIRECT')) {
      throw err;
    }
    console.error('Erro ao aceitar convite:', err);
    return { sucesso: false, erro: 'Erro ao aceitar convite' };
  }
}

/** Aceita um convite para um usuário já autenticado (conta já existente). */
export async function aceitarConviteUsuarioExistente(token: string) {
  const usuarioAtual = await exigirUsuario();

  const resultado = await buscarConvitePorToken(token);
  if (!resultado.valido) {
    return { sucesso: false, erro: resultado.motivo };
  }

  if (resultado.convite.email !== usuarioAtual.email?.toLowerCase()) {
    return { sucesso: false, erro: 'Este convite foi enviado para outro e-mail' };
  }

  await vincularUsuarioNaOrganizacao(usuarioAtual.id, resultado.convite.organizacaoId, resultado.convite.papel);
  await db.update(convites).set({ aceitoEm: new Date() }).where(eq(convites.id, resultado.convite.id));

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_ORGANIZACAO_ATIVA, String(resultado.convite.organizacaoId), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  });

  redirect('/dashboard');
}
