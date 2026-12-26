'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { TIPOS } from '@/modulos/frequencia/constantes';
import { PERIODOS } from './periodo';

/** Período (com datas quando é personalizado) e tipo de encontro, aplicados na URL. */
export function FiltroPeriodo({ periodo, de, ate, tipo, comTipo = true }: { periodo: string; de: string; ate: string; tipo?: string; comTipo?: boolean }) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const [p, setP] = useState(periodo);
  const [d1, setD1] = useState(de);
  const [d2, setD2] = useState(ate);

  function aplicar(mudancas: Record<string, string | undefined>) {
    const s = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(mudancas)) {
      if (v) s.set(k, v);
      else s.delete(k);
    }
    router.push(`${path}?${s}`, { scroll: false });
  }

  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="flex flex-col gap-1.5">
        <span className="label">Período</span>
        <select
          value={p}
          onChange={(e) => {
            setP(e.target.value);
            if (e.target.value !== 'personalizado') aplicar({ periodo: e.target.value, de: undefined, ate: undefined });
          }}
          className="input w-auto!"
        >
          {PERIODOS.map((x) => (
            <option key={x.valor} value={x.valor}>
              {x.rotulo}
            </option>
          ))}
        </select>
      </label>
      {p === 'personalizado' && (
        <>
          <label className="flex flex-col gap-1.5">
            <span className="label">De</span>
            <input type="date" value={d1} max={d2} onChange={(e) => setD1(e.target.value)} className="input w-auto!" />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="label">Até</span>
            <input type="date" value={d2} min={d1} onChange={(e) => setD2(e.target.value)} className="input w-auto!" />
          </label>
          <button type="button" onClick={() => aplicar({ periodo: 'personalizado', de: d1, ate: d2 })} className="btn-secondary">
            Aplicar
          </button>
        </>
      )}
      {comTipo && (
        <label className="flex flex-col gap-1.5">
          <span className="label">Tipo</span>
          <select value={tipo ?? ''} onChange={(e) => aplicar({ tipo: e.target.value || undefined })} className="input w-auto!">
            <option value="">Todos</option>
            {TIPOS.map((t) => (
              <option key={t.v} value={t.v}>
                {t.r}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}
