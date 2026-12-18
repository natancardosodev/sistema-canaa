import 'server-only';
import { and, asc, desc, eq, gte, inArray, lte, sql, type SQL } from 'drizzle-orm';
import { apresentacaoMusicas as am, apresentacoes as ap, db, musicas, usuarios, type TipoCulto } from '@/db';

const SEM_ACENTO = (col: SQL | string) =>
  sql`translate(lower(${typeof col === 'string' ? sql.raw(col) : col}), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc')`;

function termo(q: string) {
  return `%${q.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()}%`;
}

// ---------- Músicas ----------

export type MusicaLinha = { id: number; numero: number; nome: string; ativo: boolean; vezes: number; ultima: string | null };

const vezes = sql<number>`count(${am.apresentacaoId})::int`;
const ultima = sql<string | null>`max(${ap.data})`;

export const POR_PAGINA = 20;

export async function listarMusicas({ q = '', situacao = 'ativas', pagina = 1 }: { q?: string; situacao?: string; pagina?: number }) {
  const filtros: SQL[] = [];
  if (situacao === 'ativas') filtros.push(eq(musicas.ativo, true));
  if (situacao === 'inativas') filtros.push(eq(musicas.ativo, false));
  if (q.trim()) filtros.push(sql`(${SEM_ACENTO(sql`${musicas.nome}`)} like ${termo(q.trim())} or ${musicas.numero}::text = ${q.trim().replace(/^0+/, '')})`);
  const where = filtros.length ? and(...filtros) : undefined;

  const [linhas, [{ total }]] = await Promise.all([
    db
      .select({ id: musicas.id, numero: musicas.numero, nome: musicas.nome, ativo: musicas.ativo, vezes, ultima })
      .from(musicas)
      .leftJoin(am, eq(am.musicaId, musicas.id))
      .leftJoin(ap, eq(ap.id, am.apresentacaoId))
      .where(where)
      .groupBy(musicas.id)
      .orderBy(asc(musicas.numero))
      .limit(POR_PAGINA)
      .offset((pagina - 1) * POR_PAGINA),
    db.select({ total: sql<number>`count(*)::int` }).from(musicas).where(where),
  ]);
  return { linhas: linhas as MusicaLinha[], total };
}

export async function contarMusicas() {
  const [r] = await db
    .select({
      ativas: sql<number>`count(*) filter (where ${musicas.ativo})::int`,
      inativas: sql<number>`count(*) filter (where not ${musicas.ativo})::int`,
    })
    .from(musicas);
  return r;
}

export async function buscarMusica(id: number) {
  const [m] = await db.select().from(musicas).where(eq(musicas.id, id));
  return m ?? null;
}

/** Catálogo enxuto para o seletor do cadastro e para o aviso de duplicadas. */
export async function catalogo() {
  return (await db
    .select({ id: musicas.id, numero: musicas.numero, nome: musicas.nome, ativo: musicas.ativo, vezes, ultima })
    .from(musicas)
    .leftJoin(am, eq(am.musicaId, musicas.id))
    .leftJoin(ap, eq(ap.id, am.apresentacaoId))
    .groupBy(musicas.id)
    .orderBy(asc(musicas.nome))) as MusicaLinha[];
}

export async function proximoNumero() {
  const [r] = await db.select({ n: sql<number>`coalesce(max(${musicas.numero}), 0)::int + 1` }).from(musicas);
  return r.n;
}

// ---------- Apresentações ----------

export type Apresentacao = {
  id: number;
  data: string;
  tipoCulto: TipoCulto;
  tipoCultoOutro: string | null;
  linkLive: string | null;
  observacoes: string | null;
  musicas: { id: number; nome: string }[];
};

async function comMusicas(base: Omit<Apresentacao, 'musicas'>[]): Promise<Apresentacao[]> {
  if (!base.length) return [];
  const itens = await db
    .select({ apresentacaoId: am.apresentacaoId, id: musicas.id, nome: musicas.nome })
    .from(am)
    .innerJoin(musicas, eq(musicas.id, am.musicaId))
    .where(inArray(am.apresentacaoId, base.map((b) => b.id)))
    .orderBy(asc(am.ordem));
  return base.map((b) => ({ ...b, musicas: itens.filter((i) => i.apresentacaoId === b.id).map(({ id, nome }) => ({ id, nome })) }));
}

const colsAp = {
  id: ap.id,
  data: ap.data,
  tipoCulto: ap.tipoCulto,
  tipoCultoOutro: ap.tipoCultoOutro,
  linkLive: ap.linkLive,
  observacoes: ap.observacoes,
};

export async function ultimasApresentacoes(limite = 5) {
  const base = await db.select(colsAp).from(ap).orderBy(desc(ap.data), desc(ap.id)).limit(limite);
  return comMusicas(base);
}

export async function buscarApresentacao(id: number) {
  const base = await db.select(colsAp).from(ap).where(eq(ap.id, id));
  return (await comMusicas(base))[0] ?? null;
}

// ---------- Relatório ----------

export type Periodo = { de?: string; ate?: string };

function filtroPeriodo({ de, ate }: Periodo) {
  const f: SQL[] = [];
  if (de) f.push(gte(ap.data, de));
  if (ate) f.push(lte(ap.data, ate));
  return f;
}

export async function indicadores(p: Periodo) {
  const where = and(...filtroPeriodo(p));
  const [[cultos], [exec], [cat]] = await Promise.all([
    db.select({ n: sql<number>`count(*)::int` }).from(ap).where(where),
    db
      .select({ execucoes: sql<number>`count(*)::int`, distintas: sql<number>`count(distinct ${am.musicaId})::int` })
      .from(am)
      .innerJoin(ap, eq(ap.id, am.apresentacaoId))
      .where(where),
    db.select({ n: sql<number>`count(*)::int` }).from(musicas).where(eq(musicas.ativo, true)),
  ]);
  return { cultos: cultos.n, execucoes: exec.execucoes, distintas: exec.distintas, catalogo: cat.n };
}

export async function maisTocadas(p: Periodo, limite = 10) {
  return db
    .select({ id: musicas.id, nome: musicas.nome, vezes, ultima })
    .from(am)
    .innerJoin(ap, eq(ap.id, am.apresentacaoId))
    .innerJoin(musicas, eq(musicas.id, am.musicaId))
    .where(and(...filtroPeriodo(p)))
    .groupBy(musicas.id)
    .orderBy(desc(vezes), desc(ultima), asc(musicas.nome))
    .limit(limite);
}

export async function haMaisTempoSemTocar(limite = 5) {
  return db
    .select({ id: musicas.id, nome: musicas.nome, ultima })
    .from(musicas)
    .leftJoin(am, eq(am.musicaId, musicas.id))
    .leftJoin(ap, eq(ap.id, am.apresentacaoId))
    .where(eq(musicas.ativo, true))
    .groupBy(musicas.id)
    .orderBy(sql`max(${ap.data}) asc nulls first`, asc(musicas.nome))
    .limit(limite);
}

export type FiltroHistorico = Periodo & { musica?: string; tipo?: string };

function musicasQueCasam(q: string) {
  return db
    .select({ id: musicas.id })
    .from(musicas)
    .where(sql`${SEM_ACENTO(sql`${musicas.nome}`)} like ${termo(q)}`);
}

export async function pesquisarHistorico(f: FiltroHistorico, limite = 200) {
  const filtros = filtroPeriodo(f);
  if (f.tipo) filtros.push(eq(ap.tipoCulto, f.tipo as TipoCulto));
  let idsMusica: number[] = [];
  if (f.musica?.trim()) {
    idsMusica = (await musicasQueCasam(f.musica.trim())).map((m) => m.id);
    if (!idsMusica.length) return { linhas: [], total: 0, idsMusica, resumo: null };
    filtros.push(
      inArray(ap.id, db.select({ id: am.apresentacaoId }).from(am).where(inArray(am.musicaId, idsMusica))),
    );
  }
  const where = and(...filtros);
  const [base, [{ total }]] = await Promise.all([
    db.select(colsAp).from(ap).where(where).orderBy(desc(ap.data), desc(ap.id)).limit(limite),
    db.select({ total: sql<number>`count(*)::int` }).from(ap).where(where),
  ]);
  const linhas = await comMusicas(base);

  let resumo: { nome: string; vezes: number; ultima: string | null; tipoComum: string | null; tipoComumOutro: string | null } | null = null;
  if (idsMusica.length === 1) {
    const filtrosR = [...filtroPeriodo(f), eq(am.musicaId, idsMusica[0])];
    if (f.tipo) filtrosR.push(eq(ap.tipoCulto, f.tipo as TipoCulto));
    const [[m], [r], [comum]] = await Promise.all([
      db.select({ nome: musicas.nome }).from(musicas).where(eq(musicas.id, idsMusica[0])),
      db.select({ vezes: sql<number>`count(*)::int`, ultima }).from(am).innerJoin(ap, eq(ap.id, am.apresentacaoId)).where(and(...filtrosR)),
      db
        .select({ tipo: ap.tipoCulto, n: sql<number>`count(*)::int` })
        .from(am)
        .innerJoin(ap, eq(ap.id, am.apresentacaoId))
        .where(and(...filtrosR))
        .groupBy(ap.tipoCulto)
        .orderBy(desc(sql`count(*)`))
        .limit(1),
    ]);
    resumo = { nome: m.nome, vezes: r.vezes, ultima: r.ultima, tipoComum: comum?.tipo ?? null, tipoComumOutro: null };
  }
  return { linhas, total, idsMusica, resumo };
}

// ---------- Membros ----------

export async function listarMembros() {
  return db
    .select({ id: usuarios.id, email: usuarios.email, nome: usuarios.nome, foto: usuarios.foto, papel: usuarios.papel, ultimoAcesso: usuarios.ultimoAcesso })
    .from(usuarios)
    .orderBy(sql`${usuarios.papel} = 'ADMIN' desc`, sql`${usuarios.ultimoAcesso} is null`, asc(usuarios.email));
}
