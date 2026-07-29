import type { NextAuthConfig } from 'next-auth';

// Config "leve", sem provider e sem acesso a banco — segura para o Edge Runtime.
// O middleware só precisa disso para decidir se existe sessão válida.
export const authConfig = {
  trustHost: true,
  useSecureCookies: process.env.NODE_ENV === 'production',
  session: {
    strategy: 'jwt',
    maxAge: 7 * 24 * 60 * 60,
    updateAge: 60 * 60,
  },
  pages: {
    signIn: '/login',
  },
  providers: [],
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
} satisfies NextAuthConfig;