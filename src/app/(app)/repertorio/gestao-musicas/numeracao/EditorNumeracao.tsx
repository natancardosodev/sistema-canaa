'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState, useTransition } from 'react';
import { IconDown, IconUp } from '@/components/icons';
import { salvarNumeracao } from '@/modulos/repertorio/acoes/musicas';

type Musica = { id: number; numero: number; nome: string; ativo: boolean };

/**
 * A ordem é uma lista de ids. Os números existentes (com eventuais buracos) são
 * redistribuídos na nova ordem: a 1ª posição recebe o menor número, e assim por diante.
 */
export function EditorNumeracao({ musicas }: { musicas: Musica[] }) {
  const router = useRouter();
  const numeros = useMemo(() => musicas.map((m) => m.numero), [musicas]);
  const porId = useMemo(() => new Map(musicas.map((m) => [m.id, m])), [musicas]);
  const [ordem, setOrdem] = useState(() => musicas.map((m) => m.id));
  const [campos, setCampos] = useState<Record<number, string>>({});
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, iniciar] = useTransition();

  const mudancas = ordem.filter((id, i) => porId.get(id)!.numero !== numeros[i]).length;

  function mover(id: number, pos: number) {
    setOrdem((o) => {
      const l = o.filter((x) => x !== id);
      l.splice(Math.max(0, Math.min(l.length, pos)), 0, id);
      return l;
    });
    setCampos((c) => {
      const n = { ...c };
      delete n[id];
      return n;
    });
  }

  /** Número digitado → posição: a primeira cujo número é maior ou igual ao digitado. */
  function aplicar(id: number) {
    const txt = campos[id];
    if (txt === undefined) return;
    const n = parseInt(txt, 10);
    if (!Number.isFinite(n)) {
      setCampos((c) => {
        const x = { ...c };
        delete x[id];
        return x;
      });
      return;
    }
    let pos = numeros.findIndex((v) => v >= n);
    if (pos < 0) pos = numeros.length - 1;
    mover(id, pos);
  }

  function salvar() {
    setErro(null);
    iniciar(async () => {
      const r = await salvarNumeracao(ordem);
      if ('erro' in r) return setErro(r.erro);
      router.push(`/repertorio/gestao-musicas?numeracao=${r.mudaram}`);
    });
  }

  return (
    <>
      <ol aria-label="Numeração das músicas" className="card flex flex-col overflow-hidden">
        {ordem.map((id, i) => {
          const m = porId.get(id)!;
          const novo = numeros[i];
          const mudou = novo !== m.numero;
          return (
            <li key={id} className={`flex items-center gap-3 border-b border-line-soft py-2 pr-2 pl-3 last:border-0 ${mudou ? 'bg-brand-soft/60' : ''}`}>
              <input
                type="text"
                inputMode="numeric"
                aria-label={`Número de ${m.nome}`}
                value={campos[id] ?? String(novo)}
                onChange={(e) => setCampos((c) => ({ ...c, [id]: e.target.value.replace(/\D/g, '') }))}
                onBlur={() => aplicar(id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    aplicar(id);
                  }
                }}
                className={`h-11 w-16 shrink-0 rounded-lg border bg-surface text-center text-[17px] font-semibold tabular-nums outline-none focus-visible:ring-3 focus-visible:ring-brand/25 ${mudou ? 'border-link' : 'border-field'}`}
              />
              <div className="min-w-0 flex-1">
                <div className="font-display text-[17px] leading-snug">
                  {m.nome}
                  {!m.ativo && <span className="font-sans text-sm text-muted"> (inativa)</span>}
                </div>
                {mudou && <div className="text-[13px] text-gold">Era o número {m.numero}</div>}
              </div>
              <button type="button" onClick={() => mover(id, i - 1)} disabled={i === 0} aria-label={`Subir ${m.nome}`} className="flex size-11 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-subtle disabled:opacity-30">
                <IconUp size={18} />
              </button>
              <button type="button" onClick={() => mover(id, i + 1)} disabled={i === ordem.length - 1} aria-label={`Descer ${m.nome}`} className="flex size-11 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-subtle disabled:opacity-30">
                <IconDown size={18} />
              </button>
            </li>
          );
        })}
      </ol>

      <div className="sticky bottom-20 z-10 flex flex-col gap-2 rounded-xl border border-line bg-ground/95 p-3 backdrop-blur lg:bottom-4">
        {erro && <p role="alert" className="text-sm text-warn">{erro}</p>}
        <div className="flex gap-2.5">
          <Link href="/repertorio/gestao-musicas" className="btn-secondary">Cancelar</Link>
          <button type="button" onClick={salvar} disabled={!mudancas || salvando} className="btn-primary flex-1">
            {salvando ? 'Salvando…' : mudancas ? `Salvar numeração (${mudancas} ${mudancas === 1 ? 'mudança' : 'mudanças'})` : 'Salvar numeração'}
          </button>
        </div>
      </div>
    </>
  );
}
