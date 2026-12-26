'use client';

import { useActionState, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { salvarChamada } from '@/modulos/frequencia/acoes/chamada';
import { SITUACOES, TIPOS, type SituacaoPresenca, type TipoEncontro } from '@/modulos/frequencia/constantes';
import { ESTADO_INICIAL } from '@/lib/estado';

type Componente = { id: number; nome: string; nomeCompleto: string; instrumento: string | null; situacao: string };
type Marca = { componenteId: number; situacao: SituacaoPresenca; observacao: string | null };

const COR: Record<SituacaoPresenca, string> = {
  PRESENTE: 'border-serie-1 bg-serie-1 text-sobre-1',
  FALTOU: 'border-serie-2 bg-serie-2 text-sobre-2',
  JUSTIFICOU: 'border-serie-3 bg-serie-3 text-sobre-3',
};

export function ChamadaForm({
  tipo,
  data,
  hoje,
  existente,
  componentes,
}: {
  tipo: TipoEncontro;
  data: string;
  hoje: string;
  existente: { descricao: string | null; marcas: Marca[] } | null;
  componentes: Componente[];
}) {
  const router = useRouter();
  const [estado, acao, salvando] = useActionState(salvarChamada, ESTADO_INICIAL);
  const [descricao, setDescricao] = useState(existente?.descricao ?? '');
  const [marcas, setMarcas] = useState<Record<number, SituacaoPresenca | undefined>>(() =>
    Object.fromEntries((existente?.marcas ?? []).map((m) => [m.componenteId, m.situacao])),
  );
  const [obs, setObs] = useState<Record<number, string>>(() =>
    Object.fromEntries((existente?.marcas ?? []).filter((m) => m.observacao).map((m) => [m.componenteId, m.observacao!])),
  );
  const [mudou, setMudou] = useState(false);

  const n = useMemo(() => {
    const c = { PRESENTE: 0, FALTOU: 0, JUSTIFICOU: 0, vazio: 0 };
    for (const p of componentes) {
      const s = marcas[p.id];
      if (s) c[s]++;
      else c.vazio++;
    }
    return c;
  }, [marcas, componentes]);

  /** Trocar data ou tipo abre outro encontro: avisa se há marcações não salvas. */
  function irPara(t: TipoEncontro, d: string) {
    if (!d || (t === tipo && d === data)) return;
    if (mudou && !confirm('As marcações desta chamada ainda não foram salvas. Trocar mesmo assim?')) return;
    router.push(`/frequencia/chamada?tipo=${t}&data=${d}`, { scroll: false });
  }

  function marcar(id: number, s: SituacaoPresenca) {
    setMudou(true);
    setMarcas((m) => ({ ...m, [id]: m[id] === s ? undefined : s }));
  }

  function marcarRestantes() {
    setMudou(true);
    setMarcas((m) => {
      const novo = { ...m };
      const todosMarcados = componentes.every((c) => m[c.id]);
      for (const c of componentes) if (todosMarcados || !m[c.id]) novo[c.id] = 'PRESENTE';
      return novo;
    });
  }

  const lista: Marca[] = componentes
    .filter((c) => marcas[c.id])
    .map((c) => ({ componenteId: c.id, situacao: marcas[c.id]!, observacao: obs[c.id]?.trim() || null }));
  const e = estado.erros ?? {};

  return (
    <form action={acao} className="card flex flex-col">
      <input type="hidden" name="tipo" value={tipo} />
      <input type="hidden" name="data" value={data} />
      <input type="hidden" name="marcas" value={JSON.stringify(lista)} />

      <div className="flex flex-col gap-4 border-b border-line p-5 lg:p-6">
        <fieldset>
          <legend className="label mb-2">Tipo do encontro</legend>
          <div className="flex flex-wrap gap-2">
            {TIPOS.map((t) => (
              <button
                key={t.v}
                type="button"
                aria-pressed={tipo === t.v}
                onClick={() => irPara(t.v, data)}
                className={`h-11 cursor-pointer rounded-[10px] border px-4 text-[15px] font-semibold ${tipo === t.v ? 'border-brand bg-brand text-white' : 'border-field bg-surface text-ink hover:bg-subtle'}`}
              >
                {t.r}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-[12rem_minmax(0,1fr)]">
          <label className="flex flex-col gap-1.5">
            <span className="label">Data</span>
            <input type="date" value={data} max={hoje} onChange={(ev) => irPara(tipo, ev.target.value)} className="input" />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="label">Descrição (opcional)</span>
            <input
              name="descricao"
              value={descricao}
              maxLength={120}
              onChange={(ev) => {
                setMudou(true);
                setDescricao(ev.target.value);
              }}
              placeholder={tipo === 'EVENTO' ? 'Ex.: Desfile de 7 de setembro' : 'Ex.: ensaio geral para o congresso'}
              className="input"
              aria-invalid={!!e.descricao}
            />
            {e.descricao && <span className="text-sm text-warn">{e.descricao}</span>}
          </label>
        </div>
        {existente ? (
          <p className="rounded-lg bg-brand-soft px-3.5 py-2.5 text-sm text-brand-ink">Esta chamada já foi registrada. Você está editando: ao salvar, as marcações são substituídas.</p>
        ) : null}
      </div>

      <div className="sticky top-[72px] z-10 flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-line bg-surface/95 px-5 py-3 backdrop-blur lg:top-0 lg:px-6">
        <p aria-live="polite" className="flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
          <span><strong className="tabular-nums">{n.PRESENTE}</strong> {n.PRESENTE === 1 ? 'presente' : 'presentes'}</span>
          <span><strong className="tabular-nums">{n.FALTOU}</strong> {n.FALTOU === 1 ? 'falta' : 'faltas'}</span>
          <span><strong className="tabular-nums">{n.JUSTIFICOU}</strong> {n.JUSTIFICOU === 1 ? 'justificada' : 'justificadas'}</span>
          {n.vazio > 0 && <span className="text-gold"><strong className="tabular-nums">{n.vazio}</strong> sem marcar</span>}
        </p>
        <button type="button" onClick={marcarRestantes} className="ml-auto text-[15px] font-semibold text-link hover:underline">
          {n.vazio && n.vazio < componentes.length ? 'Marcar os demais como presentes' : 'Marcar todos como presentes'}
        </button>
      </div>

      <ul className="divide-y divide-line-soft">
        {componentes.map((c) => {
          const s = marcas[c.id];
          const mostrarObs = s === 'FALTOU' || s === 'JUSTIFICOU' || !!obs[c.id];
          return (
            <li key={c.id} className="flex flex-col gap-2.5 px-5 py-3.5 sm:flex-row sm:flex-wrap sm:items-center lg:px-6">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  {c.nome}
                  {c.situacao === 'AFASTADO' && <span className="ml-2 text-sm font-normal text-muted">(afastado)</span>}
                </p>
                <p className="text-sm text-muted">{c.instrumento ?? 'Sem instrumento'}</p>
              </div>
              <div role="radiogroup" aria-label={`Presença de ${c.nome}`} className="grid grid-cols-3 gap-1.5 sm:w-[330px]">
                {SITUACOES.map((x) => (
                  <button
                    key={x.v}
                    type="button"
                    role="radio"
                    aria-checked={s === x.v}
                    onClick={() => marcar(c.id, x.v)}
                    className={`h-11 cursor-pointer rounded-[10px] border text-[15px] font-semibold ${s === x.v ? COR[x.v] : 'border-field bg-surface text-ink-2 hover:bg-subtle'}`}
                  >
                    {x.r}
                  </button>
                ))}
              </div>
              {mostrarObs && (
                <label className="w-full">
                  <span className="sr-only">Observação de {c.nome}</span>
                  <input
                    value={obs[c.id] ?? ''}
                    maxLength={200}
                    onChange={(ev) => {
                      setMudou(true);
                      setObs((o) => ({ ...o, [c.id]: ev.target.value }));
                    }}
                    placeholder={s === 'JUSTIFICOU' ? 'Motivo (ex.: trabalho, viagem, doença)' : 'Observação (opcional)'}
                    className="input h-10!"
                  />
                </label>
              )}
            </li>
          );
        })}
        {!componentes.length && <li className="p-5 text-muted">Nenhum componente ativo. Cadastre em Componentes para fazer a chamada.</li>}
      </ul>

      <div className="sticky bottom-[calc(72px+env(safe-area-inset-bottom))] flex flex-wrap items-center gap-3 border-t border-line bg-surface/95 px-5 py-3.5 backdrop-blur lg:bottom-0 lg:px-6">
        {(e.geral || e.marcas || e.data || e.tipo) && (
          <p role="alert" className="w-full text-sm font-medium text-warn">
            {e.geral || e.marcas || e.data || e.tipo}
          </p>
        )}
        <button type="submit" disabled={salvando || !lista.length} className="btn-primary">
          {salvando ? 'Salvando…' : existente ? 'Salvar alterações' : 'Salvar chamada'}
        </button>
        <span className="text-sm text-muted">
          {lista.length} de {componentes.length} marcados
          {n.vazio > 0 && lista.length > 0 && '. Quem ficar sem marcar não entra na chamada.'}
        </span>
      </div>
    </form>
  );
}
