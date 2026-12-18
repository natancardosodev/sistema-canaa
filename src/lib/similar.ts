import { normalizar } from './texto';

function distancia(a: string, b: string) {
  const m = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) m[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return m[a.length][b.length];
}

/** Procura no catálogo um nome igual ou muito parecido (ignora acentos, maiúsculas e "(HC 123)"). */
export function nomeParecido<T extends { nome: string }>(nome: string, lista: T[], ignorarId?: number) {
  const alvo = normalizar(nome);
  if (alvo.length < 3) return null;
  let melhor: T | null = null;
  let menor = Infinity;
  for (const item of lista) {
    if ('id' in item && item.id === ignorarId) continue;
    const n = normalizar(item.nome);
    const d = n === alvo ? 0 : distancia(n, alvo);
    const limite = alvo.length >= 8 ? 2 : alvo.length >= 5 ? 1 : 0;
    if (d <= limite && d < menor) {
      menor = d;
      melhor = item;
    }
  }
  return melhor;
}
