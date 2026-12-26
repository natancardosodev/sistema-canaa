// Modelos do cartaz de aniversário da Banda Filarmônica Canaã.
// Vêm do projeto pictures-collage (configuração adcr/niver/banda-canaa), só com o que a banda usa.

export const CARTAZ = { largura: 1080, altura: 1920 } as const;

export const CORES = { primaria: '#7e0001', secundaria: '#2E2B2C', subtitulo: '#000000' } as const;

type Ponto = { x: number; y: number };

export type ModeloCartaz = {
  id: number;
  nome: string;
  moldura: string;
  posNome: Ponto;
  subtitulo: Ponto;
  data: Ponto;
  /** Largura máxima do nome antes de diminuir a letra. */
  larguraNome: number;
};

export const MODELOS: ModeloCartaz[] = [
  {
    id: 0,
    nome: 'Balões',
    moldura: '/cartaz/banda-canaa-0.png',
    posNome: { x: 540, y: 1500 },
    subtitulo: { x: 540, y: 1580 },
    data: { x: 540, y: 1817 },
    larguraNome: 780,
  },
  {
    id: 1,
    nome: 'Faixas',
    moldura: '/cartaz/banda-canaa-1.png',
    posNome: { x: 540, y: 1555 },
    subtitulo: { x: 540, y: 1475 },
    data: { x: 875, y: 1305 },
    larguraNome: 960,
  },
];
