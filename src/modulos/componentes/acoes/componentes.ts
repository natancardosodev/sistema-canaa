'use server';

import { eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { refresh } from 'next/cache';
import { z } from 'zod';
import { componenteInstrumentos, componentes, db } from '@/db';
import { exigirModulo } from '@/core/auth';
import { auditar } from '@/core/auditoria';
import { dataValida, hojeISO } from '@/lib/datas';
import type { Estado } from '@/lib/estado';
import { INSTRUMENTOS, idade, rotuloSituacao } from '../constantes';

const texto = (max = 200) =>
  z
    .string()
    .trim()
    .max(max, `Use no máximo ${max} caracteres`)
    .transform((v) => v || null);

const data = z
  .string()
  .trim()
  .transform((v) => v || null)
  .refine((v) => v === null || (dataValida(v) && v <= hojeISO() && v >= '1900-01-01'), 'Data inválida');

function cpfValido(v: string) {
  const d = v.replace(/\D/g, '');
  if (d.length !== 11 || /^(\d)\1+$/.test(d)) return false;
  const dig = (n: number) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += Number(d[i]) * (n + 1 - i);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return dig(9) === Number(d[9]) && dig(10) === Number(d[10]);
}
const cpf = texto(20).refine((v) => v === null || cpfValido(v), 'CPF inválido');
const telefone = texto(30).refine((v) => v === null || v.replace(/\D/g, '').length >= 8, 'Telefone incompleto');

const Instrumento = z.object({
  instrumento: z.string().refine((v) => INSTRUMENTOS.includes(v), 'Instrumento desconhecido'),
  principal: z.boolean(),
  desde: z
    .string()
    .nullable()
    .transform((v) => v || null)
    .refine((v) => v === null || (dataValida(v) && v <= hojeISO()), 'Data inválida'),
});

const Esquema = z
  .object({
    nome: z.string().trim().min(3, 'Informe o nome completo').max(200, 'Nome muito longo'),
    nomeCurto: texto(60),
    nascimento: data,
    situacao: z.enum(['INTEGRANTE', 'ALUNO', 'MAESTRO', 'AFASTADO'], { message: 'Escolha a situação' }),
    entrada: data,
    entradaAno: z
      .string()
      .trim()
      .transform((v) => (v ? Number(v) : null))
      .refine((v) => v === null || (Number.isInteger(v) && v >= 1950 && v <= Number(hojeISO().slice(0, 4))), 'Ano inválido'),
    entradaSoAno: z.boolean(),
    camisa: texto(10),
    telefone1: telefone,
    telefone2: telefone,
    email: texto(200).refine((v) => v === null || z.string().email().safeParse(v).success, 'E-mail inválido'),
    cpf,
    rg: texto(40),
    endereco: texto(),
    complemento: texto(),
    bairro: texto(100),
    responsavelNome: texto(),
    responsavelTelefone: telefone,
    responsavelCpf: cpf,
    instrumentoDaIgreja: z.boolean(),
    instrumentoDescricao: texto(),
    observacoes: texto(2000),
    instrumentos: z.array(Instrumento).min(1, 'Escolha ao menos um instrumento'),
  })
  .superRefine((v, ctx) => {
    if (!v.telefone1 && !v.telefone2 && !v.responsavelTelefone) ctx.addIssue({ code: 'custom', path: ['telefone1'], message: 'Informe um telefone (do componente ou do responsável)' });
    const anos = idade(v.nascimento, hojeISO());
    if (anos !== null && anos < 18 && !v.responsavelNome) ctx.addIssue({ code: 'custom', path: ['responsavelNome'], message: 'Menor de idade: informe o responsável' });
    if (v.instrumentos.filter((i) => i.principal).length !== 1 && v.instrumentos.length) ctx.addIssue({ code: 'custom', path: ['instrumentos'], message: 'Marque um instrumento como principal' });
  });

function lerForm(form: FormData) {
  const s = (k: string) => String(form.get(k) ?? '');
  let instrumentos: unknown = [];
  try {
    instrumentos = JSON.parse(s('instrumentos') || '[]');
  } catch {}
  return {
    nome: s('nome'),
    nomeCurto: s('nomeCurto'),
    nascimento: s('nascimento'),
    situacao: s('situacao'),
    entrada: s('entrada'),
    entradaAno: s('entradaAno'),
    entradaSoAno: form.get('entradaSoAno') === 'on',
    camisa: s('camisa'),
    telefone1: s('telefone1'),
    telefone2: s('telefone2'),
    email: s('email'),
    cpf: s('cpf'),
    rg: s('rg'),
    endereco: s('endereco'),
    complemento: s('complemento'),
    bairro: s('bairro'),
    responsavelNome: s('responsavelNome'),
    responsavelTelefone: s('responsavelTelefone'),
    responsavelCpf: s('responsavelCpf'),
    instrumentoDaIgreja: form.get('instrumentoDaIgreja') === 'on',
    instrumentoDescricao: s('instrumentoDescricao'),
    observacoes: s('observacoes'),
    instrumentos,
  };
}

export async function salvarComponente(_: Estado, form: FormData): Promise<Estado> {
  const usuario = await exigirModulo('componentes', 'EDITOR');
  const id = Number(form.get('id')) || 0;
  const r = Esquema.safeParse(lerForm(form));
  if (!r.success) {
    const erros: Record<string, string> = {};
    for (const i of r.error.issues) erros[String(i.path[0])] ??= i.message;
    return { erros, erro: 'Confira os campos marcados.' };
  }
  const { instrumentos, entradaAno, ...v } = r.data;
  const entrada = v.entradaSoAno ? (entradaAno ? `${entradaAno}-01-01` : null) : v.entrada;
  const dados = { ...v, entrada, entradaSoAno: v.entradaSoAno && !!entradaAno, instrumentoDescricao: v.instrumentoDaIgreja ? v.instrumentoDescricao : null, atualizadoEm: new Date() };

  const salvoId = await db.transaction(async (tx) => {
    let cid = id;
    if (id) {
      const [u] = await tx.update(componentes).set(dados).where(eq(componentes.id, id)).returning({ id: componentes.id });
      if (!u) return null;
    } else {
      cid = (await tx.insert(componentes).values(dados).returning({ id: componentes.id }))[0].id;
    }
    await tx.delete(componenteInstrumentos).where(eq(componenteInstrumentos.componenteId, cid));
    await tx.insert(componenteInstrumentos).values(instrumentos.map((i) => ({ componenteId: cid, ...i })));
    await auditar(usuario, { modulo: 'componentes', acao: id ? 'EDITOU' : 'CRIOU', entidade: 'Componente', registroId: cid, descricao: v.nome, link: `/componentes/cadastro/${cid}` }, tx);
    return cid;
  });
  if (!salvoId) return { erro: 'Este componente não existe mais.' };
  redirect(`/componentes/cadastro?salvo=${encodeURIComponent(v.nomeCurto || v.nome.split(' ')[0])}`);
}

/** Afastar ou trazer de volta (volta como integrante, ou como estava indicado). */
export async function definirSituacao(id: number, situacao: string): Promise<{ ok: true } | { erro: string }> {
  const u = await exigirModulo('componentes', 'EDITOR');
  const s = z.enum(['INTEGRANTE', 'ALUNO', 'MAESTRO', 'AFASTADO']).safeParse(situacao);
  if (!s.success || !Number.isInteger(id)) return { erro: 'Opção inválida' };
  const [c] = await db.update(componentes).set({ situacao: s.data, atualizadoEm: new Date() }).where(eq(componentes.id, id)).returning({ nome: componentes.nome });
  if (c) await auditar(u, { modulo: 'componentes', acao: 'EDITOU', entidade: 'Componente', registroId: id, descricao: `${c.nome}: situação mudou para ${rotuloSituacao(s.data)}`, link: `/componentes/cadastro/${id}` });
  refresh();
  return { ok: true };
}

/** Excluir apaga também o histórico ligado ao componente: só o admin geral pode. */
export async function excluirComponente(form: FormData) {
  const u = await exigirModulo('componentes', 'ADMIN');
  const id = Number(form.get('id'));
  if (!Number.isInteger(id)) return;
  const [c] = await db.delete(componentes).where(eq(componentes.id, id)).returning({ nome: componentes.nome });
  if (c) await auditar(u, { modulo: 'componentes', acao: 'EXCLUIU', entidade: 'Componente', registroId: id, descricao: `${c.nome} (com instrumentos e histórico de frequência)` });
  redirect('/componentes/cadastro?excluido=1');
}
