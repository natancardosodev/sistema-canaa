import { SITUACOES, rotuloCondicao } from '@/modulos/patrimonio/constantes';

export function SeloSituacao({ v }: { v: string }) {
  const s = SITUACOES.find((x) => x.v === v);
  return <span className={`inline-flex shrink-0 items-center rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${s?.classe ?? 'bg-subtle'}`}>{s?.r ?? v}</span>;
}

export function SeloCondicao({ v }: { v: string }) {
  if (v === 'BOM') return null;
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-gold/50 px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-gold">
      <span aria-hidden="true">⚠</span>
      {rotuloCondicao(v)}
    </span>
  );
}
