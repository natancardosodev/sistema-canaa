'use client';

import { useEffect, useRef } from 'react';

/**
 * Painel por cima do quadro: na lateral direita no computador e em tela cheia no celular.
 * É um <dialog> modal, então Esc fecha e o foco fica dentro dele.
 */
export function Painel({ titulo, onFechar, children }: { titulo: string; onFechar: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={titulo}
      onClose={onFechar}
      onClick={(e) => {
        if (e.target === e.currentTarget) ref.current?.close();
      }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-surface p-0 text-ink backdrop:bg-ink/40 lg:right-0 lg:left-auto lg:w-[600px] lg:border-l lg:border-line lg:shadow-pop"
    >
      {children}
    </dialog>
  );
}
