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
