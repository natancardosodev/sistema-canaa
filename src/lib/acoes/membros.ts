'use server';

import { and, eq, ne, sql } from 'drizzle-orm';
import { refresh } from 'next/cache';
import { z } from 'zod';
import { db, usuarios } from '@/db';
import { exigirAdmin } from '@/lib/auth';
import { dentroDoLimite } from '@/lib/limite';
import type { Estado } from './estado';

const esquema = z.object({
  email: z.string().trim().toLowerCase().email('Informe um e-mail válido'),
  papel: z.enum(['ADMIN', 'MEMBRO']),
});

export async function autorizarEmail(_: Estado, form: FormData): Promise<Estado> {
  await exigirAdmin();
  if (!(await dentroDoLimite('autorizar', 30, 10 * 60_000))) return { erros: { email: 'Muitas tentativas. Aguarde alguns minutos.' } };
  const r = esquema.safeParse({ email: form.get('email'), papel: form.get('papel') });
  if (!r.success) return { erros: { email: r.error.issues[0].message } };
  const inserido = await db.insert(usuarios).values(r.data).onConflictDoNothing().returning({ id: usuarios.id });
  if (!inserido.length) return { erros: { email: 'Este e-mail já está na lista' } };
  refresh();
  return { ok: true, msg: `${r.data.email} autorizado`, versao: Date.now() };
}

async function outrosAdmins(id: number) {
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(usuarios)
    .where(and(eq(usuarios.papel, 'ADMIN'), ne(usuarios.id, id)));
  return n;
}

export async function alterarPapel(form: FormData) {
  const eu = await exigirAdmin();
  const id = Number(form.get('id'));
  const papel = form.get('papel') === 'ADMIN' ? 'ADMIN' : 'MEMBRO';
  if (id === eu.id) return;
  if (papel === 'MEMBRO' && (await outrosAdmins(id)) === 0) return;
  await db.update(usuarios).set({ papel }).where(eq(usuarios.id, id));
  refresh();
}

export async function removerMembro(form: FormData) {
  const eu = await exigirAdmin();
  const id = Number(form.get('id'));
  if (id === eu.id) return;
  await db.delete(usuarios).where(eq(usuarios.id, id));
  refresh();
}
