import { NextResponse, type NextRequest } from 'next/server';

// Checagem otimista: sem o cookie de sessão, nem renderiza as páginas internas.
// A verificação de verdade (sessão válida + e-mail autorizado) acontece no servidor, em lib/auth.ts.
export function proxy(request: NextRequest) {
  if (!request.cookies.has('canaa_sessao')) {
    return NextResponse.redirect(new URL('/login', request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/gestao-musicas/:path*', '/cadastro-apresentacoes/:path*', '/membros/:path*', '/conta/:path*'],
};
