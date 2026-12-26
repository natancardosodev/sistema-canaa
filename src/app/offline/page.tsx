import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Sem conexão' };

/** Mostrada pelo service worker quando uma página não abre por falta de internet. */
export default function Offline() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-ground px-6 text-center">
      <h1 className="font-display text-3xl font-semibold">Sem conexão</h1>
      <p className="max-w-sm text-[15px] text-muted">O Sistema Canaã precisa de internet para mostrar os dados. Confira a conexão e tente de novo.</p>
      {/* Recarga completa de propósito: a navegação do Next não passaria pela rede de novo. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/" className="btn-primary mt-2">Tentar de novo</a>
    </main>
  );
}
