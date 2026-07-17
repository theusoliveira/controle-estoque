import 'server-only';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { usuarios } from '@/lib/db/schema';

const MAX_TENTATIVAS = 5;
const BLOQUEIO_MINUTOS = 15;

/**
 * Verifica se a conta está temporariamente bloqueada por excesso de
 * tentativas de login incorretas. Persistido no banco (não em memória),
 * então funciona corretamente mesmo com múltiplas instâncias do servidor.
 */
export async function contaBloqueada(usuarioId: string): Promise<boolean> {
  const usuario = await db.query.usuarios.findFirst({
    where: eq(usuarios.id, usuarioId),
    columns: { bloqueadoAte: true },
  });

  return Boolean(usuario?.bloqueadoAte && usuario.bloqueadoAte > new Date());
}

/** Registra uma tentativa de login inválida e bloqueia a conta se exceder o limite. */
export async function registrarTentativaFalha(usuarioId: string): Promise<void> {
  const usuario = await db.query.usuarios.findFirst({
    where: eq(usuarios.id, usuarioId),
    columns: { tentativasLoginFalhas: true },
  });

  const tentativas = (usuario?.tentativasLoginFalhas ?? 0) + 1;
  const deveBloquear = tentativas >= MAX_TENTATIVAS;

  await db
    .update(usuarios)
    .set({
      tentativasLoginFalhas: deveBloquear ? 0 : tentativas,
      bloqueadoAte: deveBloquear
        ? new Date(Date.now() + BLOQUEIO_MINUTOS * 60 * 1000)
        : undefined,
    })
    .where(eq(usuarios.id, usuarioId));
}

/** Zera o contador de tentativas após um login bem-sucedido. */
export async function registrarLoginSucesso(usuarioId: string): Promise<void> {
  await db
    .update(usuarios)
    .set({ tentativasLoginFalhas: 0, bloqueadoAte: null })
    .where(eq(usuarios.id, usuarioId));
}
