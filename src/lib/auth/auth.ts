import NextAuth, { CredentialsSignin } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { usuarios } from '@/lib/db/schema';
import { verificarSenha } from '@/lib/auth/senha';
import { contaBloqueada, registrarLoginSucesso, registrarTentativaFalha } from '@/lib/auth/rate-limit';

/** Erro customizado para diferenciar bloqueio temporário de credencial inválida. */
export class ContaBloqueadaError extends CredentialsSignin {
  code = 'ContaBloqueada';
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: {
    strategy: 'jwt',
    maxAge: 12 * 60 * 60, // 12 horas — sessão expira e exige novo login
    updateAge: 60 * 60, // renova o token a cada 1h de uso ativo
  },
  pages: {
    signIn: '/login',
  },
  providers: [
    Credentials({
      name: 'Credenciais',
      credentials: {
        email: { label: 'E-mail', type: 'email' },
        senha: { label: 'Senha', type: 'password' },
      },
      async authorize(credentials) {
        const email = credentials?.email as string | undefined;
        const senha = credentials?.senha as string | undefined;

        if (!email || !senha) return null;

        const usuario = await db.query.usuarios.findFirst({
          where: eq(usuarios.email, email.toLowerCase().trim()),
        });

        // Sempre executa a comparação de hash mesmo se o usuário não existir,
        // usando um hash "fantasma" — evita que o tempo de resposta revele
        // se o e-mail está cadastrado (mitigação de timing attack/enumeração).
        const hashParaComparar = usuario?.senhaHash ?? '$2b$12$invalidoinvalidoinvalidoinvalidoinvalidoinvalid';
        const senhaValida = await verificarSenha(senha, hashParaComparar);

        if (!usuario || !usuario.ativo) return null;

        if (await contaBloqueada(usuario.id)) {
          throw new ContaBloqueadaError();
        }

        if (!senhaValida) {
          await registrarTentativaFalha(usuario.id);
          return null;
        }

        await registrarLoginSucesso(usuario.id);

        return {
          id: usuario.id,
          name: usuario.nome,
          email: usuario.email,
          superAdmin: usuario.superAdmin,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id as string;
        token.superAdmin = Boolean((user as { superAdmin?: boolean }).superAdmin);
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.superAdmin = Boolean(token.superAdmin);
      }
      return session;
    },
  },
});
