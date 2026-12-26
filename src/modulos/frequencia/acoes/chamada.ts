'use server';

import { eq, sql } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { db, encontros, presencas } from '@/db';
import { exigirModulo } from '@/core/auth';
import { dentroDoLimite } from '@/core/limite';
import { dataValida, hojeISO } from '@/lib/datas';
import type { Estado } from '@/lib/estado';

const Marca = z.object({
  componenteId: z.number().int().positive(),
  situacao: z.enum(['PRESENTE', 'FALTOU', 'JUSTIFICOU']),
  observacao: z
    .string()
    .trim()
    .max(200, 'Observação com mais de 200 caracteres')
    .nullish()
    .transform((v) => v || null),
});

const esquema = z.object({
  tipo: z.enum(['ENSAIO', 'CULTO', 'EVENTO'], 'Escolha o tipo'),
  data: z
    .string()
    .refine((v) => dataValida(v) && v <= hojeISO() && v >= '2000-01-01', 'Escolha uma data até hoje'),
  descricao: z
    .string()
    .trim()
    .max(120, 'Use no máximo 120 caracteres')
    .transform((v) => v || null),
  marcas: z.array(Marca).min(1, 'Marque a presença de ao menos um componente').max(500),
});

/** Salva a chamada: cria o encontro (ou usa o da mesma data e tipo) e troca as marcações. */
export async function salvarChamada(_: Estado, form: FormData): Promise<Estado> {
  const u = await exigirModulo('frequencia', 'EDITOR');
  if (!(await dentroDoLimite('escrita', 120, 10 * 60_000))) return { erros: { geral: 'Muitas alterações seguidas. Aguarde um pouco.' } };
  let marcas: unknown = [];
  try {
    marcas = JSON.parse(String(form.get('marcas') || '[]'));
  } catch {}
  const r = esquema.safeParse({ tipo: form.get('tipo'), data: form.get('data'), descricao: String(form.get('descricao') ?? ''), marcas });
  if (!r.success) {
    const erros: Record<string, string> = {};
    for (const i of r.error.issues) erros[String(i.path[0] ?? 'geral')] ??= i.message;
    return { erros };
  }
  const v = r.data;
  await db.transaction(async (tx) => {
    const [enc] = await tx
      .insert(encontros)
      .values({ data: v.data, tipo: v.tipo, descricao: v.descricao, criadoPor: u.id })
      .onConflictDoUpdate({ target: [encontros.data, encontros.tipo], set: { descricao: v.descricao, atualizadoEm: sql`now()` } })
      .returning({ id: encontros.id });
    await tx.delete(presencas).where(eq(presencas.encontroId, enc.id));
    await tx.insert(presencas).values(v.marcas.map((m) => ({ encontroId: enc.id, ...m })));
  });
  redirect(`/frequencia/chamada?tipo=${v.tipo}&data=${v.data}&salvo=1`);
}

export async function excluirEncontro(form: FormData) {
  await exigirModulo('frequencia', 'ADMIN');
  await db.delete(encontros).where(eq(encontros.id, Number(form.get('id'))));
  redirect('/frequencia/chamada?excluido=1');
}
