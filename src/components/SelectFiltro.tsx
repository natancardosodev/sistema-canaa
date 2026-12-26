'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';

type Opcao = { valor: string; rotulo: string; grupo?: string };

/** Select que aplica o filtro na URL assim que muda (mantém os outros parâmetros). */
export function SelectFiltro({ rotulo, param, valor, opcoes, className = '' }: { rotulo: string; param: string; valor: string; opcoes: Opcao[]; className?: string }) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const grupos = [...new Set(opcoes.map((o) => o.grupo ?? ''))];

  function mudar(v: string) {
    const s = new URLSearchParams(sp.toString());
    if (v) s.set(param, v);
    else s.delete(param);
    const t = s.toString();
    router.push(t ? `${path}?${t}` : path);
  }

  return (
    <label className={`flex flex-col ${className}`}>
      <span className="sr-only">{rotulo}</span>
      <select value={valor} onChange={(e) => mudar(e.target.value)} className="input">
        {grupos.map((g) =>
          g ? (
            <optgroup key={g} label={g}>
              {opcoes.filter((o) => o.grupo === g).map((o) => <option key={o.valor} value={o.valor}>{o.rotulo}</option>)}
            </optgroup>
          ) : (
            opcoes.filter((o) => !o.grupo).map((o) => <option key={o.valor} value={o.valor}>{o.rotulo}</option>)
          ),
        )}
      </select>
    </label>
  );
}
