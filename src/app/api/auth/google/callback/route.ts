import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { decodeIdToken } from 'arctic';
import { googleClient } from '@/core/google';
import { voltaSegura } from '@/core/volta';
import { entrarComEmail } from '@/core/auth';
import { dentroDoLimite, muitasTentativas } from '@/core/limite';

type Claims = { email?: string; email_verified?: boolean; name?: string; picture?: string };

export async function GET(request: Request) {
  if (!(await dentroDoLimite('callback', 20, 10 * 60_000))) return muitasTentativas();
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const jar = await cookies();
  const savedState = jar.get('g_state')?.value;
  const verifier = jar.get('g_verifier')?.value;
  jar.delete('g_state');
  jar.delete('g_verifier');
  const volta = voltaSegura(jar.get('g_volta')?.value);
  jar.delete('g_volta');

  if (!code || !state || !verifier || state !== savedState) redirect('/login?erro=sessao');

  let claims: Claims;
  try {
    const tokens = await googleClient().validateAuthorizationCode(code, verifier);
    claims = decodeIdToken(tokens.idToken()) as Claims;
  } catch {
    redirect('/login?erro=google');
  }

  if (!claims.email || !claims.email_verified) redirect('/login?erro=email');

  const u = await entrarComEmail(claims.email, claims.name, claims.picture);
  if (!u) {
    jar.set('negado', claims.email, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 300 });
    redirect('/acesso-negado');
  }
  redirect(volta ?? '/');
}
