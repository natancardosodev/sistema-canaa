// Quadros, colunas e prioridades das Tarefas (usado no servidor e nas telas).
import type { Coluna, Prioridade, Quadro } from './schema';

export type QuadroInfo = {
  slug: 'secretaria' | 'arquivistas' | 'maestros';
  valor: Quadro;
  /** Chave de acesso em Usuários e acessos. */
  modulo: 'tarefas-secretaria' | 'tarefas-arquivistas' | 'tarefas-maestros';
  nome: string;
};

export const QUADROS: QuadroInfo[] = [
  { slug: 'secretaria', valor: 'SECRETARIA', modulo: 'tarefas-secretaria', nome: 'Secretaria' },
  { slug: 'arquivistas', valor: 'ARQUIVISTAS', modulo: 'tarefas-arquivistas', nome: 'Arquivistas' },
  { slug: 'maestros', valor: 'MAESTROS', modulo: 'tarefas-maestros', nome: 'Maestros' },
];

export const quadroPorSlug = (slug: string) => QUADROS.find((q) => q.slug === slug);
export const quadroPorValor = (v: Quadro) => QUADROS.find((q) => q.valor === v)!;

export const COLUNAS: { valor: Coluna; nome: string; curto: string }[] = [
  { valor: 'A_FAZER', nome: 'A fazer', curto: 'A fazer' },
  { valor: 'FAZENDO', nome: 'Fazendo', curto: 'Fazendo' },
  { valor: 'ANALISE', nome: 'Para análise', curto: 'Análise' },
  { valor: 'CONCLUIDO', nome: 'Concluído', curto: 'Concluído' },
];
export const nomeColuna = (c: Coluna) => COLUNAS.find((x) => x.valor === c)!.nome;

export const PRIORIDADES: { valor: Prioridade; nome: string }[] = [
  { valor: 'BAIXA', nome: 'Baixa' },
  { valor: 'MEDIA', nome: 'Média' },
  { valor: 'ALTA', nome: 'Alta' },
];
export const nomePrioridade = (p: Prioridade) => PRIORIDADES.find((x) => x.valor === p)!.nome;

/** Dias sem atualização escrita para um card em aberto contar como "parado". */
export const DIAS_PARADA = 14;
/** A coluna Concluído mostra os cards concluídos nestes últimos dias. */
export const DIAS_CONCLUIDO = 30;
/** Minutos em que quem escreveu uma atualização ainda pode editá-la. */
export const MINUTOS_EDICAO = 15;

export const linkCard = (slug: string, id: number) => `/tarefas/${slug}/${id}`;

/** Responsável escolhido no formulário: "u:12" (usuário) ou "c:7" (componente). */
export type ChaveResponsavel = `u:${number}` | `c:${number}`;
