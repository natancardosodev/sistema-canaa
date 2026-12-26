import 'server-only';
import { and, asc, desc, eq, sql, type SQL } from 'drizzle-orm';
import { componentes as c, db, itens as i, movimentacoes as m, pastaComponentes as pc } from '@/db';
import type { Categoria, CondicaoItem, SituacaoItem } from './schema';
import { CATEGORIAS, formatarCodigo } from './constantes';

const SEM_ACENTO = (col: SQL) => sql`translate(lower(${col}), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc')`;
const termo = (q: string) => `%${q.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()}%`;

const NOME_RESP = sql<string | null>`coalesce(${c.nomeCurto}, ${c.nome})`;
/** Componentes que usam a pasta, por nome curto. */
const USUARIOS_PASTA = sql<string[]>`coalesce((
  select array_agg(coalesce(pcc.nome_curto, pcc.nome) order by coalesce(pcc.nome_curto, pcc.nome))
  from ${pc} join componentes.componentes pcc on pcc.id = ${pc.componenteId} where ${pc.itemId} = ${i.id}
), '{}')`;

export type FiltroItens = { q?: string; categoria?: Categoria; situacao?: SituacaoItem; condicao?: 'BOM' | 'CONSERTO'; baixados?: boolean };

function where(f: FiltroItens) {
  const w: SQL[] = [];
  if (f.categoria) w.push(eq(i.categoria, f.categoria));
  if (f.situacao) w.push(eq(i.situacao, f.situacao));
  else if (!f.baixados) w.push(sql`${i.situacao} <> 'BAIXADO'`);
  if (f.condicao === 'BOM') w.push(eq(i.condicao, 'BOM'));
  if (f.condicao === 'CONSERTO') w.push(sql`${i.condicao} <> 'BOM'`);
  const q = f.q?.trim();
  if (q) {
    const t = termo(q);
    // "0014" encontra I0014: a busca pelo código aceita sem a letra.
    const digitos = q.replace(/^[a-z]/i, '');
    w.push(
      sql`(${SEM_ACENTO(sql`concat_ws(' ', ${i.titulo}, ${i.marca}, ${i.modelo}, ${i.referencia}, ${i.sigla}, ${c.nome}, ${c.nomeCurto})`)} like ${t}
        or upper(${i.codigo}) = upper(${q})
        or (${/^\d+$/.test(digitos)} and ltrim(substring(${i.codigo} from 2), '0') = ${digitos.replace(/^0+/, '')}))`,
    );
  }
  return w.length ? and(...w) : undefined;
}

export async function listarItens(f: FiltroItens) {
  return db
    .select({
      id: i.id,
      codigo: i.codigo,
      categoria: i.categoria,
      titulo: i.titulo,
      marca: i.marca,
      modelo: i.modelo,
      referencia: i.referencia,
      situacao: i.situacao,
      condicao: i.condicao,
      defeitos: i.defeitos,
      sigla: i.sigla,
      responsavelId: i.responsavelId,
      responsavel: NOME_RESP,
      responsavelAfastado: sql<boolean>`${c.situacao} = 'AFASTADO'`,
      estante: sql<string | null>`(select e.codigo from patrimonio.itens e where e.id = ${i.estanteId})`,
      usuarios: USUARIOS_PASTA,
    })
    .from(i)
    .leftJoin(c, eq(c.id, i.responsavelId))
    .where(where(f))
    .orderBy(asc(i.categoria), asc(i.codigo));
}
export type ItemLinha = Awaited<ReturnType<typeof listarItens>>[number];

export async function contarPorCategoria() {
  const linhas = await db
    .select({ categoria: i.categoria, n: sql<number>`count(*)::int` })
    .from(i)
    .where(sql`${i.situacao} <> 'BAIXADO'`)
    .groupBy(i.categoria);
  const por = Object.fromEntries(linhas.map((l) => [l.categoria, l.n])) as Partial<Record<Categoria, number>>;
  return { por, total: linhas.reduce((s, l) => s + l.n, 0) };
}

export async function buscarItem(id: number) {
  const [item] = await db.select().from(i).where(eq(i.id, id));
  if (!item) return null;
  const usuarios = await db.select({ id: pc.componenteId }).from(pc).where(eq(pc.itemId, id));
  return { ...item, usuarios: usuarios.map((u) => u.id) };
}
export type Item = NonNullable<Awaited<ReturnType<typeof buscarItem>>>;

/** Linha do tempo de um item, da mais recente para a mais antiga. */
export async function historicoDoItem(itemId: number) {
  return db
    .select({ id: m.id, acao: m.acao, data: m.data, componente: NOME_RESP, registradoNome: m.registradoNome, observacoes: m.observacoes })
    .from(m)
    .leftJoin(c, eq(c.id, m.componenteId))
    .where(eq(m.itemId, itemId))
    .orderBy(desc(m.data), desc(m.id));
}

export async function ultimasMovimentacoes(limite: number) {
  return db
    .select({ id: m.id, acao: m.acao, data: m.data, itemId: i.id, codigo: i.codigo, titulo: i.titulo, marca: i.marca, componente: NOME_RESP, registradoNome: m.registradoNome, observacoes: m.observacoes })
    .from(m)
    .innerJoin(i, eq(i.id, m.itemId))
    .leftJoin(c, eq(c.id, m.componenteId))
    .orderBy(desc(m.data), desc(m.id))
    .limit(limite);
}

/** Próximo número livre da categoria. Considera todos os itens, inclusive baixados: código não é reaproveitado. */
export async function proximoCodigo(cat: Categoria) {
  const letra = CATEGORIAS.find((x) => x.v === cat)!.letra;
  const [{ max }] = await db
    .select({ max: sql<number>`coalesce(max(substring(${i.codigo} from 2)::int), 0)::int` })
    .from(i)
    .where(sql`${i.codigo} ~ ${`^${letra}[0-9]+$`}`);
  return formatarCodigo(cat, max + 1);
}

export async function proximosCodigos() {
  const pares = await Promise.all(CATEGORIAS.map(async (x) => [x.v, await proximoCodigo(x.v)] as const));
  return Object.fromEntries(pares) as Record<Categoria, string>;
}

/** Componentes para escolher como responsável ou usuário de pasta. Afastados vêm marcados. */
export async function opcoesComponentes() {
  return db
    .select({ id: c.id, nome: NOME_RESP, completo: c.nome, afastado: sql<boolean>`${c.situacao} = 'AFASTADO'` })
    .from(c)
    .orderBy(sql`${c.situacao} = 'AFASTADO'`, NOME_RESP);
}

export async function opcoesEstantes() {
  return db.select({ id: i.id, codigo: i.codigo, sigla: i.sigla }).from(i).where(eq(i.categoria, 'ESTANTE')).orderBy(i.codigo);
}

/** Itens para escolher numa movimentação. */
export async function opcoesItens() {
  return db
    .select({ id: i.id, codigo: i.codigo, titulo: i.titulo, marca: i.marca, modelo: i.modelo, situacao: i.situacao, condicao: i.condicao, responsavelId: i.responsavelId, responsavel: NOME_RESP })
    .from(i)
    .leftJoin(c, eq(c.id, i.responsavelId))
    .where(sql`${i.situacao} <> 'BAIXADO'`)
    .orderBy(i.codigo);
}
export type OpcaoItem = Awaited<ReturnType<typeof opcoesItens>>[number];

/** Itens que estão com um componente. */
export async function itensDoComponente(componenteId: number) {
  return db
    .select({ id: i.id, codigo: i.codigo, titulo: i.titulo, marca: i.marca, modelo: i.modelo, situacao: i.situacao, condicao: i.condicao })
    .from(i)
    .where(and(eq(i.responsavelId, componenteId), sql`${i.situacao} <> 'BAIXADO'`))
    .orderBy(i.codigo);
}

/** Tudo o que o relatório precisa, numa consulta só. Inclui quando o item foi para o conserto e por quem. */
export async function dadosRelatorio() {
  const entrega = sql<{ data: string; componente: string | null; registradoNome: string | null } | null>`(
    select json_build_object('data', mm.data, 'componente', coalesce(mc.nome_curto, mc.nome), 'registradoNome', mm.registrado_nome)
    from patrimonio.movimentacoes mm left join componentes.componentes mc on mc.id = mm.componente_id
    where mm.item_id = ${i.id} and mm.acao = 'ENTREGA_CONSERTO' order by mm.data desc, mm.id desc limit 1
  )`;
  return db
    .select({
      id: i.id,
      codigo: i.codigo,
      categoria: i.categoria,
      titulo: i.titulo,
      marca: i.marca,
      modelo: i.modelo,
      referencia: i.referencia,
      situacao: i.situacao,
      situacaoDesde: i.situacaoDesde,
      condicao: i.condicao,
      condicaoDesde: i.condicaoDesde,
      defeitos: i.defeitos,
      responsavelId: i.responsavelId,
      responsavel: NOME_RESP,
      responsavelAfastado: sql<boolean>`coalesce(${c.situacao} = 'AFASTADO', false)`,
      entrega,
    })
    .from(i)
    .leftJoin(c, eq(c.id, i.responsavelId))
    .orderBy(i.codigo);
}
export type LinhaRelatorio = Awaited<ReturnType<typeof dadosRelatorio>>[number];

export type { CondicaoItem };
