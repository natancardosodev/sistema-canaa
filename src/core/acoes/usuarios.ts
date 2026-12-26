'use server';

import { and, eq } from 'drizzle-orm';
import { refresh } from 'next/cache';
import { z } from 'zod';
import { acessos, db, usuarios } from '@/db';
import { exigirAdminGeral } from '@/core/auth';
import { auditar } from '@/core/auditoria';
import { dentroDoLimite } from '@/core/limite';
import type { Estado } from '@/lib/estado';
import { IDS_MODULOS, buscarModulo, type ModuloId } from '@/modulos';

const nomeModulo = (m: string) => buscarModulo(m)?.nome ?? m;
const ROTULO = { EDITOR: 'Editor', LEITOR: 'Leitor', NENHUM: 'Sem acesso' } as const;

const NIVEL = z.enum(['EDITOR', 'LEITOR', 'NENHUM']);
const email = z.string().trim().toLowerCase().email('Informe um e-mail válido');

/** Cadastra o e-mail (se ainda não existe) e define o acesso dele em cada funcionalidade, ou o torna admin geral. */
export async function liberarAcesso(_: Estado, form: FormData): Promise<Estado> {
  const eu = await exigirAdminGeral();
  if (!(await dentroDoLimite('usuarios', 60, 10 * 60_000))) return { erros: { email: 'Muitas tentativas. Aguarde alguns minutos.' } };
  const e = email.safeParse(form.get('email'));
  if (!e.success) return { erros: { email: e.error.issues[0].message } };

  const adminGeral = form.get('adminGeral') === 'on';
  const escolhas = IDS_MODULOS.map((m) => ({ modulo: m, papel: NIVEL.catch('NENHUM').parse(form.get(`papel_${m}`)) })).filter(
    (x) => x.papel !== 'NENHUM',
  ) as { modulo: ModuloId; papel: 'EDITOR' | 'LEITOR' }[];
  if (!adminGeral && !escolhas.length) return { erros: { acesso: 'Escolha Leitor ou Editor em ao menos uma funcionalidade' } };

  const existente = await db.select({ id: usuarios.id, adminGeral: usuarios.adminGeral }).from(usuarios).where(eq(usuarios.email, e.data));
  if (existente[0]?.adminGeral) return { erros: { email: 'Este e-mail já é admin geral e acessa tudo' } };

  await db.transaction(async (tx) => {
    const id =
      existente[0]?.id ??
      (await tx.insert(usuarios).values({ email: e.data, adminGeral }).returning({ id: usuarios.id }))[0].id;
    const quem = { modulo: 'admin', acao: existente.length ? ('EDITOU' as const) : ('CRIOU' as const), entidade: 'Acesso', registroId: id, link: '/admin/usuarios' };
    if (adminGeral) {
      await tx.update(usuarios).set({ adminGeral: true }).where(eq(usuarios.id, id));
      await auditar(eu, { ...quem, descricao: `${e.data} virou admin geral` }, tx);
      return;
    }
    await auditar(eu, { ...quem, descricao: `${e.data}: ${escolhas.map((x) => `${nomeModulo(x.modulo)} como ${ROTULO[x.papel]}`).join(', ')}` }, tx);
    for (const { modulo, papel } of escolhas) {
      await tx
        .insert(acessos)
        .values({ usuarioId: id, modulo, papel })
        .onConflictDoUpdate({ target: [acessos.usuarioId, acessos.modulo], set: { papel } });
    }
  });
  refresh();
  return { ok: true, msg: existente.length ? `Acessos de ${e.data} atualizados` : `${e.data} já pode entrar`, versao: Date.now() };
}

/** Outra pessoa (nunca eu mesmo, para não perder o próprio acesso por engano). */
async function alvo(euId: number, id: number) {
  if (!Number.isInteger(id) || id === euId) return null;
  const [u] = await db.select({ id: usuarios.id, adminGeral: usuarios.adminGeral, email: usuarios.email }).from(usuarios).where(eq(usuarios.id, id));
  return u ?? null;
}

type Resultado = { ok: true } | { erro: string };

/** Muda o nível de uma pessoa numa funcionalidade (NENHUM tira o acesso). */
export async function definirAcesso(id: number, modulo: string, nivel: string): Promise<Resultado> {
  const eu = await exigirAdminGeral();
  const n = NIVEL.safeParse(nivel);
  if (!(IDS_MODULOS as string[]).includes(modulo) || !n.success) return { erro: 'Opção inválida' };
  const a = await alvo(eu.id, id);
  if (!a) return { erro: 'Não é possível mudar este acesso' };
  if (n.data === 'NENHUM') {
    await db.delete(acessos).where(and(eq(acessos.usuarioId, a.id), eq(acessos.modulo, modulo)));
  } else {
    await db
      .insert(acessos)
      .values({ usuarioId: a.id, modulo, papel: n.data })
      .onConflictDoUpdate({ target: [acessos.usuarioId, acessos.modulo], set: { papel: n.data } });
  }
  await auditar(eu, { modulo: 'admin', acao: 'EDITOU', entidade: 'Acesso', registroId: a.id, descricao: `${a.email}: ${nomeModulo(modulo)} → ${ROTULO[n.data]}`, link: '/admin/usuarios' });
  refresh();
  return { ok: true };
}

/** Aplica o mesmo nível em todas as funcionalidades da pessoa. */
export async function definirAcessoEmTodas(id: number, nivel: string): Promise<Resultado> {
  const eu = await exigirAdminGeral();
  const n = NIVEL.safeParse(nivel);
  const a = await alvo(eu.id, id);
  if (!n.success || !a) return { erro: 'Não é possível mudar este acesso' };
  await db.transaction(async (tx) => {
    await tx.delete(acessos).where(eq(acessos.usuarioId, a.id));
    if (n.data !== 'NENHUM') await tx.insert(acessos).values(IDS_MODULOS.map((modulo) => ({ usuarioId: a.id, modulo, papel: n.data as 'EDITOR' | 'LEITOR' })));
    await auditar(eu, { modulo: 'admin', acao: 'EDITOU', entidade: 'Acesso', registroId: a.id, descricao: `${a.email}: todas as funcionalidades → ${ROTULO[n.data]}`, link: '/admin/usuarios' }, tx);
  });
  refresh();
  return { ok: true };
}

/** Torna (ou deixa de ser) admin geral. Os acessos por funcionalidade ficam guardados para quando deixar de ser. */
export async function definirAdminGeral(id: number, valor: boolean): Promise<Resultado> {
  const eu = await exigirAdminGeral();
  const a = await alvo(eu.id, id);
  if (!a) return { erro: 'Você não pode mudar o próprio nível' };
  await db.update(usuarios).set({ adminGeral: valor }).where(eq(usuarios.id, a.id));
  await auditar(eu, { modulo: 'admin', acao: 'EDITOU', entidade: 'Acesso', registroId: a.id, descricao: `${a.email} ${valor ? 'virou admin geral' : 'deixou de ser admin geral'}`, link: '/admin/usuarios' });
  refresh();
  return { ok: true };
}

/** Remove a pessoa do sistema: ela não consegue mais entrar. */
export async function removerUsuario(form: FormData) {
  const eu = await exigirAdminGeral();
  const a = await alvo(eu.id, Number(form.get('id')));
  if (!a) return;
  await db.delete(usuarios).where(eq(usuarios.id, a.id));
  await auditar(eu, { modulo: 'admin', acao: 'EXCLUIU', entidade: 'Usuário', registroId: a.id, descricao: `${a.email} foi removido do sistema` });
  refresh();
}
