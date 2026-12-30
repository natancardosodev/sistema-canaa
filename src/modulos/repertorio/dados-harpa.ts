import 'server-only';
import { and, asc, eq, sql, type SQL } from 'drizzle-orm';
import { db, harpa } from '@/db';

function termo(q: string) {
  return `%${q.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()}%`;
}
const nomeSemAcento = sql`translate(lower(${harpa.nome}), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc')`;

export type HinoHarpa = typeof harpa.$inferSelect;

export async function listarHarpa({ q = '', estilo = '', cantor = '' }: { q?: string; estilo?: string; cantor?: string }) {
  const f: SQL[] = [];
  const busca = q.trim();
  if (busca) f.push(sql`(${nomeSemAcento} like ${termo(busca)} or ${harpa.numero}::text = ${busca.replace(/^0+/, '')})`);
  if (estilo === 'SEM') f.push(sql`${harpa.estilo} is null`);
  else if (estilo) f.push(sql`${harpa.estilo}::text = ${estilo}`);
  if (cantor === 'OUTRO') f.push(sql`coalesce(${harpa.cantoresOutros}, '') <> ''`);
  else if (cantor) f.push(sql`${cantor} = any(${harpa.cantores})`);
  return db.select().from(harpa).where(f.length ? and(...f) : undefined).orderBy(asc(harpa.numero));
}

export async function contarHarpa() {
  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(harpa);
  return total;
}

export async function buscarHino(id: number) {
  const [h] = await db.select().from(harpa).where(eq(harpa.id, id));
  return h ?? null;
}
