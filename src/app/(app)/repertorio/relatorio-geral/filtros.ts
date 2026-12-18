import { dataValida, hojeISO, somarMeses } from '@/lib/datas';

export const PERIODOS = [
  { v: 'ano', r: 'Este ano' },
  { v: '3m', r: 'Últimos 3 meses' },
  { v: '12m', r: 'Últimos 12 meses' },
  { v: 'tudo', r: 'Todo o histórico' },
];

type SP = Record<string, string | string[] | undefined>;
const s = (v: SP[string]) => (typeof v === 'string' ? v.trim() : '');

export function lerFiltros(sp: SP) {
  const periodo = ['ano', '3m', '12m', 'tudo'].includes(s(sp.periodo)) ? s(sp.periodo) : 'ano';
  const hoje = hojeISO();
  const intervalo =
    periodo === 'ano' ? { de: `${hoje.slice(0, 4)}-01-01`, ate: hoje }
    : periodo === '3m' ? { de: somarMeses(hoje, -3), ate: hoje }
    : periodo === '12m' ? { de: somarMeses(hoje, -12), ate: hoje }
    : {};
  const de = dataValida(s(sp.de)) ? s(sp.de) : undefined;
  const ate = dataValida(s(sp.ate)) ? s(sp.ate) : undefined;
  const tipo = ['DOMINGO', 'SANTA_CEIA', 'CONGRESSO', 'OUTRO'].includes(s(sp.tipo)) ? s(sp.tipo) : undefined;
  const musica = s(sp.musica).slice(0, 100) || undefined;
  const limite = Math.min(1000, Math.max(50, Number(s(sp.limite)) || 50));
  return { periodo, intervalo, historico: { de, ate, tipo, musica }, limite };
}
