import 'server-only';
import { and, desc, eq, gte, lte, sql, type SQL } from 'drizzle-orm';
import { auditoria as a, db } from '@/db';

export type FiltroAuditoria = { usuario?: number; modulo?: string; acao?: 'CRIOU' | 'EDITOU' | 'EXCLUIU'; de?: string; ate?: string; q?: string };

const POR_PAGINA = 50;

export async function listarAuditoria(f: FiltroAuditoria, pagina: number) {
  const w: SQL[] = [];
  if (f.usuario) w.push(eq(a.usuarioId, f.usuario));
  if (f.modulo) w.push(eq(a.modulo, f.modulo));
  if (f.acao) w.push(eq(a.acao, f.acao));
  // Datas no fuso de Brasília.
  if (f.de) w.push(gte(a.quando, sql`(${f.de}::date)::timestamp at time zone 'America/Sao_Paulo'`));
  if (f.ate) w.push(lte(a.quando, sql`(${f.ate}::date + 1)::timestamp at time zone 'America/Sao_Paulo'`));
  if (f.q) w.push(sql`(${a.descricao} ilike ${'%' + f.q + '%'} or ${a.usuarioEmail} ilike ${'%' + f.q + '%'} or ${a.entidade} ilike ${'%' + f.q + '%'})`);
  const onde = and(...w);
  const [linhas, [{ total }]] = await Promise.all([
    db
      .select()
      .from(a)
      .where(onde)
      .orderBy(desc(a.quando), desc(a.id))
      .limit(POR_PAGINA * pagina + 1),
    db.select({ total: sql<number>`count(*)::int` }).from(a).where(onde),
  ]);
  return { linhas: linhas.slice(0, POR_PAGINA * pagina), temMais: linhas.length > POR_PAGINA * pagina, total };
}

/** Quem já aparece no log (inclusive quem foi removido depois). */
export async function autoresDaAuditoria() {
  return db
    .selectDistinctOn([a.usuarioEmail], { id: a.usuarioId, email: a.usuarioEmail, nome: a.usuarioNome })
    .from(a)
    .orderBy(a.usuarioEmail, desc(a.quando));
}
