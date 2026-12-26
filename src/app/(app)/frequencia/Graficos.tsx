import type { Contagem } from '@/modulos/frequencia/calculos';
import { pct } from '@/modulos/frequencia/constantes';

// Paleta validada do sistema: Presente, Faltou e Justificou sempre nas mesmas cores, em qualquer gráfico.
export const SERIES = [
  { k: 'P', r: 'Presente', bg: 'bg-serie-1' },
  { k: 'F', r: 'Faltou', bg: 'bg-serie-2' },
  { k: 'J', r: 'Justificou', bg: 'bg-serie-3' },
] as const;

export function Legenda() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-2">
      {SERIES.map((s) => (
        <li key={s.k} className="flex items-center gap-1.5">
          <span aria-hidden="true" className={`size-3 rounded-sm ${s.bg}`} />
          {s.r}
        </li>
      ))}
    </ul>
  );
}

const resumo = (c: Contagem) =>
  c.total ? `${pct(c.taxa)} de presença · ${c.P} ${c.P === 1 ? 'presença' : 'presenças'}, ${c.F} ${c.F === 1 ? 'falta' : 'faltas'}, ${c.J} ${c.J === 1 ? 'justificativa' : 'justificativas'}` : 'Sem chamadas';

export type Coluna = Contagem & { rotulo: string; sub?: string; dica: string };

/** Colunas 100% empilhadas (presente embaixo), com a taxa de presença em cima de cada uma. */
export function ColunasEmpilhadas({ colunas, titulo }: { colunas: Coluna[]; titulo: string }) {
  return (
    <figure className="flex flex-col gap-3">
      <div className="flex items-end gap-1.5 overflow-x-auto pb-1 sm:gap-2.5" role="img" aria-label={`${titulo}. Detalhes na tabela abaixo.`}>
        {colunas.map((c) => (
          <div key={c.rotulo + (c.sub ?? '')} tabIndex={0} className="group relative flex min-w-9 flex-1 flex-col items-center gap-1.5 outline-none">
            <span className="text-xs font-semibold tabular-nums text-ink-2">{c.total ? pct(c.taxa) : '—'}</span>
            <div className="flex h-36 w-full max-w-12 flex-col-reverse gap-[2px] overflow-hidden rounded-t-[4px] bg-track group-focus-visible:ring-2 group-focus-visible:ring-link">
              {c.total > 0 &&
                SERIES.map((s) => {
                  const v = c[s.k];
                  return v > 0 ? <span key={s.k} className={`${s.bg} block w-full`} style={{ height: `${(v / c.total) * 100}%` }} /> : null;
                })}
            </div>
            <span className="text-xs text-muted">{c.rotulo}</span>
            {c.sub && <span className="-mt-1 text-[11px] text-muted">{c.sub}</span>}
            <span role="tooltip" className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden w-52 -translate-x-1/2 rounded-lg border border-line bg-surface p-2.5 text-xs leading-snug text-ink shadow-pop group-hover:block group-focus-visible:block">
              <strong className="block">{c.dica}</strong>
              {resumo(c)}
            </span>
          </div>
        ))}
      </div>
      <figcaption>
        <Legenda />
      </figcaption>
      <details className="text-sm">
        <summary className="cursor-pointer font-semibold text-link">Ver como tabela</summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-left tabular-nums">
            <thead className="text-muted">
              <tr>
                <th className="py-1.5 pr-3 font-semibold">{titulo.includes('encontro') ? 'Encontro' : 'Mês'}</th>
                <th className="py-1.5 pr-3 font-semibold">Presente</th>
                <th className="py-1.5 pr-3 font-semibold">Faltou</th>
                <th className="py-1.5 pr-3 font-semibold">Justificou</th>
                <th className="py-1.5 font-semibold">Presença</th>
              </tr>
            </thead>
            <tbody>
              {colunas.map((c) => (
                <tr key={c.dica} className="border-t border-line-soft">
                  <td className="py-1.5 pr-3">{c.dica}</td>
                  <td className="py-1.5 pr-3">{c.P}</td>
                  <td className="py-1.5 pr-3">{c.F}</td>
                  <td className="py-1.5 pr-3">{c.J}</td>
                  <td className="py-1.5">{pct(c.taxa)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

/** Uma barra horizontal com a divisão Presente / Faltou / Justificou. */
export function Distribuicao({ c }: { c: Contagem }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex h-4 gap-[2px] overflow-hidden rounded-[4px] bg-track" role="img" aria-label={resumo(c)}>
        {SERIES.map((s) => (c[s.k] > 0 ? <span key={s.k} className={s.bg} style={{ width: `${(c[s.k] / (c.total || 1)) * 100}%` }} /> : null))}
      </div>
      <dl className="grid grid-cols-3 gap-3">
        {SERIES.map((s) => (
          <div key={s.k}>
            <dt className="flex items-center gap-1.5 text-sm text-ink-2">
              <span aria-hidden="true" className={`size-3 rounded-sm ${s.bg}`} />
              {s.r}
            </dt>
            <dd className="font-semibold tabular-nums">
              {c[s.k]} <span className="font-normal text-muted">· {c.total ? Math.round((c[s.k] / c.total) * 100) : 0}%</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Barra simples de taxa (0 a 100%), para listas. */
export function BarraTaxa({ taxa }: { taxa: number | null }) {
  return (
    <span className="block h-2.5 w-full rounded-r bg-track">
      <span className="block h-2.5 rounded-r-[4px] bg-serie-1" style={{ width: `${(taxa ?? 0) * 100}%` }} />
    </span>
  );
}

export function Numero({ rotulo, valor, detalhe }: { rotulo: string; valor: React.ReactNode; detalhe?: React.ReactNode }) {
  return (
    <div className="card flex flex-col gap-1 p-4 lg:p-5">
      <p className="text-sm text-muted">{rotulo}</p>
      <p className="font-display text-[30px] leading-tight font-semibold tabular-nums">{valor}</p>
      {detalhe && <p className="text-sm text-ink-2">{detalhe}</p>}
    </div>
  );
}
