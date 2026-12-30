'use server';

import { and, asc, eq, inArray, max, min, ne, sql } from 'drizzle-orm';
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { atualizacoes, cards, checklist, componentes, db, responsaveis, usuarios } from '@/db';
import { exigirModulo, type Nivel, type Usuario } from '@/core/auth';
import { auditar } from '@/core/auditoria';
import type { Estado } from '@/lib/estado';
import type { Coluna } from './schema';
import { MINUTOS_EDICAO, linkCard, nomeColuna, nomePrioridade, quadroPorSlug, quadroPorValor, type QuadroInfo } from './quadros';
import { opcoesResponsaveis } from './dados';

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

const nome = (u: Usuario) => u.nome || u.email.split('@')[0];

/** Carrega o card e confere o acesso ao quadro dele (não só à página). */
async function cardComAcesso(id: number, nivel: Nivel) {
  const [c] = await db.select().from(cards).where(eq(cards.id, id));
  if (!c) throw new Error('Tarefa não encontrada');
  const q = quadroPorValor(c.quadro);
  const u = await exigirModulo(q.modulo, nivel);
  return { c, q, u };
}

async function evento(tx: Tx, cardId: number, u: Usuario, texto: string) {
  await tx.insert(atualizacoes).values({ cardId, tipo: 'EVENTO', texto, autorId: u.id, autorNome: nome(u) });
}

const Esquema = z.object({
  titulo: z.string().trim().min(2, 'Informe o título').max(200, 'Título muito longo'),
  descricao: z
    .string()
    .trim()
    .max(5000, 'Descrição muito longa')
    .transform((v) => v || null),
  prioridade: z.enum(['BAIXA', 'MEDIA', 'ALTA'], { message: 'Escolha a prioridade' }),
  responsaveis: z.array(z.string().regex(/^[uc]:\d+$/)).max(20, 'No máximo 20 responsáveis'),
});

function lerForm(form: FormData) {
  return Esquema.safeParse({
    titulo: String(form.get('titulo') ?? ''),
    descricao: String(form.get('descricao') ?? ''),
    prioridade: String(form.get('prioridade') ?? ''),
    responsaveis: [...new Set(form.getAll('responsaveis').map(String))],
  });
}

function erros(r: { error: z.ZodError }): Estado {
  const e: Record<string, string> = {};
  for (const i of r.error.issues) e[String(i.path[0])] ??= i.message;
  return { erros: e, erro: 'Confira os campos marcados.' };
}

/** Só aceita responsáveis da lista do quadro (usuários com acesso e componentes). */
async function validarResponsaveis(q: QuadroInfo, chaves: string[]) {
  if (!chaves.length) return [];
  const validas = new Set((await opcoesResponsaveis(q)).map((o) => o.chave));
  return chaves.filter((c) => validas.has(c));
}

async function gravarResponsaveis(tx: Tx, cardId: number, chaves: string[]) {
  await tx.delete(responsaveis).where(eq(responsaveis.cardId, cardId));
  if (!chaves.length) return;
  await tx.insert(responsaveis).values(
    chaves.map((k) => {
      const id = Number(k.slice(2));
      return k.startsWith('u:') ? { cardId, usuarioId: id } : { cardId, componenteId: id };
    }),
  );
}

async function nomesResponsaveis(chaves: string[]) {
  const us = chaves.filter((k) => k.startsWith('u:')).map((k) => Number(k.slice(2)));
  const cs = chaves.filter((k) => k.startsWith('c:')).map((k) => Number(k.slice(2)));
  const [a, b] = await Promise.all([
    us.length ? db.select({ nome: usuarios.nome, email: usuarios.email }).from(usuarios).where(inArray(usuarios.id, us)) : [],
    cs.length ? db.select({ nome: sql<string>`coalesce(${componentes.nomeCurto}, ${componentes.nome})` }).from(componentes).where(inArray(componentes.id, cs)) : [],
  ]);
  return [...a.map((x) => x.nome || x.email.split('@')[0]), ...b.map((x) => x.nome)];
}

const lista = (n: string[]) => (n.length <= 1 ? (n[0] ?? '') : `${n.slice(0, -1).join(', ')} e ${n.at(-1)}`);

export async function criarCard(slug: string, _: Estado, form: FormData): Promise<Estado> {
  const q = quadroPorSlug(slug);
  if (!q) return { erro: 'Quadro desconhecido' };
  const u = await exigirModulo(q.modulo, 'EDITOR');
  const r = lerForm(form);
  if (!r.success) return erros(r);
  const chaves = await validarResponsaveis(q, r.data.responsaveis);
  // Checklist opcional na criação: um item por linha.
  const itens = String(form.get('itens') ?? '')
    .split('\n')
    .map((v) => v.trim())
    .filter(Boolean)
    .slice(0, 50);

  const id = await db.transaction(async (tx) => {
    const [{ menor }] = await tx.select({ menor: min(cards.ordem) }).from(cards).where(and(eq(cards.quadro, q.valor), eq(cards.coluna, 'A_FAZER')));
    const [c] = await tx
      .insert(cards)
      .values({ quadro: q.valor, titulo: r.data.titulo, descricao: r.data.descricao, prioridade: r.data.prioridade, criadoPor: u.id, ordem: (menor ?? 1) - 1 })
      .returning({ id: cards.id });
    await gravarResponsaveis(tx, c.id, chaves);
    if (itens.length) await tx.insert(checklist).values(itens.map((texto, i) => ({ cardId: c.id, texto: texto.slice(0, 300), ordem: i })));
    await evento(tx, c.id, u, `${nome(u)} criou a tarefa em A fazer`);
    await auditar(u, { modulo: q.modulo, acao: 'CRIOU', entidade: 'Tarefa', registroId: c.id, descricao: `${q.nome}: ${r.data.titulo}`, link: linkCard(q.slug, c.id) }, tx);
    return c.id;
  });
  redirect(linkCard(q.slug, id));
}

export async function salvarCard(id: number, _: Estado, form: FormData): Promise<Estado> {
  const { c, q, u } = await cardComAcesso(id, 'EDITOR');
  const r = lerForm(form);
  if (!r.success) return erros(r);
  const chaves = await validarResponsaveis(q, r.data.responsaveis);
  const antes = (await db.select({ u: responsaveis.usuarioId, c: responsaveis.componenteId }).from(responsaveis).where(eq(responsaveis.cardId, id))).map((x) =>
    x.u ? `u:${x.u}` : `c:${x.c}`,
  );
  const entraram = chaves.filter((k) => !antes.includes(k));
  const sairam = antes.filter((k) => !chaves.includes(k));
  const [nomesEntraram, nomesSairam] = await Promise.all([nomesResponsaveis(entraram), nomesResponsaveis(sairam)]);

  await db.transaction(async (tx) => {
    await tx.update(cards).set({ titulo: r.data.titulo, descricao: r.data.descricao, prioridade: r.data.prioridade, atualizadoEm: new Date() }).where(eq(cards.id, id));
    await gravarResponsaveis(tx, id, chaves);
    if (c.prioridade !== r.data.prioridade) await evento(tx, id, u, `${nome(u)} mudou a prioridade para ${nomePrioridade(r.data.prioridade)}`);
    if (nomesEntraram.length) await evento(tx, id, u, `${nome(u)} pôs ${lista(nomesEntraram)} como responsável`);
    if (nomesSairam.length) await evento(tx, id, u, `${nome(u)} tirou ${lista(nomesSairam)} dos responsáveis`);
    await auditar(u, { modulo: q.modulo, acao: 'EDITOU', entidade: 'Tarefa', registroId: id, descricao: `${q.nome}: ${r.data.titulo}`, link: linkCard(q.slug, id) }, tx);
  });
  refresh();
  return { ok: true, msg: 'Tarefa salva.' };
}

const COLUNAS_VALIDAS: Coluna[] = ['A_FAZER', 'FAZENDO', 'ANALISE', 'CONCLUIDO'];

/**
 * Move o card para a coluna, na posição `indice` (0 = topo; sem índice, vai para o topo).
 * Só o Editor move cards, inclusive de Para análise para Concluído.
 */
export async function moverCard(id: number, coluna: Coluna, indice?: number): Promise<Estado> {
  if (!COLUNAS_VALIDAS.includes(coluna)) return { erro: 'Coluna desconhecida' };
  const { c, q, u } = await cardComAcesso(id, 'EDITOR');
  const outros = await db
    .select({ id: cards.id, ordem: cards.ordem })
    .from(cards)
    .where(and(eq(cards.quadro, c.quadro), eq(cards.coluna, coluna), ne(cards.id, id)))
    .orderBy(asc(cards.ordem), asc(cards.id));
  const i = Math.max(0, Math.min(indice ?? 0, outros.length));
  const acima = outros[i - 1]?.ordem;
  const abaixo = outros[i]?.ordem;
  const ordem = acima === undefined ? (abaixo ?? 1) - 1 : abaixo === undefined ? acima + 1 : (acima + abaixo) / 2;

  await db.transaction(async (tx) => {
    await tx
      .update(cards)
      .set({
        coluna,
        ordem,
        atualizadoEm: new Date(),
        concluidoEm: coluna === 'CONCLUIDO' ? (c.coluna === 'CONCLUIDO' ? c.concluidoEm : new Date()) : null,
      })
      .where(eq(cards.id, id));
    if (c.coluna !== coluna) {
      await evento(tx, id, u, `${nome(u)} moveu para ${nomeColuna(coluna)}`);
      await auditar(u, { modulo: q.modulo, acao: 'EDITOU', entidade: 'Tarefa', registroId: id, descricao: `${q.nome}: ${c.titulo} → ${nomeColuna(coluna)}`, link: linkCard(q.slug, id) }, tx);
    }
  });
  refresh();
  return { ok: true };
}

export async function excluirCard(id: number) {
  const { c, q, u } = await cardComAcesso(id, 'ADMIN');
  await db.transaction(async (tx) => {
    await tx.delete(cards).where(eq(cards.id, id));
    await auditar(u, { modulo: q.modulo, acao: 'EXCLUIU', entidade: 'Tarefa', registroId: id, descricao: `${q.nome}: ${c.titulo}` }, tx);
  });
  redirect(`/tarefas/${q.slug}`);
}

// Checklist: o Editor monta a lista; quem tem acesso ao quadro (Leitor também) marca e desmarca.

export async function marcarItem(itemId: number, feito: boolean): Promise<Estado> {
  const [it] = await db.select().from(checklist).where(eq(checklist.id, itemId));
  if (!it) return { erro: 'Item não encontrado' };
  const { q, u, c } = await cardComAcesso(it.cardId, 'LEITOR');
  await db.transaction(async (tx) => {
    await tx.update(checklist).set({ feito }).where(eq(checklist.id, itemId));
    await auditar(u, { modulo: q.modulo, acao: 'EDITOU', entidade: 'Checklist', registroId: c.id, descricao: `${c.titulo}: ${feito ? 'marcou' : 'desmarcou'} "${it.texto}"`, link: linkCard(q.slug, c.id) }, tx);
  });
  refresh();
  return { ok: true };
}

export async function adicionarItem(cardId: number, texto: string): Promise<Estado> {
  const t = texto.trim().slice(0, 300);
  if (!t) return { erro: 'Escreva o item' };
  const { q, u, c } = await cardComAcesso(cardId, 'EDITOR');
  await db.transaction(async (tx) => {
    const [{ maior }] = await tx.select({ maior: max(checklist.ordem) }).from(checklist).where(eq(checklist.cardId, cardId));
    await tx.insert(checklist).values({ cardId, texto: t, ordem: (maior ?? -1) + 1 });
    await auditar(u, { modulo: q.modulo, acao: 'EDITOU', entidade: 'Checklist', registroId: c.id, descricao: `${c.titulo}: incluiu "${t}"`, link: linkCard(q.slug, c.id) }, tx);
  });
  refresh();
  return { ok: true };
}

export async function removerItem(itemId: number): Promise<Estado> {
  const [it] = await db.select().from(checklist).where(eq(checklist.id, itemId));
  if (!it) return { erro: 'Item não encontrado' };
  const { q, u, c } = await cardComAcesso(it.cardId, 'EDITOR');
  await db.transaction(async (tx) => {
    await tx.delete(checklist).where(eq(checklist.id, itemId));
    await auditar(u, { modulo: q.modulo, acao: 'EDITOU', entidade: 'Checklist', registroId: c.id, descricao: `${c.titulo}: tirou "${it.texto}"`, link: linkCard(q.slug, c.id) }, tx);
  });
  refresh();
  return { ok: true };
}

// Atualizações: o que a equipe escreve no card.

const TextoAtualizacao = z.string().trim().min(1, 'Escreva a atualização').max(4000, 'Use no máximo 4000 caracteres');

export async function enviarAtualizacao(cardId: number, _: Estado, form: FormData): Promise<Estado> {
  const r = TextoAtualizacao.safeParse(String(form.get('texto') ?? ''));
  if (!r.success) return { erro: r.error.issues[0].message };
  const { q, u, c } = await cardComAcesso(cardId, 'LEITOR');
  await db.transaction(async (tx) => {
    const [a] = await tx.insert(atualizacoes).values({ cardId, tipo: 'MENSAGEM', texto: r.data, autorId: u.id, autorNome: nome(u) }).returning({ id: atualizacoes.id });
    await tx.update(cards).set({ ultimaMensagemEm: new Date() }).where(eq(cards.id, cardId));
    await auditar(u, { modulo: q.modulo, acao: 'CRIOU', entidade: 'Atualização', registroId: a.id, descricao: `${c.titulo}: ${r.data}`, link: linkCard(q.slug, c.id) }, tx);
  });
  refresh();
  return { ok: true, versao: Date.now() };
}

export async function editarAtualizacao(id: number, texto: string): Promise<Estado> {
  const r = TextoAtualizacao.safeParse(texto);
  if (!r.success) return { erro: r.error.issues[0].message };
  const [a] = await db.select().from(atualizacoes).where(eq(atualizacoes.id, id));
  if (!a || a.tipo !== 'MENSAGEM') return { erro: 'Atualização não encontrada' };
  const { q, u, c } = await cardComAcesso(a.cardId, 'LEITOR');
  if (a.autorId !== u.id) return { erro: 'Só quem escreveu pode editar.' };
  if (Date.now() - a.criadoEm.getTime() > MINUTOS_EDICAO * 60_000) return { erro: `Só dá para editar nos primeiros ${MINUTOS_EDICAO} minutos.` };
  await db.transaction(async (tx) => {
    await tx.update(atualizacoes).set({ texto: r.data, editadoEm: new Date() }).where(eq(atualizacoes.id, id));
    await auditar(u, { modulo: q.modulo, acao: 'EDITOU', entidade: 'Atualização', registroId: id, descricao: `${c.titulo}: ${r.data}`, link: linkCard(q.slug, c.id) }, tx);
  });
  refresh();
  return { ok: true };
}

export async function excluirAtualizacao(id: number): Promise<Estado> {
  const [a] = await db.select().from(atualizacoes).where(eq(atualizacoes.id, id));
  if (!a) return { erro: 'Atualização não encontrada' };
  const { q, u, c } = await cardComAcesso(a.cardId, 'ADMIN');
  await db.transaction(async (tx) => {
    await tx.delete(atualizacoes).where(eq(atualizacoes.id, id));
    await auditar(u, { modulo: q.modulo, acao: 'EXCLUIU', entidade: 'Atualização', registroId: id, descricao: `${c.titulo}: ${a.texto}`, link: linkCard(q.slug, c.id) }, tx);
  });
  refresh();
  return { ok: true };
}

