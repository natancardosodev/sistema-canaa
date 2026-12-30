'use client';

import { useEffect, useRef } from 'react';

/**
 * Painel por cima do quadro: na lateral direita no computador e em tela cheia no celular.
 * É um <dialog> modal: o foco fica dentro dele e só fecha pelo botão de fechar. Clicar fora não fecha, para não perder
 * o que está sendo escrito; com `protegido` (formulário aberto), o Esc também não fecha.
 */
export function Painel({ titulo, onFechar, protegido = false, children }: { titulo: string; onFechar: () => void; protegido?: boolean; children: React.ReactNode }) {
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
      onCancel={(e) => {
        if (protegido) e.preventDefault();
      }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-surface p-0 text-ink backdrop:bg-ink/40 lg:right-0 lg:left-auto lg:w-[600px] lg:border-l lg:border-line lg:shadow-pop"
    >
      {children}
    </dialog>
  );
}
