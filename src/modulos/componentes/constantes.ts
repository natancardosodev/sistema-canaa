// Listas do cadastro de componentes. Sem 'server-only': o formulário (cliente) também usa.

/** Instrumentos da ficha de cadastro, agrupados por naipe (a ordem aqui é a ordem na tela). */
export const NAIPES = [
  { naipe: 'Madeiras', instrumentos: ['Flauta Transversal', 'Clarinete', 'Saxofone Alto', 'Saxofone Tenor'] },
  { naipe: 'Metais', instrumentos: ['Trompete', 'Flugelhorn', 'Trombone', 'Bombardino/Eufônio'] },
  { naipe: 'Cordas', instrumentos: ['Violino', 'Violão', 'Guitarra', 'Baixo Elétrico'] },
  { naipe: 'Teclas', instrumentos: ['Teclado'] },
  { naipe: 'Percussão', instrumentos: ['Bateria', 'Caixa', 'Pratos e Pandeirola', 'Bombo'] },
  { naipe: 'Regência', instrumentos: ['Regência'] },
] as const;

export const INSTRUMENTOS: string[] = NAIPES.flatMap((n) => [...n.instrumentos]);

export function naipeDe(instrumento: string) {
  return NAIPES.find((n) => (n.instrumentos as readonly string[]).includes(instrumento))?.naipe ?? 'Outros';
}

export const SITUACOES = [
  { valor: 'INTEGRANTE', rotulo: 'Integrante', plural: 'Integrantes' },
  { valor: 'ALUNO', rotulo: 'Aluno', plural: 'Alunos' },
  { valor: 'MAESTRO', rotulo: 'Maestro', plural: 'Maestros' },
  { valor: 'AFASTADO', rotulo: 'Afastado', plural: 'Afastados' },
] as const;

export type Situacao = (typeof SITUACOES)[number]['valor'];

export function rotuloSituacao(s: string) {
  return SITUACOES.find((x) => x.valor === s)?.rotulo ?? s;
}

export const CAMISAS = ['PP', 'P', 'M', 'G', 'GG', 'G1', 'G2', 'G3'];

/** Idade em anos completos numa data (AAAA-MM-DD). */
export function idade(nascimento: string | null, hoje: string) {
  if (!nascimento) return null;
  const [a, m, d] = nascimento.split('-').map(Number);
  const [ha, hm, hd] = hoje.split('-').map(Number);
  return ha - a - (hm < m || (hm === m && hd < d) ? 1 : 0);
}

/** (83) 98846-9870 → (83) 9····-9870 */
export function mascararTelefone(t: string | null) {
  if (!t) return '';
  const d = t.replace(/\D/g, '');
  if (d.length < 8) return '····';
  return `${d.length >= 10 ? `(${d.slice(0, 2)}) ` : ''}${d.slice(d.length >= 10 ? 2 : 0, d.length >= 10 ? 3 : 1)}····-${d.slice(-4)}`;
}
