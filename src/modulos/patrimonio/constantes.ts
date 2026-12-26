import type { AcaoMovimentacao, Categoria, CondicaoItem, SituacaoItem } from './schema';

export const CATEGORIAS: { v: Categoria; r: string; plural: string; letra: string; digitos: number; dica: string }[] = [
  { v: 'INSTRUMENTO', r: 'Instrumento', plural: 'Instrumentos', letra: 'I', digitos: 4, dica: 'Flauta, clarinete, sax, trompete, percussão…' },
  { v: 'ESTANTE', r: 'Estante', plural: 'Estantes', letra: 'E', digitos: 3, dica: 'Estante de partitura' },
  { v: 'PASTA', r: 'Pasta', plural: 'Pastas', letra: 'P', digitos: 3, dica: 'Pasta de partituras de um naipe' },
  { v: 'FERRAMENTA', r: 'Ferramenta', plural: 'Ferramentas', letra: 'F', digitos: 3, dica: 'Chaves, kits de manutenção…' },
  { v: 'EQUIPAMENTO', r: 'Equipamento', plural: 'Equipamentos', letra: 'Q', digitos: 3, dica: 'Cabos, cubo, microfone, impressora, ventilador…' },
];
export const categoria = (v: string) => CATEGORIAS.find((c) => c.v === v);
export const ehCategoria = (v: string): v is Categoria => CATEGORIAS.some((c) => c.v === v);

/** I + 14 → I0014. */
export function formatarCodigo(cat: Categoria, n: number) {
  const c = categoria(cat)!;
  return c.letra + String(n).padStart(c.digitos, '0');
}

/** Normaliza o que foi digitado no código: "i14" → "I0014" quando a letra é conhecida. */
export function normalizarCodigo(cat: Categoria, texto: string) {
  const t = texto.trim().toUpperCase().replace(/\s+/g, '');
  const c = categoria(cat)!;
  const m = t.match(/^([A-Z]?)(\d+)$/);
  if (m && (!m[1] || m[1] === c.letra)) return formatarCodigo(cat, Number(m[2]));
  return t;
}

export const SITUACOES: { v: SituacaoItem; r: string; classe: string }[] = [
  { v: 'EM_USO', r: 'Em uso', classe: 'bg-brand-soft text-brand-ink' },
  { v: 'DISPONIVEL', r: 'Disponível', classe: 'bg-ok-soft text-ok' },
  { v: 'EM_CONSERTO', r: 'Em conserto', classe: 'bg-warn-soft text-warn' },
  { v: 'AGUARDANDO_DEVOLUCAO', r: 'Aguardando devolução', classe: 'bg-warn-soft text-warn' },
  { v: 'BAIXADO', r: 'Baixado', classe: 'bg-subtle text-muted' },
];
export const rotuloSituacao = (v: string) => SITUACOES.find((s) => s.v === v)?.r ?? v;
export const ehSituacao = (v: string): v is SituacaoItem => SITUACOES.some((s) => s.v === v);

export const CONDICOES: { v: CondicaoItem; r: string }[] = [
  { v: 'BOM', r: 'Bom' },
  { v: 'PRECISA_CONSERTO', r: 'Precisa de conserto' },
  { v: 'SEM_CONDICOES', r: 'Sem condições de uso' },
];
export const rotuloCondicao = (v: string) => CONDICOES.find((s) => s.v === v)?.r ?? v;
export const ehCondicao = (v: string): v is CondicaoItem => CONDICOES.some((s) => s.v === v);

export type EfeitoMovimentacao = {
  /** Precisa dizer qual componente recebe ou entrega. */
  pedeComponente: 'obrigatorio' | 'opcional';
  /** Quem fica responsável depois: o componente da movimentação, a banda, ou não muda. */
  responsavel: 'componente' | 'banda' | 'mantem';
  /** Situação depois. "volta" é Em uso se alguém está com o item, senão Disponível. */
  situacao: SituacaoItem | 'volta';
  /** Pergunta se a condição passou a ser Bom. */
  perguntaCondicao?: boolean;
};

export const ACOES: { v: AcaoMovimentacao; r: string; dica: string; efeito: EfeitoMovimentacao }[] = [
  { v: 'PRIMEIRO_RECEBIMENTO', r: '1º recebimento', dica: 'O componente recebe o item pela primeira vez e passa a ser o responsável.', efeito: { pedeComponente: 'obrigatorio', responsavel: 'componente', situacao: 'EM_USO' } },
  { v: 'SUBSTITUICAO_TEMP_DEFEITO', r: 'Substituição temporária por defeito de outro', dica: 'O componente usa este item enquanto o dele está com defeito.', efeito: { pedeComponente: 'obrigatorio', responsavel: 'componente', situacao: 'EM_USO' } },
  { v: 'SUBSTITUICAO_TEMP_CONSERTO', r: 'Substituição temporária por conserto de outro', dica: 'O componente usa este item enquanto o dele está no conserto.', efeito: { pedeComponente: 'obrigatorio', responsavel: 'componente', situacao: 'EM_USO' } },
  { v: 'ENTREGA_CONSERTO', r: 'Entrega para conserto', dica: 'O item vai para o conserto. A situação passa a Em conserto.', efeito: { pedeComponente: 'opcional', responsavel: 'mantem', situacao: 'EM_CONSERTO' } },
  { v: 'RETORNO_CONSERTO', r: 'Retorno do conserto', dica: 'O item volta do conserto: fica Em uso se alguém está com ele, senão Disponível.', efeito: { pedeComponente: 'opcional', responsavel: 'mantem', situacao: 'volta', perguntaCondicao: true } },
  { v: 'SUBSTITUICAO_PERMANENTE', r: 'Substituição permanente', dica: 'O item passa de vez para o componente, que vira o responsável.', efeito: { pedeComponente: 'obrigatorio', responsavel: 'componente', situacao: 'EM_USO' } },
  { v: 'DEVOLUCAO_PERMANENTE', r: 'Devolução permanente', dica: 'O componente devolve o item. Ele volta para a banda e fica Disponível.', efeito: { pedeComponente: 'opcional', responsavel: 'banda', situacao: 'DISPONIVEL' } },
];
export const acao = (v: string) => ACOES.find((a) => a.v === v);
export const rotuloAcao = (v: string) => acao(v)?.r ?? v;

/** Precisa de conserto e ainda não foi para o conserto (nem foi baixado). */
export const precisaConserto = (i: { condicao: string; situacao: string }) => i.condicao !== 'BOM' && i.situacao !== 'EM_CONSERTO' && i.situacao !== 'BAIXADO';

export function descreverItem(i: { titulo: string; marca?: string | null; modelo?: string | null }) {
  return [i.titulo, i.marca, i.modelo].filter(Boolean).join(' ');
}
