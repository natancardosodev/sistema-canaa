'use server';

import { and, eq, inArray } from 'drizzle-orm';
import { refresh } from 'next/cache';
import { z } from 'zod';
import { acessos, db, usuarios } from '@/db';
import { exigirGestor } from '@/core/auth';
import { dentroDoLimite } from '@/core/limite';
import type { Estado } from '@/lib/estado';
import type { ModuloId } from '@/modulos';

const PAPEL = z.enum(['ADMIN', 'MEMBRO', 'NENHUM']);
const email = z.string().trim().toLowerCase().email('Informe um e-mail válido');

/** Cadastra o e-mail (se ainda não existe) e define os acessos dele nas funcionalidades que eu gerencio. */
export async function liberarAcesso(_: Estado, form: FormData): Promise<Estado> {
  const eu = await exigirGestor();
  if (!(await dentroDoLimite('usuarios', 60, 10 * 60_000))) return { erros: { email: 'Muitas tentativas. Aguarde alguns minutos.' } };
  const e = email.safeParse(form.get('email'));
  if (!e.success) return { erros: { email: e.error.issues[0].message } };

  const escolhas = eu.gerencia
    .map((m) => ({ modulo: m, papel: PAPEL.catch('NENHUM').parse(form.get(`papel_${m}`)) }))
    .filter((x) => x.papel !== 'NENHUM') as { modulo: ModuloId; papel: 'ADMIN' | 'MEMBRO' }[];
  if (!escolhas.length) return { erros: { acesso: 'Escolha o acesso em ao menos uma funcionalidade' } };

  const existente = await db.select({ id: usuarios.id, adminGeral: usuarios.adminGeral }).from(usuarios).where(eq(usuarios.email, e.data));
  if (existente[0]?.adminGeral) return { erros: { email: 'Este e-mail já é admin geral e acessa tudo' } };

  await db.transaction(async (tx) => {
    const id =
      existente[0]?.id ??
      (await tx.insert(usuarios).values({ email: e.data }).returning({ id: usuarios.id }))[0].id;
    for (const { modulo, papel } of escolhas) {
      await tx
        .insert(acessos)
        .values({ usuarioId: id, modulo, papel })
        .onConflictDoUpdate({ target: [acessos.usuarioId, acessos.modulo], set: { papel } });
    }
  });
  refresh();
  return { ok: true, msg: existente.length ? `Acessos de ${e.data} atualizados` : `${e.data} pode entrar`, versao: Date.now() };
}

async function alvoEditavel(euId: number, id: number) {
  if (!Number.isInteger(id) || id === euId) return null;
  const [u] = await db.select({ id: usuarios.id, adminGeral: usuarios.adminGeral }).from(usuarios).where(eq(usuarios.id, id));
  return u && !u.adminGeral ? u : null;
}

/** Muda o acesso de uma pessoa numa funcionalidade (NENHUM tira o acesso). */
export async function definirAcesso(form: FormData) {
  const eu = await exigirGestor();
  const modulo = String(form.get('modulo')) as ModuloId;
  const papel = PAPEL.safeParse(form.get('papel'));
  if (!eu.gerencia.includes(modulo) || !papel.success) return;
  const alvo = await alvoEditavel(eu.id, Number(form.get('id')));
  if (!alvo) return;
  if (papel.data === 'NENHUM') {
    await db.delete(acessos).where(and(eq(acessos.usuarioId, alvo.id), eq(acessos.modulo, modulo)));
  } else {
    await db
      .insert(acessos)
      .values({ usuarioId: alvo.id, modulo, papel: papel.data })
      .onConflictDoUpdate({ target: [acessos.usuarioId, acessos.modulo], set: { papel: papel.data } });
  }
  refresh();
}

/**
 * Admin geral: remove a pessoa do sistema.
 * Admin de funcionalidade: tira os acessos dela nas funcionalidades que gerencia
 * (e remove a pessoa se ela ficar sem nenhum acesso).
 */
export async function removerUsuario(form: FormData) {
  const eu = await exigirGestor();
  const alvo = await alvoEditavel(eu.id, Number(form.get('id')));
  if (!alvo) return;
  if (eu.adminGeral) {
    await db.delete(usuarios).where(eq(usuarios.id, alvo.id));
  } else {
    await db.delete(acessos).where(and(eq(acessos.usuarioId, alvo.id), inArray(acessos.modulo, eu.gerencia)));
    const resto = await db.select({ m: acessos.modulo }).from(acessos).where(eq(acessos.usuarioId, alvo.id)).limit(1);
    if (!resto.length) await db.delete(usuarios).where(eq(usuarios.id, alvo.id));
  }
  refresh();
}
