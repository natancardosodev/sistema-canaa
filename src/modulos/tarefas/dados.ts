import 'server-only';
import { and, asc, eq, gte, inArray, isNull, lt, ne, or, sql } from 'drizzle-orm';
import { acessos, atualizacoes, cards, checklist, componentes, db, responsaveis, usuarios } from '@/db';
import type { Coluna, Prioridade, Quadro } from './schema';
import { DIAS_CONCLUIDO, DIAS_PARADA, QUADROS, type QuadroInfo } from './quadros';

export type Responsavel = { chave: string; nome: string; usuarioId: number | null; componente: boolean };

export type CardResumo = {
  id: number;
  quadro: Quadro;
  coluna: Coluna;
  ordem: number;
  titulo: string;
  prioridade: Prioridade;
  responsaveis: Responsavel[];
  checkFeitos: number;
  checkTotal: number;
  mensagens: number;
  ultimaMensagemEm: string;
  concluidoEm: string | null;
  /** Em aberto (A fazer ou Fazendo) e sem atualização escrita há mais de DIAS_PARADA dias. */
  parada: boolean;
  diasParada: number;
};

const nomeUsuario = (nome: string | null, email: string) => nome || email.split('@')[0];
const DIA = 24 * 60 * 60 * 1000;

async function responsaveisDe(ids: number[]) {
  const mapa = new Map<number, Responsavel[]>();
  if (!ids.length) return mapa;
  const linhas = await db
    .select({
      cardId: responsaveis.cardId,
      usuarioId: responsaveis.usuarioId,
      componenteId: responsaveis.componenteId,
      uNome: usuarios.nome,
      uEmail: usuarios.email,
      cNome: sql<string | null>`coalesce(${componentes.nomeCurto}, ${componentes.nome})`,
    })
    .from(responsaveis)
    .leftJoin(usuarios, eq(usuarios.id, responsaveis.usuarioId))
    .leftJoin(componentes, eq(componentes.id, responsaveis.componenteId))
    .where(inArray(responsaveis.cardId, ids))
    .orderBy(sql`${responsaveis.usuarioId} is null`, asc(responsaveis.id));
  for (const l of linhas) {
    const r: Responsavel = l.usuarioId
      ? { chave: `u:${l.usuarioId}`, nome: nomeUsuario(l.uNome, l.uEmail ?? ''), usuarioId: l.usuarioId, componente: false }
      : { chave: `c:${l.componenteId}`, nome: l.cNome ?? 'Componente', usuarioId: null, componente: true };
    mapa.set(l.cardId, [...(mapa.get(l.cardId) ?? []), r]);
  }
  return mapa;
}

async function resumir(linhas: (typeof cards.$inferSelect)[]): Promise<CardResumo[]> {
  const ids = linhas.map((c) => c.id);
  if (!ids.length) return [];
  const [resp, checks, msgs] = await Promise.all([
    responsaveisDe(ids),
    db
      .select({ cardId: checklist.cardId, total: sql<number>`count(*)::int`, feitos: sql<number>`count(*) filter (where ${checklist.feito})::int` })
      .from(checklist)
      .where(inArray(checklist.cardId, ids))
      .groupBy(checklist.cardId),
    db
      .select({ cardId: atualizacoes.cardId, total: sql<number>`count(*)::int` })
      .from(atualizacoes)
      .where(and(inArray(atualizacoes.cardId, ids), eq(atualizacoes.tipo, 'MENSAGEM')))
      .groupBy(atualizacoes.cardId),
  ]);
  const agora = Date.now();
  return linhas.map((c) => {
    const ch = checks.find((x) => x.cardId === c.id);
    const dias = Math.floor((agora - c.ultimaMensagemEm.getTime()) / DIA);
    const aberto = c.coluna === 'A_FAZER' || c.coluna === 'FAZENDO';
    return {
      id: c.id,
      quadro: c.quadro,
      coluna: c.coluna,
      ordem: c.ordem,
      titulo: c.titulo,
      prioridade: c.prioridade,
      responsaveis: resp.get(c.id) ?? [],
      checkFeitos: ch?.feitos ?? 0,
      checkTotal: ch?.total ?? 0,
      mensagens: msgs.find((x) => x.cardId === c.id)?.total ?? 0,
      ultimaMensagemEm: c.ultimaMensagemEm.toISOString(),
      concluidoEm: c.concluidoEm?.toISOString() ?? null,
      parada: aberto && dias > DIAS_PARADA,
      diasParada: dias,
    };
  });
}

/** Cards do quadro. Concluído traz só os últimos DIAS_CONCLUIDO dias, a menos que `todosConcluidos`. */
export async function listarCards(quadro: Quadro, todosConcluidos = false) {
  const limite = new Date(Date.now() - DIAS_CONCLUIDO * DIA);
  const linhas = await db
    .select()
    .from(cards)
    .where(
      and(
        eq(cards.quadro, quadro),
        todosConcluidos ? undefined : or(ne(cards.coluna, 'CONCLUIDO'), gte(cards.concluidoEm, limite), isNull(cards.concluidoEm)),
      ),
    )
    .orderBy(asc(cards.ordem), asc(cards.id));
  const [{ antigos }] = await db
    .select({ antigos: sql<number>`count(*)::int` })
    .from(cards)
    .where(and(eq(cards.quadro, quadro), eq(cards.coluna, 'CONCLUIDO'), lt(cards.concluidoEm, limite)));
  return { cards: await resumir(linhas), concluidosAntigos: antigos };
}

export type ItemChecklist = { id: number; texto: string; feito: boolean };
export type Atualizacao = {
  id: number;
  tipo: 'MENSAGEM' | 'EVENTO';
  texto: string;
  autorId: number | null;
  autorNome: string;
  foto: string | null;
  criadoEm: string;
  editadoEm: string | null;
};
export type CardAberto = CardResumo & {
  descricao: string | null;
  criadoEm: string;
  /** Quem criou o card (vazio se o usuário foi removido). */
  criadoPorNome: string | null;
  itens: ItemChecklist[];
  atualizacoes: Atualizacao[];
};

/** Um card com checklist e atualizações. Só de um quadro: quem chama confere o acesso. */
export async function buscarCard(id: number, quadro: Quadro): Promise<CardAberto | null> {
  const [c] = await db.select().from(cards).where(and(eq(cards.id, id), eq(cards.quadro, quadro)));
  if (!c) return null;
  const [[resumo], itens, ats, [autor]] = await Promise.all([
    resumir([c]),
    db.select({ id: checklist.id, texto: checklist.texto, feito: checklist.feito }).from(checklist).where(eq(checklist.cardId, id)).orderBy(asc(checklist.ordem), asc(checklist.id)),
    db
      .select({
        id: atualizacoes.id,
        tipo: atualizacoes.tipo,
        texto: atualizacoes.texto,
        autorId: atualizacoes.autorId,
        autorNome: atualizacoes.autorNome,
        foto: usuarios.foto,
        criadoEm: atualizacoes.criadoEm,
        editadoEm: atualizacoes.editadoEm,
      })
      .from(atualizacoes)
      .leftJoin(usuarios, eq(usuarios.id, atualizacoes.autorId))
      .where(eq(atualizacoes.cardId, id))
      .orderBy(asc(atualizacoes.criadoEm), asc(atualizacoes.id)),
    c.criadoPor ? db.select({ nome: usuarios.nome, email: usuarios.email }).from(usuarios).where(eq(usuarios.id, c.criadoPor)) : [],
  ]);
  return {
    ...resumo,
    descricao: c.descricao,
    criadoEm: c.criadoEm.toISOString(),
    criadoPorNome: autor ? nomeUsuario(autor.nome, autor.email) : null,
    itens,
    atualizacoes: ats.map((a) => ({ ...a, criadoEm: a.criadoEm.toISOString(), editadoEm: a.editadoEm?.toISOString() ?? null })),
  };
}

export type OpcaoResponsavel = { chave: string; nome: string; detalhe: string };

/** Quem pode ser responsável: usuários com acesso ao quadro (e admins) e os componentes da banda. */
export async function opcoesResponsaveis(q: QuadroInfo): Promise<OpcaoResponsavel[]> {
  const [us, cs] = await Promise.all([
    db
      .selectDistinct({ id: usuarios.id, nome: usuarios.nome, email: usuarios.email })
      .from(usuarios)
      .leftJoin(acessos, and(eq(acessos.usuarioId, usuarios.id), eq(acessos.modulo, q.modulo)))
      .where(or(eq(usuarios.adminGeral, true), eq(acessos.modulo, q.modulo))),
    db
      .select({ id: componentes.id, nome: sql<string>`coalesce(${componentes.nomeCurto}, ${componentes.nome})` })
      .from(componentes)
      .where(ne(componentes.situacao, 'AFASTADO')),
  ]);
  const porNome = (a: { nome: string }, b: { nome: string }) => a.nome.localeCompare(b.nome, 'pt-BR');
  return [
    ...us.map((u) => ({ chave: `u:${u.id}`, nome: nomeUsuario(u.nome, u.email), detalhe: 'usuário' })).sort(porNome),
    ...cs.map((c) => ({ chave: `c:${c.id}`, nome: c.nome, detalhe: 'componente' })).sort(porNome),
  ];
}

export type Pendencias = { minhas: number; analise: number; alta: number; paradas: number; semResponsavel: number };

/** Contagens das pendências em destaque, calculadas a partir dos cards já carregados. */
export function contarPendencias(lista: CardResumo[], usuarioId: number): Pendencias {
  const aberto = (c: CardResumo) => c.coluna === 'A_FAZER' || c.coluna === 'FAZENDO';
  return {
    minhas: lista.filter((c) => aberto(c) && c.responsaveis.some((r) => r.usuarioId === usuarioId)).length,
    analise: lista.filter((c) => c.coluna === 'ANALISE').length,
    alta: lista.filter((c) => c.prioridade === 'ALTA' && c.coluna !== 'CONCLUIDO').length,
    paradas: lista.filter((c) => c.parada).length,
    semResponsavel: lista.filter((c) => c.coluna !== 'CONCLUIDO' && !c.responsaveis.length).length,
  };
}

/** Para o Início: cards em aberto de cada quadro liberado, e as contagens. */
export async function resumoInicio(quadros: QuadroInfo[], usuarioId: number) {
  if (!quadros.length) return [];
  const linhas = await db
    .select()
    .from(cards)
    .where(and(inArray(cards.quadro, quadros.map((q) => q.valor)), ne(cards.coluna, 'CONCLUIDO')))
    .orderBy(asc(cards.ordem), asc(cards.id));
  const todos = await resumir(linhas);
  return quadros.map((q) => {
    const lista = todos.filter((c) => c.quadro === q.valor);
    const peso = { ALTA: 0, MEDIA: 1, BAIXA: 2 } as const;
    const comigo = lista
      .filter((c) => (c.coluna === 'A_FAZER' || c.coluna === 'FAZENDO') && c.responsaveis.some((r) => r.usuarioId === usuarioId))
      .sort((a, b) => peso[a.prioridade] - peso[b.prioridade] || (a.coluna === b.coluna ? 0 : a.coluna === 'FAZENDO' ? -1 : 1));
    return { quadro: q, pendencias: contarPendencias(lista, usuarioId), comigo };
  });
}

export { QUADROS };
