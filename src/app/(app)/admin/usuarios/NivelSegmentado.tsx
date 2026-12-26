'use client';

export type NivelEscolha = 'NENHUM' | 'LEITOR' | 'EDITOR';

const OPCOES: { v: NivelEscolha; r: string }[] = [
  { v: 'NENHUM', r: 'Sem acesso' },
  { v: 'LEITOR', r: 'Leitor' },
  { v: 'EDITOR', r: 'Editor' },
];

/** Três opções lado a lado (Sem acesso, Leitor, Editor). Com `name`, também vai no formulário. */
export function NivelSegmentado({
  valor,
  onChange,
  rotulo,
  name,
  desabilitado,
}: {
  valor: NivelEscolha;
  onChange: (v: NivelEscolha) => void;
  rotulo: string;
  name?: string;
  desabilitado?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={rotulo} className="grid grid-cols-3 rounded-[10px] bg-subtle p-1">
      {name && <input type="hidden" name={name} value={valor} />}
      {OPCOES.map((o) => {
        const on = valor === o.v;
        return (
          <button
            key={o.v}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={desabilitado}
            onClick={() => onChange(o.v)}
            className={`h-10 cursor-pointer rounded-lg px-2 text-sm whitespace-nowrap disabled:cursor-default lg:h-9 ${
              on
                ? o.v === 'NENHUM'
                  ? 'bg-surface font-semibold text-ink-2 shadow-sm'
                  : 'bg-brand-soft font-semibold text-brand-ink shadow-sm'
                : 'text-muted hover:text-ink'
            }`}
          >
            {o.r}
          </button>
        );
      })}
    </div>
  );
}
