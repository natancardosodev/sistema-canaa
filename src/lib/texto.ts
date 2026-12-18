/** minúsculas, sem acentos e sem pontuação, para comparar nomes. */
export function normalizar(s: string) {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\(.*?\)/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** minúsculas e sem acentos, mantendo tudo (inclusive "(HC 545)"), para buscas. */
export function simplificar(s: string) {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

export const TIPOS_CULTO = [
  { valor: 'DOMINGO', rotulo: 'Domingo' },
  { valor: 'SANTA_CEIA', rotulo: 'Santa Ceia' },
  { valor: 'CONGRESSO', rotulo: 'Congresso' },
  { valor: 'OUTRO', rotulo: 'Outro' },
] as const;

export function rotuloCulto(tipo: string, outro?: string | null) {
  if (tipo === 'OUTRO') return outro?.trim() || 'Outro';
  return TIPOS_CULTO.find((t) => t.valor === tipo)?.rotulo ?? tipo;
}
