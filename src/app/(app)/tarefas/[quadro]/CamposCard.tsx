'use client';

import { useState } from 'react';
import { IconX } from '@/components/icons';
import type { OpcaoResponsavel } from '@/modulos/tarefas/dados';
import { PRIORIDADES } from '@/modulos/tarefas/quadros';
import type { Prioridade } from '@/modulos/tarefas/schema';

export type ValoresCard = { titulo: string; descricao: string; prioridade: Prioridade; responsaveis: string[] };

function Erro({ id, msg }: { id: string; msg?: string }) {
  if (!msg) return null;
  return <p id={id} className="text-sm text-warn">{msg}</p>;
}

const sem = (v: string) => v.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** Título, prioridade, responsáveis e descrição, usados ao criar e ao editar um card. */
export function CamposCard({ inicial, opcoes, erros = {}, prefixo }: { inicial: ValoresCard; opcoes: OpcaoResponsavel[]; erros?: Record<string, string>; prefixo: string }) {
  const [prioridade, setPrioridade] = useState<Prioridade>(inicial.prioridade);
  const [escolhidos, setEscolhidos] = useState<string[]>(inicial.responsaveis);
  const [procurando, setProcurando] = useState(false);
  const [busca, setBusca] = useState('');
  const id = (k: string) => `${prefixo}-${k}`;
  const desc = (k: string) => (erros[k] ? id(`${k}-erro`) : undefined);
  const nome = (k: string) => opcoes.find((o) => o.chave === k);
  const filtradas = opcoes.filter((o) => !busca || sem(o.nome).includes(sem(busca)));

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={id('titulo')} className="label">Título</label>
        <input id={id('titulo')} name="titulo" defaultValue={inicial.titulo} required maxLength={200} className="input" aria-invalid={!!erros.titulo} aria-describedby={desc('titulo')} />
        <Erro id={id('titulo-erro')} msg={erros.titulo} />
      </div>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="label mb-1.5">Prioridade</legend>
        <input type="hidden" name="prioridade" value={prioridade} />
        <div className="flex gap-2">
          {PRIORIDADES.map((p) => (
            <button
              key={p.valor}
              type="button"
              aria-pressed={prioridade === p.valor}
              onClick={() => setPrioridade(p.valor)}
              className={`h-11 flex-1 cursor-pointer rounded-[10px] border text-[15px] ${
                prioridade === p.valor ? (p.valor === 'ALTA' ? 'border-warn-line bg-warn-soft font-semibold text-warn' : 'border-link bg-brand-soft font-semibold text-brand-ink') : 'border-field bg-surface hover:bg-subtle'
              }`}
            >
              {p.nome}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="label mb-1.5">Responsáveis</legend>
        {escolhidos.map((k) => <input key={k} type="hidden" name="responsaveis" value={k} />)}
        <div className="flex flex-wrap gap-2">
          {escolhidos.map((k) => {
            const o = nome(k);
            return (
              <span key={k} className="inline-flex h-9 items-center gap-1 rounded-full bg-subtle pr-1 pl-3 text-sm">
                {o?.nome ?? 'Removido'}
                {o?.detalhe === 'componente' && <span className="text-muted">· componente</span>}
                <button type="button" onClick={() => setEscolhidos((l) => l.filter((x) => x !== k))} aria-label={`Tirar ${o?.nome ?? 'responsável'}`} className="flex size-7 cursor-pointer items-center justify-center rounded-full hover:bg-line">
                  <IconX size={14} />
                </button>
              </span>
            );
          })}
          {!escolhidos.length && <span className="py-2 text-sm text-muted">Ninguém ainda.</span>}
        </div>
        <button type="button" aria-expanded={procurando} onClick={() => setProcurando((v) => !v)} className="link self-start py-1 text-[15px]">
          {procurando ? 'Fechar a lista' : '+ Adicionar responsável'}
        </button>
        {procurando && (
          <div className="flex flex-col gap-2 rounded-xl border border-line p-3">
            <label className="flex flex-col">
              <span className="sr-only">Procurar pessoa</span>
              <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Procurar pelo nome…" className="input" />
            </label>
            <ul className="flex max-h-56 flex-col overflow-y-auto">
              {filtradas.map((o) => {
                const marcado = escolhidos.includes(o.chave);
                return (
                  <li key={o.chave}>
                    <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 hover:bg-subtle">
                      <input
                        type="checkbox"
                        checked={marcado}
                        onChange={() => setEscolhidos((l) => (marcado ? l.filter((x) => x !== o.chave) : [...l, o.chave]))}
                        className="size-5 accent-brand"
                      />
                      <span className="flex-1 text-[15px]">{o.nome}</span>
                      <span className="text-xs text-muted">{o.detalhe === 'componente' ? 'componente, sem login' : 'usuário'}</span>
                    </label>
                  </li>
                );
              })}
              {!filtradas.length && <li className="px-2 py-3 text-sm text-muted">Ninguém com esse nome.</li>}
            </ul>
          </div>
        )}
        <Erro id={id('responsaveis-erro')} msg={erros.responsaveis} />
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={id('descricao')} className="label">Descrição</label>
        <textarea id={id('descricao')} name="descricao" defaultValue={inicial.descricao} rows={4} maxLength={5000} className="input h-auto py-3 leading-relaxed" aria-describedby={desc('descricao')} />
        <Erro id={id('descricao-erro')} msg={erros.descricao} />
      </div>
    </>
  );
}
