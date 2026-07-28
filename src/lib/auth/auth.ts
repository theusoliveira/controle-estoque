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
  trustHost: true,
  session: {
    strategy: 'jwt',
    // Janela deslizante: o token vale 7 dias contados a partir da última
    // renovação, e `updateAge` faz essa renovação acontecer no máximo uma vez
    // por hora de uso. Efeito prático: quem usa o app regularmente nunca é
    // deslogado; uma sessão realmente abandonada expira em até 7 dias.
    //
    // O valor anterior (12h) era curto para o uso real: quem abrisse o app às
    // 7h e ficasse sem mexer até depois das 19h precisava logar de novo, e um
    // turno longo ou um plantão que virasse o dia batia no limite.
    maxAge: 7 * 24 * 60 * 60,
    updateAge: 60 * 60,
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
