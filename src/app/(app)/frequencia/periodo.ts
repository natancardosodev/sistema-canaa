import { dataValida, hojeISO, somarMeses } from '@/lib/datas';
import { ehTipo, type TipoEncontro } from '@/modulos/frequencia/constantes';

export const PERIODOS = [
  { valor: 'ano', rotulo: 'Este ano' },
  { valor: '3m', rotulo: 'Últimos 3 meses' },
  { valor: 'mes', rotulo: 'Este mês' },
  { valor: '12m', rotulo: 'Últimos 12 meses' },
  { valor: 'personalizado', rotulo: 'Personalizado' },
];

type SP = Record<string, string | string[] | undefined>;
export const str = (v: SP[string]) => (Array.isArray(v) ? v[0] : v)?.trim() ?? '';

function menosUmDia(iso: string) {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d - 1)).toISOString().slice(0, 10);
}
function diasEntre(de: string, ate: string) {
  const t = (s: string) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  return Math.round((t(ate) - t(de)) / 86_400_000);
}
function somarDias(iso: string, n: number) {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + n)).toISOString().slice(0, 10);
}

/** Período escolhido e o período anterior equivalente, para comparar. */
export function lerPeriodo(sp: SP) {
  const hoje = hojeISO();
  let periodo = PERIODOS.some((p) => p.valor === str(sp.periodo)) ? str(sp.periodo) : 'ano';
  let de: string;
  let ate = hoje;
  let anterior: { de: string; ate: string; rotulo: string };
  if (periodo === 'personalizado' && dataValida(str(sp.de)) && dataValida(str(sp.ate)) && str(sp.de) <= str(sp.ate)) {
    de = str(sp.de);
    ate = str(sp.ate);
    const n = diasEntre(de, ate);
    anterior = { de: somarDias(de, -n - 1), ate: menosUmDia(de), rotulo: 'o período anterior' };
  } else if (periodo === 'mes') {
    de = `${hoje.slice(0, 7)}-01`;
    const deAnt = somarMeses(de, -1);
    anterior = { de: deAnt, ate: somarDias(deAnt, diasEntre(de, hoje)), rotulo: 'o mesmo trecho do mês passado' };
  } else if (periodo === '3m' || periodo === '12m') {
    const meses = periodo === '3m' ? 3 : 12;
    de = somarMeses(hoje, -meses);
    anterior = { de: somarMeses(de, -meses), ate: menosUmDia(de), rotulo: `os ${meses} meses anteriores` };
  } else {
    periodo = 'ano'; // também quando "Personalizado" veio sem datas válidas
    de = `${hoje.slice(0, 4)}-01-01`;
    const anoPassado = String(Number(hoje.slice(0, 4)) - 1);
    anterior = { de: `${anoPassado}-01-01`, ate: `${anoPassado}${hoje.slice(4)}`, rotulo: `${anoPassado} até a mesma data` };
  }
  const tipo: TipoEncontro | undefined = ehTipo(str(sp.tipo)) ? (str(sp.tipo) as TipoEncontro) : undefined;
  return { periodo, de, ate, anterior, tipo };
}

/** Diferença de taxas em pontos percentuais, com seta. */
export function variacao(atual: number | null, antes: number | null) {
  if (atual === null || antes === null) return null;
  const pp = Math.round((atual - antes) * 100);
  return pp === 0 ? 'Igual' : `${pp > 0 ? '▲' : '▼'} ${Math.abs(pp)} p.p.`;
}
