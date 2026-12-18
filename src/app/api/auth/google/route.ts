import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { generateCodeVerifier, generateState } from 'arctic';
import { googleClient, OAUTH_COOKIE } from '@/core/google';
import { dentroDoLimite, muitasTentativas } from '@/core/limite';

export async function GET() {
  if (!(await dentroDoLimite('login', 20, 10 * 60_000))) return muitasTentativas();
  let google;
  try {
    google = googleClient();
  } catch {
    redirect('/login?erro=config');
  }
  const state = generateState();
  const verifier = generateCodeVerifier();
  const url = google.createAuthorizationURL(state, verifier, ['openid', 'email', 'profile']);
  url.searchParams.set('prompt', 'select_account');

  const jar = await cookies();
  jar.set('g_state', state, OAUTH_COOKIE);
  jar.set('g_verifier', verifier, OAUTH_COOKIE);
  return Response.redirect(url);
}
