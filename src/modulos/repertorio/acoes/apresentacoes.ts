'use server';

import { eq } from 'drizzle-orm';
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { apresentacaoMusicas, apresentacoes, db } from '@/db';
import { exigirModulo } from '@/core/auth';
import { auditar } from '@/core/auditoria';
import { rotuloCulto } from '@/modulos/repertorio/cultos';
import { br } from '@/lib/datas';
import { dataValida } from '@/lib/datas';
import { dentroDoLimite } from '@/core/limite';
import type { Estado } from '@/lib/estado';
import { ehLinkYoutube, normalizarLink } from '@/lib/youtube-link';

const esquema = z
  .object({
    id: z.coerce.number().int().positive().optional(),
    data: z.string().refine(dataValida, 'Informe uma data válida'),
    tipoCulto: z.enum(['DOMINGO', 'SANTA_CEIA', 'CONGRESSO', 'OUTRO'], { message: 'Escolha o tipo do culto' }),
    tipoCultoOutro: z.string().trim().max(80).optional(),
    musicas: z.array(z.number().int().positive()).min(1, 'Adicione pelo menos uma música'),
    linkLive: z
      .string()
      .trim()
      .min(1, 'Escolha a live do culto ou cole o link')
      .max(500, 'Link muito longo')
      .refine(ehLinkYoutube, 'Esse link não é do YouTube'),
    observacoes: z.string().trim().max(2000).optional(),
  })
  .refine((v) => v.tipoCulto !== 'OUTRO' || !!v.tipoCultoOutro, { path: ['tipoCultoOutro'], message: 'Descreva o tipo do culto' });

export async function salvarApresentacao(_: Estado, form: FormData): Promise<Estado> {
  const usuario = await exigirModulo('repertorio', 'EDITOR');
  if (!(await dentroDoLimite('escrita', 120, 10 * 60_000))) return { erros: { data: 'Muitas alterações seguidas. Aguarde um pouco.' } };
  let ids: unknown = [];
  try {
    ids = JSON.parse(String(form.get('musicas') || '[]'));
  } catch {}
  const r = esquema.safeParse({
    id: form.get('id') || undefined,
    data: form.get('data'),
    tipoCulto: form.get('tipoCulto') ?? undefined,
    tipoCultoOutro: form.get('tipoCultoOutro') || undefined,
    musicas: ids,
    linkLive: form.get('linkLive') ?? '',
    observacoes: form.get('observacoes') || undefined,
  });
  if (!r.success) {
    const erros: Record<string, string> = {};
    for (const i of r.error.issues) erros[String(i.path[0])] ??= i.message;
    return { erros };
  }
  const v = r.data;
  const unicos = [...new Set(v.musicas)];
  const valores = {
    data: v.data,
    tipoCulto: v.tipoCulto,
    tipoCultoOutro: v.tipoCulto === 'OUTRO' ? v.tipoCultoOutro! : null,
    linkLive: normalizarLink(v.linkLive),
    observacoes: v.observacoes || null,
  };

  await db.transaction(async (tx) => {
    let id = v.id;
    if (id) {
      await tx.update(apresentacoes).set({ ...valores, atualizadoEm: new Date() }).where(eq(apresentacoes.id, id));
      await tx.delete(apresentacaoMusicas).where(eq(apresentacaoMusicas.apresentacaoId, id));
    } else {
      [{ id }] = await tx.insert(apresentacoes).values({ ...valores, criadoPor: usuario.id }).returning({ id: apresentacoes.id });
    }
    await tx.insert(apresentacaoMusicas).values(unicos.map((musicaId, ordem) => ({ apresentacaoId: id!, musicaId, ordem })));
    await auditar(
      usuario,
      { modulo: 'repertorio', acao: v.id ? 'EDITOU' : 'CRIOU', entidade: 'Culto', registroId: id, descricao: `Culto de ${br(v.data)} (${rotuloCulto(v.tipoCulto, valores.tipoCultoOutro)}), ${unicos.length} ${unicos.length === 1 ? 'música' : 'músicas'}`, link: `/repertorio/cadastro-apresentacoes?editar=${id}` },
      tx,
    );
  });

  if (v.id) redirect('/repertorio/cadastro-apresentacoes?salvo=1');
  refresh();
  return { ok: true, msg: `Culto de ${v.data.slice(8, 10)}/${v.data.slice(5, 7)} salvo.`, versao: Date.now(), data: v.data };
}

export async function excluirApresentacao(form: FormData) {
  const u = await exigirModulo('repertorio', 'ADMIN');
  const id = Number(form.get('id'));
  const [a] = await db.delete(apresentacoes).where(eq(apresentacoes.id, id)).returning({ data: apresentacoes.data, tipoCulto: apresentacoes.tipoCulto, tipoCultoOutro: apresentacoes.tipoCultoOutro });
  if (a) await auditar(u, { modulo: 'repertorio', acao: 'EXCLUIU', entidade: 'Culto', registroId: id, descricao: `Culto de ${br(a.data)} (${rotuloCulto(a.tipoCulto, a.tipoCultoOutro)})` });
  redirect('/repertorio/cadastro-apresentacoes');
}
