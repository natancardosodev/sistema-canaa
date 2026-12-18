import 'server-only';
import { cookies } from 'next/headers';
import { io } from 'next/cache';
import { getIronSession, type SessionOptions } from 'iron-session';

export type SessionData = { userId?: number };

if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
  throw new Error('SESSION_SECRET precisa ter pelo menos 32 caracteres');
}

export const sessionOptions: SessionOptions = {
  cookieName: 'canaa_sessao',
  password: process.env.SESSION_SECRET!,
  ttl: 60 * 60 * 24 * 30, // 30 dias
  cookieOptions: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
  },
};

export async function getSession() {
  const jar = await cookies();
  await io(); // iron-session confere a validade com Date.now()
  return getIronSession<SessionData>(jar, sessionOptions);
}
