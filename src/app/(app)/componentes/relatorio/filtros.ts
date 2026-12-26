import type { Filtros } from '@/modulos/componentes/dados';

type SP = Record<string, string | string[] | undefined>;
const str = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

/** Filtros do relatório a partir da URL (também usados na exportação). */
export function lerFiltros(sp: SP): Filtros {
  const ano = Number(str(sp.ano));
  return {
    grupo: str(sp.grupo) || 'ativos',
    instrumento: str(sp.instrumento) || undefined,
    faixa: str(sp.faixa) || undefined,
    anoEntrada: Number.isInteger(ano) && ano > 1900 ? ano : undefined,
    igreja: str(sp.igreja) === '1' || undefined,
  };
}

export function paramsDe(f: Filtros) {
  const p = new URLSearchParams();
  if (f.grupo && f.grupo !== 'ativos') p.set('grupo', f.grupo);
  if (f.instrumento) p.set('instrumento', f.instrumento);
  if (f.faixa) p.set('faixa', f.faixa);
  if (f.anoEntrada) p.set('ano', String(f.anoEntrada));
  if (f.igreja) p.set('igreja', '1');
  return p;
}
