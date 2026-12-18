import { redirect } from 'next/navigation';
import { entrarComEmail } from '@/lib/auth';

// Login sem Google, só para desenvolvimento local (DEV_LOGIN=true e fora de produção).
export async function GET(request: Request) {
  if (process.env.NODE_ENV === 'production' || process.env.DEV_LOGIN !== 'true') {
    return new Response('Não encontrado', { status: 404 });
  }
  const email = new URL(request.url).searchParams.get('email') ?? process.env.ADMIN_EMAILS?.split(',')[0] ?? '';
  const u = await entrarComEmail(email, 'Dev local', null);
  redirect(u ? '/cadastro-apresentacoes' : '/acesso-negado');
}
