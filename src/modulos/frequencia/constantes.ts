export const TIPOS = [
  { v: 'ENSAIO', r: 'Ensaio', plural: 'ensaios' },
  { v: 'CULTO', r: 'Culto', plural: 'cultos' },
  { v: 'EVENTO', r: 'Evento', plural: 'eventos' },
] as const;
export type TipoEncontro = (typeof TIPOS)[number]['v'];
export const rotuloTipo = (t: string) => TIPOS.find((x) => x.v === t)?.r ?? t;
export const ehTipo = (t: string): t is TipoEncontro => TIPOS.some((x) => x.v === t);

export const SITUACOES = [
  { v: 'PRESENTE', r: 'Presente', letra: 'P' },
  { v: 'FALTOU', r: 'Faltou', letra: 'F' },
  { v: 'JUSTIFICOU', r: 'Justificou', letra: 'J' },
] as const;
export type SituacaoPresenca = (typeof SITUACOES)[number]['v'];
export const ehSituacao = (s: string): s is SituacaoPresenca => SITUACOES.some((x) => x.v === s);

export const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const MESES_LONGOS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/** "82%" ou "—" quando não há registros. */
export const pct = (taxa: number | null) => (taxa === null ? '—' : `${Math.round(taxa * 100)}%`);
