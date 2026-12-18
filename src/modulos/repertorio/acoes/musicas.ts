'use server';

import { eq, sql } from 'drizzle-orm';
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { apresentacaoMusicas, db, musicas } from '@/db';
import { exigirModulo } from '@/core/auth';
import { dentroDoLimite } from '@/core/limite';
import type { Estado } from '@/lib/estado';

const esquema = z.object({
  id: z.coerce.number().int().positive().optional(),
  numero: z.coerce.number({ message: 'Informe o número' }).int('Use um número inteiro').positive('Use um número maior que zero'),
  nome: z.string().trim().min(1, 'Informe o nome da música').max(150, 'Nome muito longo'),
});

function ehDuplicado(e: unknown) {
  return typeof e === 'object' && e !== null && ('code' in e ? e.code : (e as { cause?: { code?: string } }).cause?.code) === '23505';
}

export async function salvarMusica(_: Estado, form: FormData): Promise<Estado> {
  await exigirModulo('repertorio');
  if (!(await dentroDoLimite('escrita', 120, 10 * 60_000))) return { erro: 'Muitas alterações seguidas. Aguarde um pouco.', erros: { nome: 'Muitas alterações seguidas. Aguarde um pouco.' } };
  const r = esquema.safeParse({ id: form.get('id') || undefined, numero: form.get('numero'), nome: form.get('nome') });
  if (!r.success) {
    const erros: Record<string, string> = {};
    for (const i of r.error.issues) erros[String(i.path[0])] ??= i.message;
    return { erros };
  }
  const { id, numero, nome } = r.data;
  try {
    if (id) await db.update(musicas).set({ numero, nome }).where(eq(musicas.id, id));
    else await db.insert(musicas).values({ numero, nome });
  } catch (e) {
    if (ehDuplicado(e) || ehDuplicado((e as { cause?: unknown }).cause)) return { erros: { numero: `O número ${numero} já está em uso` } };
    throw e;
  }
  if (id) redirect('/repertorio/gestao-musicas');
  refresh();
  return { ok: true, msg: `"${nome}" cadastrada`, versao: Date.now() };
}

/** Cadastro rápido a partir do formulário de apresentações. */
export async function criarMusicaRapida(nome: string): Promise<{ id: number; numero: number; nome: string } | { erro: string }> {
  await exigirModulo('repertorio');
  const n = nome.trim();
  if (!n) return { erro: 'Informe o nome da música' };
  if (n.length > 150) return { erro: 'Nome muito longo' };
  for (let tentativa = 0; tentativa < 3; tentativa++) {
    try {
      const [m] = await db
        .insert(musicas)
        .values({ nome: n, numero: sql`(select coalesce(max(numero), 0) + 1 from musicas)` })
        .returning({ id: musicas.id, numero: musicas.numero, nome: musicas.nome });
      return m;
    } catch (e) {
      if (!ehDuplicado(e) && !ehDuplicado((e as { cause?: unknown }).cause)) throw e;
    }
  }
  return { erro: 'Não foi possível cadastrar agora. Tente de novo.' };
}

export async function alternarAtivo(form: FormData) {
  await exigirModulo('repertorio');
  const id = Number(form.get('id'));
  await db.update(musicas).set({ ativo: sql`not ${musicas.ativo}` }).where(eq(musicas.id, id));
  refresh();
}

export async function excluirMusica(form: FormData) {
  await exigirModulo('repertorio');
  const id = Number(form.get('id'));
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(apresentacaoMusicas)
    .where(eq(apresentacaoMusicas.musicaId, id));
  if (n === 0) await db.delete(musicas).where(eq(musicas.id, id));
  else await db.update(musicas).set({ ativo: false }).where(eq(musicas.id, id));
  refresh();
}
