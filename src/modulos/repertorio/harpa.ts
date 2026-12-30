// Listas das Músicas da Harpa Cristã. Sem 'server-only': o formulário (cliente) também usa.

export const ESTILOS = [
  { valor: 'JOVEM', rotulo: 'Jovem' },
  { valor: 'GERAL', rotulo: 'Geral' },
  { valor: 'CRIANCAS', rotulo: 'Crianças' },
  { valor: 'OUTRO', rotulo: 'Outro' },
] as const;

export type Estilo = (typeof ESTILOS)[number]['valor'];

export function rotuloEstilo(estilo: string | null, outro?: string | null) {
  if (!estilo) return null;
  if (estilo === 'OUTRO') return outro || 'Outro';
  return ESTILOS.find((e) => e.valor === estilo)?.rotulo ?? estilo;
}

/** Cantores que podem ser sugeridos. Quem não está aqui entra em "Outro", em texto livre. */
export const CANTORES = ['Pr. Mário', 'Metuzael', 'Adrielly', 'Marjorie', 'Gabriela'] as const;

const NOTAS: [string, string][] = [
  ['C', 'Dó'], ['Db', 'Ré♭'], ['D', 'Ré'], ['Eb', 'Mi♭'], ['E', 'Mi'], ['F', 'Fá'],
  ['F#', 'Fá♯'], ['G', 'Sol'], ['Ab', 'Lá♭'], ['A', 'Lá'], ['Bb', 'Si♭'], ['B', 'Si'],
];
const MENORES: [string, string][] = [
  ['Cm', 'Dó'], ['C#m', 'Dó♯'], ['Dm', 'Ré'], ['Ebm', 'Mi♭'], ['Em', 'Mi'], ['Fm', 'Fá'],
  ['F#m', 'Fá♯'], ['Gm', 'Sol'], ['G#m', 'Sol♯'], ['Am', 'Lá'], ['Bbm', 'Si♭'], ['Bm', 'Si'],
];

/** Tons em cifra, com o nome por extenso. */
export const TONALIDADES = [
  ...NOTAS.map(([v, n]) => ({ valor: v, rotulo: `${v.replace('b', '♭').replace('#', '♯')} · ${n} maior`, grupo: 'Maiores' })),
  ...MENORES.map(([v, n]) => ({ valor: v, rotulo: `${v.replace(/b(?=m)/, '♭').replace('#', '♯')} · ${n} menor`, grupo: 'Menores' })),
];

export function rotuloTom(tom: string | null) {
  return tom ? tom.replace(/b(?=m?$)/, '♭').replace('#', '♯') : null;
}

/** Os hinos da Harpa Cristã vão de 1 a 640. */
export const HARPA_MAX = 640;
