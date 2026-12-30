import { NextResponse, type NextRequest } from 'next/server';
import { rotaPublica } from '@/modulos';

// Checagem otimista: sem o cookie de sessão, nem renderiza as páginas internas.
// A verificação de verdade (sessão válida + acesso à funcionalidade) acontece no servidor, em core/auth.ts.
export function proxy(request: NextRequest) {
  if (rotaPublica(request.nextUrl.pathname)) return NextResponse.next();
  if (!request.cookies.has('canaa_sessao')) {
    // Guarda a página pedida para voltar a ela depois do login (ex.: o link de um card).
    const login = new URL('/login', request.url);
    const { pathname, search } = request.nextUrl;
    if (pathname !== '/') login.searchParams.set('volta', pathname + search);
    return NextResponse.redirect(login);
  }
  return NextResponse.next();
}

export const config = {
  // Início, menu, administração e tudo dentro das funcionalidades (as rotas públicas passam direto).
  matcher: ['/', '/menu', '/atualizacoes', '/admin/:path*', '/repertorio/:path*', '/componentes/:path*', '/aniversarios/:path*', '/frequencia/:path*', '/patrimonio/:path*', '/tarefas/:path*'],
};
