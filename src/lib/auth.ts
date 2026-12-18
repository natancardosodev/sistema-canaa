import 'server-only';
import { eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { db, usuarios, type Papel } from '@/db';
import { getSession } from './session';

export type Usuario = { id: number; email: string; nome: string | null; foto: string | null; papel: Papel };

/** Usuário logado, ou null. Confere no banco a cada pedido (acesso removido deixa de valer na hora). */
export const getUsuario = cache(async (): Promise<Usuario | null> => {
  const { userId } = await getSession();
  if (!userId) return null;
  const [u] = await db
    .select({ id: usuarios.id, email: usuarios.email, nome: usuarios.nome, foto: usuarios.foto, papel: usuarios.papel })
    .from(usuarios)
    .where(eq(usuarios.id, userId));
  return u ?? null;
});

export async function exigirUsuario(): Promise<Usuario> {
  const u = await getUsuario();
  if (!u) redirect('/login');
  return u;
}

export async function exigirAdmin(): Promise<Usuario> {
  const u = await exigirUsuario();
  if (u.papel !== 'ADMIN') redirect('/cadastro-apresentacoes');
  return u;
}

/** Registra o login de um e-mail autorizado. Retorna null quando o e-mail não está na lista. */
export async function entrarComEmail(email: string, nome?: string | null, foto?: string | null) {
  const [u] = await db
    .update(usuarios)
    .set({ nome: nome ?? undefined, foto: foto ?? undefined, ultimoAcesso: new Date() })
    .where(eq(usuarios.email, email.trim().toLowerCase()))
    .returning({ id: usuarios.id });
  if (!u) return null;
  const session = await getSession();
  session.userId = u.id;
  await session.save();
  return u;
}
