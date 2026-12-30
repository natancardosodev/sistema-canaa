'use server';

import { and, eq, ne } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { db, harpa } from '@/db';
import { exigirModulo } from '@/core/auth';
import { auditar } from '@/core/auditoria';
import type { Estado } from '@/lib/estado';
import { CANTORES, HARPA_MAX, TONALIDADES } from '../harpa';

const texto = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use no máximo ${max} caracteres`)
    .transform((v) => v || null);

const Esquema = z
  .object({
    numero: z.coerce.number({ message: 'Informe o número' }).int('Use um número inteiro').min(1, 'Informe o número').max(HARPA_MAX, `A Harpa vai até o ${HARPA_MAX}`),
    nome: z.string().trim().min(2, 'Informe o nome da música').max(200, 'Nome muito longo'),
    repeticoes: z
      .string()
      .trim()
      .transform((v) => (v ? Number(v) : null))
      .refine((v) => v === null || (Number.isInteger(v) && v >= 1 && v <= 20), 'Use um número de 1 a 20'),
    tonalidade: z
      .string()
      .transform((v) => v || null)
      .refine((v) => v === null || TONALIDADES.some((t) => t.valor === v), 'Tom desconhecido'),
    estilo: z
      .string()
      .transform((v) => v || null)
      .pipe(z.enum(['JOVEM', 'GERAL', 'CRIANCAS', 'OUTRO'], { message: 'Estilo desconhecido' }).nullable()),
    estiloOutro: texto(60),
    cantores: z.array(z.string().refine((v) => (CANTORES as readonly string[]).includes(v), 'Cantor desconhecido')),
    cantoresOutros: texto(200),
  })
  .superRefine((v, ctx) => {
    if (v.estilo === 'OUTRO' && !v.estiloOutro) ctx.addIssue({ code: 'custom', path: ['estiloOutro'], message: 'Diga qual é o estilo' });
  });

export async function salvarHino(_: Estado, form: FormData): Promise<Estado> {
  const usuario = await exigirModulo('repertorio', 'EDITOR');
  const id = Number(form.get('id')) || 0;
  const s = (k: string) => String(form.get(k) ?? '');
  const outroCantor = form.get('cantorOutro') === 'on';
  const r = Esquema.safeParse({
    numero: s('numero'),
    nome: s('nome'),
    repeticoes: s('repeticoes'),
    tonalidade: s('tonalidade'),
    estilo: s('estilo'),
    estiloOutro: s('estiloOutro'),
    cantores: form.getAll('cantores').map(String),
    cantoresOutros: outroCantor ? s('cantoresOutros') : '',
  });
  if (!r.success) {
    const erros: Record<string, string> = {};
    for (const i of r.error.issues) erros[String(i.path[0])] ??= i.message;
    return { erros, erro: 'Confira os campos marcados.' };
  }
  if (outroCantor && !r.data.cantoresOutros) return { erros: { cantoresOutros: 'Diga quem é o outro cantor' }, erro: 'Confira os campos marcados.' };
  const cantores = CANTORES.filter((c) => r.data.cantores.includes(c));
  const v = { ...r.data, cantores, estiloOutro: r.data.estilo === 'OUTRO' ? r.data.estiloOutro : null, atualizadoEm: new Date() };

  const [repetido] = await db.select({ nome: harpa.nome }).from(harpa).where(and(eq(harpa.numero, v.numero), ne(harpa.id, id)));
  if (repetido) return { erros: { numero: `O número ${v.numero} já está cadastrado (${repetido.nome})` }, erro: 'Confira os campos marcados.' };

  let salvoId = id;
  if (id) {
    const [u] = await db.update(harpa).set(v).where(eq(harpa.id, id)).returning({ id: harpa.id });
    if (!u) return { erro: 'Esta música não existe mais.' };
  } else {
    salvoId = (await db.insert(harpa).values(v).returning({ id: harpa.id }))[0].id;
  }
  await auditar(usuario, { modulo: 'repertorio', acao: id ? 'EDITOU' : 'CRIOU', entidade: 'Música da Harpa', registroId: salvoId, descricao: `HC ${v.numero} · ${v.nome}`, link: `/repertorio/harpa-crista/${salvoId}` });
  redirect(`/repertorio/harpa-crista?salvo=${encodeURIComponent(`HC ${v.numero}`)}`);
}

export async function excluirHino(form: FormData) {
  const u = await exigirModulo('repertorio', 'ADMIN');
  const id = Number(form.get('id'));
  if (!Number.isInteger(id)) return;
  const [h] = await db.delete(harpa).where(eq(harpa.id, id)).returning({ numero: harpa.numero, nome: harpa.nome });
  if (h) await auditar(u, { modulo: 'repertorio', acao: 'EXCLUIU', entidade: 'Música da Harpa', registroId: id, descricao: `HC ${h.numero} · ${h.nome}` });
  redirect('/repertorio/harpa-crista?excluido=1');
}
