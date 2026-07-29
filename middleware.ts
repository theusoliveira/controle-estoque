import { NextResponse } from 'next/server';
import NextAuth from 'next-auth';
import { authConfig } from '@/lib/auth/auth.config';

const { auth } = NextAuth(authConfig);

const ROTAS_PUBLICAS = ['/login', '/convite', '/offline'];

function construirCsp(nonce: string) {
  return [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
    // Radix UI (dialog/popover/select) aplica estilos inline via JS para
    // posicionamento — 'unsafe-inline' em style-src é necessário para isso.
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data: blob:`,
    `font-src 'self'`,
    `connect-src 'self'`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
    `upgrade-insecure-requests`,
  ].join('; ');
}

export default auth((req) => {
  const { pathname } = req.nextUrl;

  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const csp = construirCsp(nonce);

  const requestHeaders = new Headers(req.headers);
  // Next.js lê o nonce automaticamente a partir do cabeçalho
  // Content-Security-Policy da própria requisição (não de um header custom)
  // para aplicá-lo nos scripts de hidratação que ele mesmo injeta.
  requestHeaders.set('Content-Security-Policy', csp);

  const responder = (response: NextResponse) => {
    response.headers.set('Content-Security-Policy', csp);
    return response;
  };

  const rotaPublica = ROTAS_PUBLICAS.some(
    (rota) => pathname === rota || pathname.startsWith(`${rota}/`)
  );

  if (rotaPublica) {
    return responder(NextResponse.next({ request: { headers: requestHeaders } }));
  }

  const usuario = req.auth?.user;

  if (!usuario) {
    const loginUrl = new URL('/login', req.nextUrl.origin);
    loginUrl.searchParams.set('callbackUrl', pathname);
    return responder(NextResponse.redirect(loginUrl));
  }

  if (pathname.startsWith('/admin') && !usuario.superAdmin) {
    return responder(NextResponse.redirect(new URL('/dashboard', req.nextUrl.origin)));
  }

  return responder(NextResponse.next({ request: { headers: requestHeaders } }));
});

export const config = {
  matcher: ['/((?!api/auth|_next/static|_next/image|favicon.ico|icons|manifest.json|sw.js).*)'],
};
