'use client';

import { useId, useState } from 'react';

/** Parte secundária de um bloco do Início: sempre aberta no computador; no celular, atrás de "Ver mais". */
export function Detalhes({ rotulo = 'Ver mais', children }: { rotulo?: string; children: React.ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const id = useId();
  return (
    <div className="flex flex-col gap-4 lg:gap-5">
      <div id={id} className={`flex-col gap-4 lg:flex lg:gap-5 ${aberto ? 'flex' : 'hidden'}`}>
        {children}
      </div>
      <button type="button" aria-expanded={aberto} aria-controls={id} onClick={() => setAberto((v) => !v)} className="link -my-1 min-h-10 self-start text-[15px] lg:hidden">
        {aberto ? 'Ver menos' : rotulo}
      </button>
    </div>
  );
}
