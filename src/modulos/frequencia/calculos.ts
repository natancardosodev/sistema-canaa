// Contas da frequência sobre registros já carregados (o volume é pequeno: dezenas de encontros por ano).
import type { SituacaoPresenca, TipoEncontro } from './constantes';

export type Registro = {
  encontroId: number;
  data: string;
  tipo: TipoEncontro;
  componenteId: number;
  nome: string;
  situacao: SituacaoPresenca;
  observacao: string | null;
};

export type Contagem = { P: number; F: number; J: number; total: number; taxa: number | null };

const LETRA = { PRESENTE: 'P', FALTOU: 'F', JUSTIFICOU: 'J' } as const;

export function contar(rs: Registro[]): Contagem {
  const c = { P: 0, F: 0, J: 0 };
  for (const r of rs) c[LETRA[r.situacao]]++;
  const total = c.P + c.F + c.J;
  return { ...c, total, taxa: total ? c.P / total : null };
}

function agrupar<K>(rs: Registro[], chave: (r: Registro) => K) {
  const m = new Map<K, Registro[]>();
  for (const r of rs) {
    const k = chave(r);
    const l = m.get(k);
    if (l) l.push(r);
    else m.set(k, [r]);
  }
  return m;
}

/** Meses entre de e ate (AAAA-MM), mesmo os sem registro. */
export function mesesDoPeriodo(de: string, ate: string) {
  const out: string[] = [];
  let [a, m] = de.slice(0, 7).split('-').map(Number);
  const fim = ate.slice(0, 7);
  for (let i = 0; i < 120; i++) {
    const k = `${a}-${String(m).padStart(2, '0')}`;
    out.push(k);
    if (k >= fim) break;
    m++;
    if (m > 12) {
      m = 1;
      a++;
    }
  }
  return out;
}

export function porMes(rs: Registro[], meses: string[]) {
  const g = agrupar(rs, (r) => r.data.slice(0, 7));
  return meses.map((mes) => ({ mes, ...contar(g.get(mes) ?? []) }));
}

export function porTipo(rs: Registro[]) {
  const g = agrupar(rs, (r) => r.tipo);
  return (['ENSAIO', 'CULTO', 'EVENTO'] as const).map((tipo) => {
    const l = g.get(tipo) ?? [];
    return { tipo, encontros: new Set(l.map((r) => r.encontroId)).size, ...contar(l) };
  });
}

export function porPessoa(rs: Registro[]) {
  return [...agrupar(rs, (r) => r.componenteId)].map(([id, l]) => ({ id, nome: l[0].nome, ...contar(l) }));
}

export function porEncontro(rs: Registro[]) {
  return [...agrupar(rs, (r) => r.encontroId)].map(([id, l]) => ({ id, data: l[0].data, tipo: l[0].tipo, ...contar(l) }));
}

/** Presenças seguidas a partir do encontro mais recente e a data da última falta (sem justificativa). */
export function sequencia(rsDaPessoa: Registro[]) {
  const ordem = [...rsDaPessoa].sort((a, b) => b.data.localeCompare(a.data));
  let seguidas = 0;
  for (const r of ordem) {
    if (r.situacao !== 'PRESENTE') break;
    seguidas++;
  }
  return { seguidas, ultimaFalta: ordem.find((r) => r.situacao === 'FALTOU')?.data ?? null };
}
