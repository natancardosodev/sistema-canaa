'use server';

import { eq, inArray, sql } from 'drizzle-orm';
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { apresentacaoMusicas, db, musicas } from '@/db';
import { exigirModulo } from '@/core/auth';
import { auditar } from '@/core/auditoria';
import { dentroDoLimite } from '@/core/limite';
import type { Estado } from '@/lib/estado';
import { listarMusicas, type MusicaLinha } from '@/modulos/repertorio/dados';

const esquema = z.object({
  id: z.coerce.number().int().positive().optional(),
  numero: z.coerce.number({ message: 'Informe o número' }).int('Use um número inteiro').positive('Use um número maior que zero'),
  nome: z.string().trim().min(1, 'Informe o nome da música').max(150, 'Nome muito longo'),
});

function ehDuplicado(e: unknown) {
  return typeof e === 'object' && e !== null && ('code' in e ? e.code : (e as { cause?: { code?: string } }).cause?.code) === '23505';
}

export async function salvarMusica(_: Estado, form: FormData): Promise<Estado> {
  const u = await exigirModulo('repertorio', 'EDITOR');
  if (!(await dentroDoLimite('escrita', 120, 10 * 60_000))) return { erro: 'Muitas alterações seguidas. Aguarde um pouco.', erros: { nome: 'Muitas alterações seguidas. Aguarde um pouco.' } };
  const r = esquema.safeParse({ id: form.get('id') || undefined, numero: form.get('numero'), nome: form.get('nome') });
  if (!r.success) {
    const erros: Record<string, string> = {};
    for (const i of r.error.issues) erros[String(i.path[0])] ??= i.message;
    return { erros };
  }
  const { id, numero, nome } = r.data;
  try {
    await db.transaction(async (tx) => {
      let mid = id;
      if (id) await tx.update(musicas).set({ numero, nome }).where(eq(musicas.id, id));
      else [{ id: mid }] = await tx.insert(musicas).values({ numero, nome }).returning({ id: musicas.id });
      await auditar(u, { modulo: 'repertorio', acao: id ? 'EDITOU' : 'CRIOU', entidade: 'Música', registroId: mid, descricao: `Música ${numero} · ${nome}`, link: `/repertorio/gestao-musicas?editar=${mid}` }, tx);
    });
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
  const u = await exigirModulo('repertorio', 'EDITOR');
  const n = nome.trim();
  if (!n) return { erro: 'Informe o nome da música' };
  if (n.length > 150) return { erro: 'Nome muito longo' };
  for (let tentativa = 0; tentativa < 3; tentativa++) {
    try {
      const [m] = await db
        .insert(musicas)
        .values({ nome: n, numero: sql`(select coalesce(max(numero), 0) + 1 from musicas)` })
        .returning({ id: musicas.id, numero: musicas.numero, nome: musicas.nome });
      await auditar(u, { modulo: 'repertorio', acao: 'CRIOU', entidade: 'Música', registroId: m.id, descricao: `Música ${m.numero} · ${m.nome} (cadastro rápido no registro de culto)` });
      return m;
    } catch (e) {
      if (!ehDuplicado(e) && !ehDuplicado((e as { cause?: unknown }).cause)) throw e;
    }
  }
  return { erro: 'Não foi possível cadastrar agora. Tente de novo.' };
}

/** Inativa ou reativa. Música inativa some do registro de cultos, mas o histórico continua. */
export async function definirAtivo(id: number, ativo: boolean): Promise<{ ok: true } | { erro: string }> {
  const u = await exigirModulo('repertorio', 'EDITOR');
  if (!Number.isInteger(id) || id <= 0) return { erro: 'Música inválida' };
  if (!(await dentroDoLimite('escrita', 120, 10 * 60_000))) return { erro: 'Muitas alterações seguidas. Aguarde um pouco.' };
  const [m] = await db.update(musicas).set({ ativo }).where(eq(musicas.id, id)).returning({ numero: musicas.numero, nome: musicas.nome });
  if (m) await auditar(u, { modulo: 'repertorio', acao: 'EDITOU', entidade: 'Música', registroId: id, descricao: `${ativo ? 'Reativou' : 'Inativou'} a música ${m.numero} · ${m.nome}` });
  return { ok: true };
}

/** Próximas páginas da lista (rolagem infinita). */
export async function maisMusicas(ctx: { q: string; situacao: string; pagina: number }): Promise<MusicaLinha[]> {
  await exigirModulo('repertorio');
  const situacao = ['ativas', 'inativas', 'todas'].includes(ctx.situacao) ? ctx.situacao : 'ativas';
  const pagina = Math.max(1, Math.min(1000, Math.trunc(Number(ctx.pagina)) || 1));
  const { linhas } = await listarMusicas({ q: String(ctx.q ?? '').slice(0, 100), situacao, pagina });
  return linhas;
}

/**
 * Nova ordem do catálogo. Os números existentes são redistribuídos na nova ordem,
 * então só mudam as músicas que saíram do lugar (e as que abriram espaço).
 */
export async function salvarNumeracao(ids: number[]): Promise<{ ok: true; mudaram: number } | { erro: string }> {
  const u = await exigirModulo('repertorio', 'EDITOR');
  if (!(await dentroDoLimite('escrita', 120, 10 * 60_000))) return { erro: 'Muitas alterações seguidas. Aguarde um pouco.' };
  const r = z.array(z.number().int().positive()).max(5000).safeParse(ids);
  if (!r.success) return { erro: 'Lista inválida' };
  return db.transaction(async (tx) => {
    const atuais = await tx.select({ id: musicas.id, numero: musicas.numero }).from(musicas).orderBy(musicas.numero);
    const nova = r.data;
    if (nova.length !== atuais.length || new Set(nova).size !== nova.length || !nova.every((id) => atuais.some((a) => a.id === id))) {
      return { erro: 'O catálogo mudou enquanto você reorganizava. Abra a tela de novo.' };
    }
    const numeros = atuais.map((a) => a.numero);
    const antes = new Map(atuais.map((a) => [a.id, a.numero]));
    const mudar = nova.map((id, i) => ({ id, numero: numeros[i] })).filter((m) => antes.get(m.id) !== m.numero);
    if (!mudar.length) return { ok: true as const, mudaram: 0 };
    const ids = mudar.map((m) => m.id);
    // Duas etapas para não bater na restrição de número único no meio da troca.
    await tx.update(musicas).set({ numero: sql`-${musicas.id}` }).where(inArray(musicas.id, ids));
    for (const m of mudar) await tx.update(musicas).set({ numero: m.numero }).where(eq(musicas.id, m.id));
    await auditar(u, { modulo: 'repertorio', acao: 'EDITOU', entidade: 'Numeração', descricao: `Reorganizou a numeração: ${mudar.length} ${mudar.length === 1 ? 'música mudou' : 'músicas mudaram'} de número`, link: '/repertorio/gestao-musicas' }, tx);
    return { ok: true as const, mudaram: mudar.length };
  });
}

/** Exclui uma música que nunca foi tocada. Se já foi tocada, só inativa, para manter o histórico. */
export async function excluirMusica(id: number): Promise<{ ok: true; acao: 'excluida' | 'inativada' } | { erro: string }> {
  const u = await exigirModulo('repertorio', 'ADMIN');
  if (!Number.isInteger(id) || id <= 0) return { erro: 'Música inválida' };
  const [m] = await db.select({ numero: musicas.numero, nome: musicas.nome }).from(musicas).where(eq(musicas.id, id));
  if (!m) return { erro: 'Música não encontrada' };
  const desc = `Música ${m.numero} · ${m.nome}`;
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(apresentacaoMusicas)
    .where(eq(apresentacaoMusicas.musicaId, id));
  if (n === 0) {
    await db.delete(musicas).where(eq(musicas.id, id));
    await auditar(u, { modulo: 'repertorio', acao: 'EXCLUIU', entidade: 'Música', registroId: id, descricao: desc });
    return { ok: true, acao: 'excluida' };
  }
  await db.update(musicas).set({ ativo: false }).where(eq(musicas.id, id));
  await auditar(u, { modulo: 'repertorio', acao: 'EDITOU', entidade: 'Música', registroId: id, descricao: `Inativou ${desc} (pediu exclusão, mas ela já foi tocada)` });
  return { ok: true, acao: 'inativada' };
}
