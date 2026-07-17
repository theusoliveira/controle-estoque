import type { DefaultSession } from 'next-auth';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      superAdmin: boolean;
    } & DefaultSession['user'];
  }

  interface User {
    superAdmin?: boolean;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string;
    superAdmin: boolean;
  }
}
