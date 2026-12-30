'use client';

import Link from 'next/link';
import { startTransition, useActionState, useState } from 'react';
import { salvarHino } from '@/modulos/repertorio/acoes/harpa';
import { CANTORES, ESTILOS, HARPA_MAX, TONALIDADES } from '@/modulos/repertorio/harpa';
import { ESTADO_INICIAL } from '@/lib/estado';

export type DadosHino = {
  id: number;
  numero: number;
  nome: string;
  repeticoes: number | null;
  tonalidade: string | null;
  estilo: string | null;
  estiloOutro: string | null;
  cantores: string[];
  cantoresOutros: string | null;
};

function Erro({ id, msg }: { id: string; msg?: string }) {
  if (!msg) return null;
  return <p id={id} className="text-sm text-warn">{msg}</p>;
}

const chip = (ativo: boolean) =>
  `inline-flex h-11 cursor-pointer items-center rounded-full border px-4 text-[15px] ${ativo ? 'border-link bg-brand-soft font-semibold text-brand-ink' : 'border-field bg-surface hover:bg-subtle'}`;

export function HinoForm({ inicial }: { inicial: DadosHino | null }) {
  const [estado, acao, enviando] = useActionState(salvarHino, ESTADO_INICIAL);
  const e = estado.erros ?? {};
  const [estilo, setEstilo] = useState(inicial?.estilo ?? '');
  const [cantores, setCantores] = useState<string[]>(inicial?.cantores ?? []);
  const [outroCantor, setOutroCantor] = useState(!!inicial?.cantoresOutros);
  const desc = (k: string) => (e[k] ? `${k}-erro` : undefined);

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={(ev) => {
        // Envio manual: com action={...} o React limparia os campos mesmo quando a validação falha.
        ev.preventDefault();
        const dados = new FormData(ev.currentTarget);
        startTransition(() => acao(dados));
      }}
    >
      {inicial && <input type="hidden" name="id" value={inicial.id} />}
      <input type="hidden" name="estilo" value={estilo} />
      {cantores.map((c) => <input key={c} type="hidden" name="cantores" value={c} />)}
      {outroCantor && <input type="hidden" name="cantorOutro" value="on" />}

      <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="numero" className="label">Número</label>
          <input id="numero" name="numero" type="number" inputMode="numeric" min={1} max={HARPA_MAX} required defaultValue={inicial?.numero ?? ''} aria-invalid={!!e.numero} aria-describedby={desc('numero')} className="input" />
          <Erro id="numero-erro" msg={e.numero} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="nome" className="label">Nome da música</label>
          <input id="nome" name="nome" required autoComplete="off" defaultValue={inicial?.nome ?? ''} aria-invalid={!!e.nome} aria-describedby={desc('nome')} className="input" placeholder="Ex.: Porque Ele Vive" />
          <Erro id="nome-erro" msg={e.nome} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="repeticoes" className="label">Repetições</label>
          <input id="repeticoes" name="repeticoes" type="number" inputMode="numeric" min={1} max={20} defaultValue={inicial?.repeticoes ?? ''} aria-invalid={!!e.repeticoes} aria-describedby={desc('repeticoes')} className="input" />
          <Erro id="repeticoes-erro" msg={e.repeticoes} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="tonalidade" className="label">Tonalidade</label>
          <select id="tonalidade" name="tonalidade" defaultValue={inicial?.tonalidade ?? ''} aria-invalid={!!e.tonalidade} aria-describedby={desc('tonalidade')} className="input">
            <option value="">Não definida</option>
            {['Maiores', 'Menores'].map((g) => (
              <optgroup key={g} label={g}>
                {TONALIDADES.filter((t) => t.grupo === g).map((t) => <option key={t.valor} value={t.valor}>{t.rotulo}</option>)}
              </optgroup>
            ))}
          </select>
          <Erro id="tonalidade-erro" msg={e.tonalidade} />
        </div>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="label mb-1.5">Estilo</legend>
        <div className="flex flex-wrap gap-2">
          {ESTILOS.map((s) => (
            <button key={s.valor} type="button" aria-pressed={estilo === s.valor} onClick={() => setEstilo(estilo === s.valor ? '' : s.valor)} className={chip(estilo === s.valor)}>
              {s.rotulo}
            </button>
          ))}
        </div>
        {estilo === 'OUTRO' && (
          <div className="flex max-w-sm flex-col gap-1.5">
            <label htmlFor="estiloOutro" className="sr-only">Qual estilo</label>
            <input id="estiloOutro" name="estiloOutro" autoComplete="off" defaultValue={inicial?.estiloOutro ?? ''} placeholder="Qual estilo?" aria-invalid={!!e.estiloOutro} aria-describedby={desc('estiloOutro')} className="input" />
          </div>
        )}
        <Erro id="estiloOutro-erro" msg={e.estiloOutro ?? e.estilo} />
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="label mb-1.5">Sugestão de cantores</legend>
        <div className="flex flex-wrap gap-2">
          {CANTORES.map((c) => {
            const ativo = cantores.includes(c);
            return (
              <button key={c} type="button" aria-pressed={ativo} onClick={() => setCantores((l) => (l.includes(c) ? l.filter((x) => x !== c) : [...l, c]))} className={chip(ativo)}>
                {c}
              </button>
            );
          })}
          <button type="button" aria-pressed={outroCantor} onClick={() => setOutroCantor(!outroCantor)} className={chip(outroCantor)}>
            Outro
          </button>
        </div>
        {outroCantor && (
          <div className="flex max-w-sm flex-col gap-1.5">
            <label htmlFor="cantoresOutros" className="sr-only">Outros cantores</label>
            <input id="cantoresOutros" name="cantoresOutros" autoComplete="off" defaultValue={inicial?.cantoresOutros ?? ''} placeholder="Quem? Separe os nomes por vírgula" aria-invalid={!!e.cantoresOutros} aria-describedby={desc('cantoresOutros')} className="input" />
          </div>
        )}
        <Erro id="cantoresOutros-erro" msg={e.cantoresOutros ?? e.cantores} />
      </fieldset>

      <div className="sticky bottom-[72px] z-10 -mx-4 flex flex-col gap-2 border-t border-line bg-ground/95 px-4 py-3 backdrop-blur sm:flex-row sm:items-center lg:bottom-0 lg:mx-0 lg:rounded-xl lg:border lg:bg-surface lg:px-4">
        <button type="submit" disabled={enviando} className="btn-primary">{enviando ? 'Salvando…' : inicial ? 'Salvar alterações' : 'Cadastrar música'}</button>
        <Link href="/repertorio/harpa-crista" className="btn-secondary">Cancelar</Link>
        {estado.erro && <p role="alert" className="text-sm text-warn sm:ml-2">{estado.erro}</p>}
      </div>
    </form>
  );
}
