'use client';

export function BotaoImprimir() {
  return (
    <button type="button" onClick={() => window.print()} className="btn-secondary print:hidden">
      Imprimir
    </button>
  );
}
