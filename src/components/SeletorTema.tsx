'use client';

import { useSyncExternalStore } from 'react';
import { CHAVE_TEMA, type PreferenciaTema } from './tema';

const OPCOES: { valor: PreferenciaTema; rotulo: string }[] = [
  { valor: 'sistema', rotulo: 'Igual ao aparelho' },
  { valor: 'claro', rotulo: 'Claro' },
  { valor: 'escuro', rotulo: 'Escuro' },
];

const EVENTO = 'canaa-tema';

function ler(): PreferenciaTema {
  try {
    const t = localStorage.getItem(CHAVE_TEMA);
    return t === 'claro' || t === 'escuro' ? t : 'sistema';
  } catch {
    return 'sistema';
  }
}

function assinar(cb: () => void) {
  const aoArmazenar = (e: StorageEvent) => e.key === CHAVE_TEMA && cb();
  window.addEventListener('storage', aoArmazenar);
  window.addEventListener(EVENTO, cb);
  return () => {
    window.removeEventListener('storage', aoArmazenar);
    window.removeEventListener(EVENTO, cb);
  };
}

function aplicar(p: PreferenciaTema) {
  if (p === 'sistema') delete document.documentElement.dataset.tema;
  else document.documentElement.dataset.tema = p;
}

export function escolherTema(p: PreferenciaTema) {
  try {
    if (p === 'sistema') localStorage.removeItem(CHAVE_TEMA);
    else localStorage.setItem(CHAVE_TEMA, p);
  } catch {}
  aplicar(p);
  window.dispatchEvent(new Event(EVENTO));
}

const MQ = '(prefers-color-scheme: dark)';
function assinarSistema(cb: () => void) {
  const mq = window.matchMedia(MQ);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}

/** Aparência: Igual ao aparelho, Claro ou Escuro. Vale para este aparelho. */
export function SeletorTema({ compacto }: { compacto?: boolean }) {
  const pref = useSyncExternalStore(assinar, ler, () => 'sistema' as PreferenciaTema);
  const sistemaEscuro = useSyncExternalStore(assinarSistema, () => window.matchMedia(MQ).matches, () => false);

  return (
    <div role="group" aria-labelledby="aparencia-titulo" className="flex flex-col gap-1">
      <div id="aparencia-titulo" className={compacto ? 'px-2.5 pt-1 pb-1.5 text-sm font-semibold text-muted' : 'mb-1 text-[15px] font-semibold text-muted'}>
        Aparência
      </div>
      {OPCOES.map((o) => {
        const on = o.valor === pref;
        return (
          <button
            key={o.valor}
            type="button"
            aria-pressed={on}
            onClick={() => escolherTema(o.valor)}
            className={`flex h-11 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-left text-base ${compacto ? '' : 'border'} ${
              on ? 'border-link bg-brand-soft font-semibold text-brand-ink' : 'border-field text-ink hover:bg-subtle'
            }`}
          >
            <span className="flex-1">{o.rotulo}</span>
            {on && (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m5 12 5 5 9-10" />
              </svg>
            )}
          </button>
        );
      })}
      <p className="px-2.5 pt-0.5 text-[13px] text-muted">
        {pref === 'sistema' ? (sistemaEscuro ? 'Seu aparelho está no modo escuro' : 'Seu aparelho está no modo claro') : 'Vale para este aparelho'}
      </p>
    </div>
  );
}
