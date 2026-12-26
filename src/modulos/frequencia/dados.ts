import 'server-only';
import { and, asc, desc, eq, gte, lte, ne, or, sql, type SQL } from 'drizzle-orm';
import { componenteInstrumentos as ci, componentes as c, db, encontros as e, presencas as p } from '@/db';
import type { Registro } from './calculos';
import type { TipoEncontro } from './constantes';

const instrumentoPrincipal = sql<string | null>`(select ${ci.instrumento} from ${ci} where ${ci.componenteId} = ${c.id} order by ${ci.principal} desc limit 1)`;
const nomeCurto = sql<string>`coalesce(${c.nomeCurto}, ${c.nome})`;

export async function buscarEncontro(data: string, tipo: TipoEncontro) {
  const [enc] = await db.select().from(e).where(and(eq(e.data, data), eq(e.tipo, tipo)));
  if (!enc) return null;
  const lista = await db.select({ componenteId: p.componenteId, situacao: p.situacao, observacao: p.observacao }).from(p).where(eq(p.encontroId, enc.id));
  return { ...enc, presencas: lista };
}

/** Quem entra na chamada: os ativos, mais quem já tem registro neste encontro (mesmo se afastou depois). */
export async function listaDaChamada(encontroId: number | null) {
  const cond = encontroId
    ? or(ne(c.situacao, 'AFASTADO'), sql`exists (select 1 from ${p} where ${p.componenteId} = ${c.id} and ${p.encontroId} = ${encontroId})`)
    : ne(c.situacao, 'AFASTADO');
  return db
    .select({ id: c.id, nome: nomeCurto, nomeCompleto: c.nome, instrumento: instrumentoPrincipal, situacao: c.situacao })
    .from(c)
    .where(cond)
    .orderBy(asc(nomeCurto));
}

/** Últimos encontros com a contagem da chamada. */
export async function ultimosEncontros(limite = 6) {
  return db
    .select({
      id: e.id,
      data: e.data,
      tipo: e.tipo,
      descricao: e.descricao,
      presentes: sql<number>`count(*) filter (where ${p.situacao} = 'PRESENTE')::int`,
      total: sql<number>`count(${p.componenteId})::int`,
    })
    .from(e)
    .leftJoin(p, eq(p.encontroId, e.id))
    .groupBy(e.id)
    .orderBy(desc(e.data), desc(e.id))
    .limit(limite);
}

export type FiltroRegistros = { de?: string; ate?: string; tipo?: TipoEncontro; componenteId?: number };

export async function registros(f: FiltroRegistros): Promise<Registro[]> {
  const w: SQL[] = [];
  if (f.de) w.push(gte(e.data, f.de));
  if (f.ate) w.push(lte(e.data, f.ate));
  if (f.tipo) w.push(eq(e.tipo, f.tipo));
  if (f.componenteId) w.push(eq(p.componenteId, f.componenteId));
  return db
    .select({ encontroId: e.id, data: e.data, tipo: e.tipo, componenteId: p.componenteId, nome: nomeCurto, situacao: p.situacao, observacao: p.observacao })
    .from(p)
    .innerJoin(e, eq(e.id, p.encontroId))
    .innerJoin(c, eq(c.id, p.componenteId))
    .where(and(...w))
    .orderBy(desc(e.data), asc(nomeCurto));
}

export async function encontrosDoPeriodo(de: string, ate: string, tipo?: TipoEncontro) {
  return db
    .select({ id: e.id, data: e.data, tipo: e.tipo, descricao: e.descricao })
    .from(e)
    .where(and(gte(e.data, de), lte(e.data, ate), tipo ? eq(e.tipo, tipo) : undefined))
    .orderBy(asc(e.data), asc(e.id));
}

export async function contarAtivos() {
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(c).where(ne(c.situacao, 'AFASTADO'));
  return r.n;
}

/** Componentes para escolher no relatório por pessoa: ativos e quem já teve chamada. */
export async function componentesComFrequencia() {
  return db
    .select({ id: c.id, nome: nomeCurto, instrumento: instrumentoPrincipal, situacao: c.situacao, entrada: c.entrada })
    .from(c)
    .where(or(ne(c.situacao, 'AFASTADO'), sql`exists (select 1 from ${p} where ${p.componenteId} = ${c.id})`))
    .orderBy(asc(nomeCurto));
}

/** Ativos cujos 3 últimos registros são faltas sem justificativa. */
export async function tresFaltasSeguidas() {
  const ultimos = await db
    .select({ id: c.id, nome: nomeCurto, data: e.data, situacao: p.situacao })
    .from(p)
    .innerJoin(e, eq(e.id, p.encontroId))
    .innerJoin(c, eq(c.id, p.componenteId))
    .where(ne(c.situacao, 'AFASTADO'))
    .orderBy(desc(e.data), desc(e.id));
  const porPessoa = new Map<number, { nome: string; s: string[]; desde: string }>();
  for (const r of ultimos) {
    const x = porPessoa.get(r.id) ?? { nome: r.nome, s: [], desde: r.data };
    if (x.s.length < 3) {
      x.s.push(r.situacao);
      x.desde = r.data;
    }
    porPessoa.set(r.id, x);
  }
  return [...porPessoa]
    .filter(([, x]) => x.s.length === 3 && x.s.every((s) => s === 'FALTOU'))
    .map(([id, x]) => ({ id, nome: x.nome, desde: x.desde }));
}

