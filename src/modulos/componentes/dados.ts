import 'server-only';
import { and, asc, eq, ne, sql, type SQL } from 'drizzle-orm';
import { componenteInstrumentos as ci, componentes as c, db } from '@/db';
import { hojeISO } from '@/lib/datas';
import type { Situacao } from './constantes';

const SEM_ACENTO = (col: SQL) => sql`translate(lower(${col}), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc')`;
const termo = (q: string) => `%${q.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()}%`;

/** Idade em anos completos, calculada no banco. */
const IDADE = sql`date_part('year', age(${hojeISO()}::date, ${c.nascimento}))`;

export type Filtros = {
  q?: string;
  /** ativos (padrão), afastados, todos ou uma situação (INTEGRANTE, ALUNO, MAESTRO). */
  grupo?: string;
  instrumento?: string;
  /** menor, 18-29, 30-49, 50+, sem-data */
  faixa?: string;
  anoEntrada?: number;
  igreja?: boolean;
};

export const FAIXAS = [
  { valor: 'menor', rotulo: 'Menores de 18' },
  { valor: '18-29', rotulo: '18 a 29 anos' },
  { valor: '30-49', rotulo: '30 a 49 anos' },
  { valor: '50+', rotulo: '50 anos ou mais' },
  { valor: 'sem-data', rotulo: 'Sem data de nascimento' },
];

function where(f: Filtros) {
  const w: SQL[] = [];
  const g = f.grupo ?? 'ativos';
  if (g === 'ativos') w.push(ne(c.situacao, 'AFASTADO'));
  else if (g === 'afastados') w.push(eq(c.situacao, 'AFASTADO'));
  else if (['INTEGRANTE', 'ALUNO', 'MAESTRO'].includes(g)) w.push(eq(c.situacao, g as Situacao));
  if (f.q?.trim()) {
    const t = termo(f.q.trim());
    w.push(sql`(${SEM_ACENTO(sql`${c.nome}`)} like ${t} or ${SEM_ACENTO(sql`coalesce(${c.nomeCurto}, '')`)} like ${t})`);
  }
  if (f.instrumento) w.push(sql`exists (select 1 from ${ci} where ${ci.componenteId} = ${c.id} and ${ci.instrumento} = ${f.instrumento})`);
  if (f.faixa === 'menor') w.push(sql`${IDADE} < 18`);
  if (f.faixa === '18-29') w.push(sql`${IDADE} between 18 and 29`);
  if (f.faixa === '30-49') w.push(sql`${IDADE} between 30 and 49`);
  if (f.faixa === '50+') w.push(sql`${IDADE} >= 50`);
  if (f.faixa === 'sem-data') w.push(sql`${c.nascimento} is null`);
  if (f.anoEntrada) w.push(sql`extract(year from ${c.entrada}) = ${f.anoEntrada}`);
  if (f.igreja) w.push(eq(c.instrumentoDaIgreja, true));
  return w.length ? and(...w) : undefined;
}

const INSTRUMENTOS_JSON = sql<{ instrumento: string; principal: boolean; desde: string | null }[]>`coalesce((
  select json_agg(json_build_object('instrumento', ${ci.instrumento}, 'principal', ${ci.principal}, 'desde', ${ci.desde}) order by ${ci.principal} desc, ${ci.instrumento})
  from ${ci} where ${ci.componenteId} = ${c.id}
), '[]')`;

export type ComponenteLinha = {
  id: number;
  nome: string;
  nomeCurto: string | null;
  situacao: Situacao;
  entrada: string | null;
  entradaSoAno: boolean;
  instrumentoDaIgreja: boolean;
  instrumentos: { instrumento: string; principal: boolean; desde: string | null }[];
  /** Só para quem vê dados pessoais; null para leitores. */
  idade: number | null;
  nascimento: string | null;
  telefone: string | null;
  email: string | null;
  /** Falta nascimento ou telefone (de alguém). */
  incompleto: boolean;
};

/** Componentes com filtros. Sem `pessoais`, nascimento, idade e contatos vêm vazios. */
export async function listarComponentes(f: Filtros, pessoais: boolean): Promise<ComponenteLinha[]> {
  const linhas = await db
    .select({
      id: c.id,
      nome: c.nome,
      nomeCurto: c.nomeCurto,
      situacao: c.situacao,
      entrada: c.entrada,
      entradaSoAno: c.entradaSoAno,
      instrumentoDaIgreja: c.instrumentoDaIgreja,
      instrumentos: INSTRUMENTOS_JSON,
      nascimento: c.nascimento,
      idade: sql<number | null>`${IDADE}::int`,
      telefone: sql<string | null>`coalesce(${c.telefone1}, ${c.telefone2}, ${c.responsavelTelefone})`,
      email: c.email,
    })
    .from(c)
    .where(where(f))
    .orderBy(asc(sql`coalesce(${c.nomeCurto}, ${c.nome})`));
  return linhas.map((l) => ({
    ...l,
    incompleto: !l.nascimento || !l.telefone,
    nascimento: pessoais ? l.nascimento : null,
    idade: pessoais ? l.idade : null,
    telefone: pessoais ? l.telefone : null,
    email: pessoais ? l.email : null,
  }));
}

export async function contarPorGrupo() {
  const [r] = await db
    .select({
      ativos: sql<number>`count(*) filter (where ${c.situacao} <> 'AFASTADO')::int`,
      afastados: sql<number>`count(*) filter (where ${c.situacao} = 'AFASTADO')::int`,
      todos: sql<number>`count(*)::int`,
    })
    .from(c);
  return r;
}

export async function buscarComponente(id: number) {
  const [comp] = await db.select().from(c).where(eq(c.id, id));
  if (!comp) return null;
  const instrumentos = await db
    .select({ instrumento: ci.instrumento, principal: ci.principal, desde: ci.desde })
    .from(ci)
    .where(eq(ci.componenteId, id))
    .orderBy(sql`${ci.principal} desc`, asc(ci.instrumento));
  return { ...comp, instrumentos };
}

export type Componente = NonNullable<Awaited<ReturnType<typeof buscarComponente>>>;

/** Anos de entrada que existem no cadastro, para o filtro do relatório. */
export async function anosDeEntrada() {
  const r = await db
    .selectDistinct({ ano: sql<number>`extract(year from ${c.entrada})::int` })
    .from(c)
    .where(sql`${c.entrada} is not null`)
    .orderBy(sql`1 desc`);
  return r.map((x) => x.ano);
}

/** Números do relatório (sempre sobre os componentes ativos). */
export async function indicadoresComponentes() {
  const ano = Number(hojeISO().slice(0, 4));
  const ativo = ne(c.situacao, 'AFASTADO');
  const [[n], porInstrumento, faixas] = await Promise.all([
    db
      .select({
        ativos: sql<number>`count(*) filter (where ${ativo})::int`,
        integrantes: sql<number>`count(*) filter (where ${c.situacao} = 'INTEGRANTE')::int`,
        alunos: sql<number>`count(*) filter (where ${c.situacao} = 'ALUNO')::int`,
        maestros: sql<number>`count(*) filter (where ${c.situacao} = 'MAESTRO')::int`,
        afastados: sql<number>`count(*) filter (where ${c.situacao} = 'AFASTADO')::int`,
        entraramNoAno: sql<number>`count(*) filter (where ${ativo} and extract(year from ${c.entrada}) = ${ano})::int`,
        entraramAnoPassado: sql<number>`count(*) filter (where extract(year from ${c.entrada}) = ${ano - 1})::int`,
        menores: sql<number>`count(*) filter (where ${ativo} and ${IDADE} < 18)::int`,
        tempoMedio: sql<number | null>`round(avg(extract(epoch from age(${hojeISO()}::date, ${c.entrada})) / 31557600) filter (where ${ativo} and ${c.entrada} is not null)::numeric, 1)::float`,
        semEntrada: sql<number>`count(*) filter (where ${ativo} and ${c.entrada} is null)::int`,
        incompletos: sql<number>`count(*) filter (where ${ativo} and (${c.nascimento} is null or coalesce(${c.telefone1}, ${c.telefone2}, ${c.responsavelTelefone}) is null))::int`,
        igreja: sql<number>`count(*) filter (where ${ativo} and ${c.instrumentoDaIgreja})::int`,
      })
      .from(c),
    db
      .select({
        instrumento: ci.instrumento,
        principal: sql<number>`count(*) filter (where ${ci.principal})::int`,
        total: sql<number>`count(*)::int`,
      })
      .from(ci)
      .innerJoin(c, eq(c.id, ci.componenteId))
      .where(ativo)
      .groupBy(ci.instrumento),
    db
      .select({
        faixa: sql<string>`case when ${c.nascimento} is null then 'sem-data' when ${IDADE} < 18 then 'menor' when ${IDADE} < 30 then '18-29' when ${IDADE} < 50 then '30-49' else '50+' end`,
        total: sql<number>`count(*)::int`,
      })
      .from(c)
      .where(ativo)
      .groupBy(sql`1`),
  ]);
  return { ...n, ano, porInstrumento, faixas };
}

export type Aniversario = { id: number; nome: string; dia: string; idade: number | null; emDias: number; instrumento: string | null };

/** Aniversários dos ativos nos próximos `dias` dias (hoje incluído), do mais próximo ao mais distante. */
export async function proximosAniversarios(dias = 30, pessoais = false): Promise<Aniversario[]> {
  const hoje = hojeISO();
  const proximo = sql`(make_date(extract(year from ${hoje}::date)::int, extract(month from ${c.nascimento})::int, 1) + (extract(day from ${c.nascimento})::int - 1))`;
  // Se já passou neste ano, conta o do ano que vem. (29/02 cai em 01/03 nos anos comuns.)
  const quando = sql`case when ${proximo} < ${hoje}::date then ${proximo} + interval '1 year' else ${proximo} end`;
  const linhas = await db
    .select({
      id: c.id,
      nome: sql<string>`coalesce(${c.nomeCurto}, ${c.nome})`,
      dia: sql<string>`to_char(${c.nascimento}, 'DD/MM')`,
      idade: sql<number>`(extract(year from ${quando}) - extract(year from ${c.nascimento}))::int`,
      emDias: sql<number>`(${quando}::date - ${hoje}::date)::int`,
      instrumento: sql<string | null>`(select ${ci.instrumento} from ${ci} where ${ci.componenteId} = ${c.id} order by ${ci.principal} desc limit 1)`,
    })
    .from(c)
    .where(and(ne(c.situacao, 'AFASTADO'), sql`${c.nascimento} is not null`, sql`(${quando}::date - ${hoje}::date) < ${dias}`))
    .orderBy(sql`5`);
  return linhas.map((l) => ({ ...l, idade: pessoais ? l.idade : null }));
}

/** Ativos por naipe do instrumento principal. */
export async function ativosPorNaipe() {
  return db
    .select({ instrumento: ci.instrumento, total: sql<number>`count(*)::int` })
    .from(ci)
    .innerJoin(c, eq(c.id, ci.componenteId))
    .where(and(ne(c.situacao, 'AFASTADO'), eq(ci.principal, true)))
    .groupBy(ci.instrumento);
}
