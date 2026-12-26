'use server';

import { and, desc, eq, gt, inArray } from 'drizzle-orm';
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { componentes, db, itens, movimentacoes, pastaComponentes } from '@/db';
import { exigirModulo } from '@/core/auth';
import { auditar } from '@/core/auditoria';
import { dentroDoLimite } from '@/core/limite';
import { br, dataValida, hojeISO } from '@/lib/datas';
import type { Estado } from '@/lib/estado';
import { ACOES, CATEGORIAS, CONDICOES, SITUACOES, acao as buscarAcao, descreverItem, normalizarCodigo, rotuloAcao } from '../constantes';

const LIMITE = 'Muitas alterações seguidas. Aguarde um pouco.';
const texto = (max = 200) =>
  z
    .string()
    .trim()
    .max(max, `Use no máximo ${max} caracteres`)
    .transform((v) => v || null);
const idOpcional = z
  .string()
  .trim()
  .transform((v) => (v ? Number(v) : null))
  .refine((v) => v === null || (Number.isInteger(v) && v > 0), 'Opção inválida');

function ehDuplicado(e: unknown): boolean {
  if (typeof e !== 'object' || e === null) return false;
  if ('code' in e && (e as { code?: string }).code === '23505') return true;
  return ehDuplicado((e as { cause?: unknown }).cause);
}

function erros(issues: z.core.$ZodIssue[]) {
  const r: Record<string, string> = {};
  for (const i of issues) r[String(i.path[0])] ??= i.message;
  return r;
}

const EsquemaItem = z.object({
  categoria: z.enum(CATEGORIAS.map((c) => c.v) as [string, ...string[]], { message: 'Escolha a categoria' }),
  codigo: z.string().trim().min(1, 'Informe o código').max(12, 'Código muito longo'),
  titulo: z.string().trim().min(1, 'Informe o que é o item').max(120, 'Use no máximo 120 caracteres'),
  marca: texto(80),
  modelo: texto(80),
  referencia: texto(80),
  situacao: z.enum(SITUACOES.map((s) => s.v) as [string, ...string[]], { message: 'Escolha a situação' }),
  condicao: z.enum(CONDICOES.map((s) => s.v) as [string, ...string[]], { message: 'Escolha a condição' }),
  defeitos: texto(1000),
  responsavelId: idOpcional,
  sigla: texto(20),
  estanteId: idOpcional,
  usuarios: z.array(z.number().int().positive()).max(60),
  acessorios: texto(500),
  observacoes: texto(2000),
});

export async function salvarItem(_: Estado, form: FormData): Promise<Estado> {
  const u = await exigirModulo('patrimonio', 'EDITOR');
  if (!(await dentroDoLimite('escrita', 120, 10 * 60_000))) return { erro: LIMITE };
  const id = Number(form.get('id')) || 0;
  const s = (k: string) => String(form.get(k) ?? '');
  const r = EsquemaItem.safeParse({
    categoria: s('categoria'),
    codigo: s('codigo'),
    titulo: s('titulo'),
    marca: s('marca'),
    modelo: s('modelo'),
    referencia: s('referencia'),
    situacao: s('situacao'),
    condicao: s('condicao'),
    defeitos: s('defeitos'),
    responsavelId: s('responsavelId'),
    sigla: s('sigla'),
    estanteId: s('estanteId'),
    usuarios: form.getAll('usuarios').map(Number),
    acessorios: s('acessorios'),
    observacoes: s('observacoes'),
  });
  if (!r.success) return { erros: erros(r.error.issues), erro: 'Confira os campos marcados.' };
  const v = r.data;
  const categoria = v.categoria as (typeof CATEGORIAS)[number]['v'];
  const codigo = normalizarCodigo(categoria, v.codigo);
  if (v.condicao !== 'BOM' && !v.defeitos) return { erros: { defeitos: 'Descreva o defeito para quem for consertar' }, erro: 'Confira os campos marcados.' };
  const ehPasta = categoria === 'PASTA';
  const hoje = hojeISO();

  let salvo: { id: number } | null = null;
  try {
    salvo = await db.transaction(async (tx) => {
      const [antes] = id ? await tx.select().from(itens).where(eq(itens.id, id)) : [];
      if (id && !antes) return null;
      const dados = {
        categoria,
        codigo,
        titulo: v.titulo,
        marca: v.marca,
        modelo: v.modelo,
        referencia: v.referencia,
        situacao: v.situacao as (typeof SITUACOES)[number]['v'],
        condicao: v.condicao as (typeof CONDICOES)[number]['v'],
        defeitos: v.defeitos,
        responsavelId: v.responsavelId,
        sigla: ehPasta ? v.sigla : null,
        estanteId: ehPasta && v.estanteId !== id ? v.estanteId : null,
        acessorios: v.acessorios,
        observacoes: v.observacoes,
        situacaoDesde: !antes || antes.situacao !== v.situacao ? hoje : antes.situacaoDesde,
        condicaoDesde: !antes || antes.condicao !== v.condicao ? hoje : antes.condicaoDesde,
        atualizadoEm: new Date(),
      };
      const [linha] = antes
        ? await tx.update(itens).set(dados).where(eq(itens.id, id)).returning({ id: itens.id })
        : await tx.insert(itens).values(dados).returning({ id: itens.id });
      await tx.delete(pastaComponentes).where(eq(pastaComponentes.itemId, linha.id));
      const usuarios = ehPasta ? [...new Set(v.usuarios)] : [];
      if (usuarios.length) {
        const validos = await tx.select({ id: componentes.id }).from(componentes).where(inArray(componentes.id, usuarios));
        if (validos.length) await tx.insert(pastaComponentes).values(validos.map((c) => ({ itemId: linha.id, componenteId: c.id })));
      }
      await auditar(u, { modulo: 'patrimonio', acao: antes ? 'EDITOU' : 'CRIOU', entidade: 'Item', registroId: linha.id, descricao: `${codigo} · ${descreverItem(v)}`, link: `/patrimonio/itens/${linha.id}` }, tx);
      return linha;
    });
  } catch (e) {
    if (ehDuplicado(e)) return { erros: { codigo: `O código ${codigo} já está em uso` }, erro: 'Confira os campos marcados.' };
    throw e;
  }
  if (!salvo) return { erro: 'Este item não existe mais.' };
  redirect(`/patrimonio/itens?salvo=${encodeURIComponent(codigo)}`);
}

/** Excluir apaga também o histórico de movimentações do item. Para itens vendidos ou perdidos, prefira a situação Baixado. */
export async function excluirItem(form: FormData) {
  const u = await exigirModulo('patrimonio', 'ADMIN');
  const id = Number(form.get('id'));
  if (!Number.isInteger(id)) return;
  const [it] = await db.delete(itens).where(eq(itens.id, id)).returning({ codigo: itens.codigo, titulo: itens.titulo, marca: itens.marca, modelo: itens.modelo });
  if (it) await auditar(u, { modulo: 'patrimonio', acao: 'EXCLUIU', entidade: 'Item', registroId: id, descricao: `${it.codigo} · ${descreverItem(it)} (com o histórico de movimentações)` });
  redirect('/patrimonio/itens?excluido=1');
}

const EsquemaMov = z.object({
  itemId: z.coerce.number({ message: 'Escolha o item' }).int().positive('Escolha o item'),
  acao: z.enum(ACOES.map((a) => a.v) as [string, ...string[]], { message: 'Escolha a ação' }),
  data: z
    .string()
    .trim()
    .refine((v) => dataValida(v) && v >= '2000-01-01', 'Informe a data')
    .refine((v) => v <= hojeISO(), 'A data não pode ser no futuro'),
  componenteId: idOpcional,
  observacoes: texto(1000),
  ficouBom: z.boolean(),
});

export async function registrarMovimentacao(_: Estado, form: FormData): Promise<Estado> {
  const u = await exigirModulo('patrimonio', 'EDITOR');
  if (!(await dentroDoLimite('escrita', 120, 10 * 60_000))) return { erro: LIMITE };
  const s = (k: string) => String(form.get(k) ?? '');
  const r = EsquemaMov.safeParse({ itemId: s('itemId') || undefined, acao: s('acao'), data: s('data'), componenteId: s('componenteId'), observacoes: s('observacoes'), ficouBom: s('ficouBom') === 'on' });
  if (!r.success) return { erros: erros(r.error.issues), erro: 'Confira os campos marcados.' };
  const v = r.data;
  const a = buscarAcao(v.acao)!;
  if (a.efeito.pedeComponente === 'obrigatorio' && !v.componenteId) return { erros: { componenteId: 'Escolha quem recebe o item' }, erro: 'Confira os campos marcados.' };

  const res = await db.transaction(async (tx) => {
    const [item] = await tx.select().from(itens).where(eq(itens.id, v.itemId));
    if (!item) return null;
    const [comp] = v.componenteId ? await tx.select({ id: componentes.id, nome: componentes.nome, nomeCurto: componentes.nomeCurto }).from(componentes).where(eq(componentes.id, v.componenteId)) : [];
    if (v.componenteId && !comp) return null;

    await tx.insert(movimentacoes).values({ itemId: item.id, acao: a.v, data: v.data, componenteId: comp?.id ?? null, registradoPor: u.id, registradoNome: u.nome || u.email, observacoes: v.observacoes });

    // Uma movimentação com data anterior a outra já registrada entra no histórico, mas não muda o item.
    const [maisNova] = await tx
      .select({ id: movimentacoes.id })
      .from(movimentacoes)
      .where(and(eq(movimentacoes.itemId, item.id), gt(movimentacoes.data, v.data)))
      .orderBy(desc(movimentacoes.data))
      .limit(1);
    let mudou = '';
    if (!maisNova) {
      const responsavelId = a.efeito.responsavel === 'componente' ? comp!.id : a.efeito.responsavel === 'banda' ? null : item.responsavelId;
      const situacao = a.efeito.situacao === 'volta' ? (responsavelId ? 'EM_USO' : 'DISPONIVEL') : a.efeito.situacao;
      const ficouBom = a.efeito.perguntaCondicao && v.ficouBom;
      await tx
        .update(itens)
        .set({
          responsavelId,
          situacao,
          situacaoDesde: situacao !== item.situacao ? v.data : item.situacaoDesde,
          ...(ficouBom && { condicao: 'BOM' as const, condicaoDesde: v.data, defeitos: null }),
          atualizadoEm: new Date(),
        })
        .where(eq(itens.id, item.id));
      mudou = 'atualizado';
    }
    const quem = comp ? ` · ${comp.nomeCurto || comp.nome}` : '';
    await auditar(
      u,
      { modulo: 'patrimonio', acao: 'CRIOU', entidade: 'Movimentação', registroId: item.id, descricao: `${item.codigo} · ${descreverItem(item)}: ${rotuloAcao(a.v)} em ${br(v.data)}${quem}`, link: `/patrimonio/itens/${item.id}` },
      tx,
    );
    return { item, mudou };
  });
  if (!res) return { erro: 'O item ou o componente não existe mais. Abra a tela de novo.' };
  refresh();
  return {
    ok: true,
    msg: `Movimentação registrada: ${rotuloAcao(a.v).toLowerCase()} de ${res.item.codigo}.${res.mudou ? '' : ' Já havia uma movimentação mais recente, então a situação do item não mudou.'}`,
    versao: Date.now(),
    data: String(res.item.id),
  };
}

/** Apaga só o registro da movimentação. A situação e o responsável do item não voltam atrás. */
export async function excluirMovimentacao(form: FormData) {
  const u = await exigirModulo('patrimonio', 'ADMIN');
  const id = Number(form.get('id'));
  const voltar = String(form.get('voltar') ?? '');
  if (!Number.isInteger(id)) return;
  const [mv] = await db.delete(movimentacoes).where(eq(movimentacoes.id, id)).returning({ itemId: movimentacoes.itemId, acao: movimentacoes.acao, data: movimentacoes.data });
  if (mv) {
    const [it] = await db.select({ codigo: itens.codigo }).from(itens).where(eq(itens.id, mv.itemId));
    await auditar(u, { modulo: 'patrimonio', acao: 'EXCLUIU', entidade: 'Movimentação', registroId: mv.itemId, descricao: `${it?.codigo ?? 'Item'}: ${rotuloAcao(mv.acao)} de ${br(mv.data)}`, link: `/patrimonio/itens/${mv.itemId}` });
  }
  redirect(voltar.startsWith('/patrimonio/') ? voltar : '/patrimonio/movimentacoes');
}

