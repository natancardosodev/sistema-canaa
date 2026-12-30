'use client';

import Link from 'next/link';
import { startTransition, useMemo, useOptimistic, useState } from 'react';
import { IconSearch } from '@/components/icons';
import { moverCard } from '@/modulos/tarefas/acoes';
import type { CardAberto, CardResumo, OpcaoResponsavel, Pendencias } from '@/modulos/tarefas/dados';
import { COLUNAS, DIAS_CONCLUIDO, DIAS_PARADA, linkCard } from '@/modulos/tarefas/quadros';
import type { Coluna } from '@/modulos/tarefas/schema';
import { CardPainel } from './CardPainel';
import { NovoCard } from './NovoCard';
import { SeloPrioridade } from './Selos';

export type Contexto = {
  quadro: { slug: string; nome: string };
  eu: { id: number; nivel: string };
  editor: boolean;
  admin: boolean;
  opcoes: OpcaoResponsavel[];
};

type Filtro = '' | 'minhas' | 'analise' | 'alta' | 'paradas' | 'sem';

const aberto = (c: CardResumo) => c.coluna === 'A_FAZER' || c.coluna === 'FAZENDO';

const FILTROS: { id: Exclude<Filtro, ''>; chave: keyof Pendencias; rotulo: string; dica: string; teste: (c: CardResumo, eu: number) => boolean }[] = [
  { id: 'minhas', chave: 'minhas', rotulo: 'Minhas tarefas', dica: 'A fazer e Fazendo', teste: (c, eu) => aberto(c) && c.responsaveis.some((r) => r.usuarioId === eu) },
  { id: 'analise', chave: 'analise', rotulo: 'Esperando análise', dica: 'Para conferir', teste: (c) => c.coluna === 'ANALISE' },
  { id: 'alta', chave: 'alta', rotulo: 'Prioridade alta', dica: 'Ainda em aberto', teste: (c) => c.prioridade === 'ALTA' && c.coluna !== 'CONCLUIDO' },
  { id: 'paradas', chave: 'paradas', rotulo: 'Paradas', dica: `Sem atualização há ${DIAS_PARADA}+ dias`, teste: (c) => c.parada },
  { id: 'sem', chave: 'semResponsavel', rotulo: 'Sem responsável', dica: 'Ninguém pegou', teste: (c) => c.coluna !== 'CONCLUIDO' && !c.responsaveis.length },
];

type Movimento = { id: number; coluna: Coluna; antesDe: number | null };

/** Tira o card do lugar e põe na coluna, acima de `antesDe` (ou no fim da coluna). */
function aplicarMovimento(lista: CardResumo[], m: Movimento) {
  const card = lista.find((c) => c.id === m.id);
  if (!card) return lista;
  const resto = lista.filter((c) => c.id !== m.id);
  const movido = { ...card, coluna: m.coluna, parada: card.parada && (m.coluna === 'A_FAZER' || m.coluna === 'FAZENDO') };
  let i = m.antesDe ? resto.findIndex((c) => c.id === m.antesDe) : -1;
  if (i < 0) {
    const ultimo = resto.findLastIndex((c) => c.coluna === m.coluna);
    i = ultimo < 0 ? resto.length : ultimo + 1;
  }
  return [...resto.slice(0, i), movido, ...resto.slice(i)];
}

function quando(c: CardResumo) {
  if (!c.mensagens) return 'nenhuma atualização';
  const d = c.diasParada;
  const n = c.mensagens === 1 ? '1 atualização' : `${c.mensagens} atualizações`;
  return `${n} · ${d === 0 ? 'hoje' : d === 1 ? 'ontem' : `há ${d} dias`}`;
}

export function QuadroCliente({
  cards,
  concluidosAntigos,
  todosConcluidos,
  pendencias,
  card,
  cardNaoEncontrado,
  ...ctx
}: Contexto & {
  cards: CardResumo[];
  concluidosAntigos: number;
  todosConcluidos: boolean;
  pendencias: Pendencias;
  card: CardAberto | null;
  cardNaoEncontrado: boolean;
}) {
  const { quadro, eu, editor } = ctx;
  const [lista, mover] = useOptimistic(cards, aplicarMovimento);
  const [filtro, setFiltro] = useState<Filtro>('');
  const [busca, setBusca] = useState('');
  const [resp, setResp] = useState('');
  const [prio, setPrio] = useState('');
  const [aba, setAba] = useState<Coluna>(
    () => card?.coluna ?? (['FAZENDO', 'A_FAZER', 'ANALISE', 'CONCLUIDO'] as Coluna[]).find((c) => cards.some((x) => x.coluna === c)) ?? 'A_FAZER',
  );
  const [novo, setNovo] = useState(false);
  const [arrastando, setArrastando] = useState<number | null>(null);
  const [alvo, setAlvo] = useState<{ coluna: Coluna; antesDe: number | null } | null>(null);
  const [aviso, setAviso] = useState('');

  const pessoas = useMemo(() => {
    const m = new Map<string, string>();
    for (const c of cards) for (const r of c.responsaveis) m.set(r.chave, r.nome);
    return [...m].sort((a, b) => a[1].localeCompare(b[1], 'pt-BR'));
  }, [cards]);

  const termo = busca.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
  const def = FILTROS.find((f) => f.id === filtro);
  const visivel = (c: CardResumo) =>
    (!def || def.teste(c, eu.id)) &&
    (!termo || c.titulo.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().includes(termo)) &&
    (!resp || (resp === 'eu' ? c.responsaveis.some((r) => r.usuarioId === eu.id) : resp === 'ninguem' ? !c.responsaveis.length : c.responsaveis.some((r) => r.chave === resp))) &&
    (!prio || c.prioridade === prio);
  const filtrando = !!(def || termo || resp || prio);
  const destaques = FILTROS.filter((f) => pendencias[f.chave] > 0);

  function soltar(coluna: Coluna, antesDe: number | null) {
    const id = arrastando;
    setArrastando(null);
    setAlvo(null);
    if (!id) return;
    const card = lista.find((c) => c.id === id)!;
    const naColuna = lista.filter((c) => c.coluna === coluna && c.id !== id);
    const indice = antesDe ? naColuna.findIndex((c) => c.id === antesDe) : naColuna.length;
    const atual = lista.filter((c) => c.coluna === coluna);
    if (card.coluna === coluna && atual.indexOf(card) === indice) return;
    startTransition(async () => {
      mover({ id, coluna, antesDe });
      const r = await moverCard(id, coluna, indice);
      if (r.erro) setAviso(r.erro);
    });
  }

  /** Card acima do qual o arrastado entra, pela altura do ponteiro na coluna. */
  function antesDeNaPosicao(el: HTMLElement, y: number) {
    for (const item of el.querySelectorAll<HTMLElement>('[data-card]')) {
      const id = Number(item.dataset.card);
      if (id === arrastando) continue;
      const r = item.getBoundingClientRect();
      if (y < r.top + r.height / 2) return id;
    }
    return null;
  }

  return (
    <div className="flex flex-col gap-4 lg:gap-5">
      <div className="flex flex-col gap-3 px-4 lg:flex-row lg:items-start lg:px-0">
        <section aria-label="Pendências em destaque" className="-mx-4 flex flex-1 gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0 lg:pb-0">
          {destaques.length ? (
            destaques.map((f) => {
              const ativo = filtro === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={ativo}
                  onClick={() => setFiltro(ativo ? '' : f.id)}
                  className={`flex shrink-0 cursor-pointer items-center gap-2.5 rounded-full border px-3.5 py-2 text-left lg:rounded-xl lg:px-4 lg:py-2.5 ${
                    ativo ? 'border-link bg-brand-soft text-brand-ink' : 'border-line bg-surface hover:bg-subtle'
                  }`}
                >
                  <span className={`font-display text-xl leading-none font-semibold lg:text-[26px] ${f.id === 'alta' ? 'text-warn' : f.id === 'paradas' ? 'text-gold' : f.id === 'sem' ? 'text-ink-2' : 'text-brand'}`}>
                    {pendencias[f.chave]}
                  </span>
                  <span className="flex flex-col">
                    <span className="text-sm font-semibold whitespace-nowrap">{f.rotulo}</span>
                    <span className="hidden text-xs text-muted lg:block">{f.dica}</span>
                  </span>
                </button>
              );
            })
          ) : (
            <p className="rounded-xl border border-line bg-surface px-4 py-3 text-[15px] text-muted">Nenhuma pendência neste quadro.</p>
          )}
        </section>
        {editor && (
          <button type="button" onClick={() => setNovo(true)} className="btn-primary shrink-0">
            + Nova tarefa
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2 px-4 lg:px-0">
        <label className="relative min-w-[200px] flex-[1_1_260px]">
          <span className="sr-only">Buscar pelo título</span>
          <IconSearch size={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
          <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar pelo título…" className="input pl-10" />
        </label>
        <label className="flex-[1_1_180px] lg:flex-none">
          <span className="sr-only">Responsável</span>
          <select value={resp} onChange={(e) => setResp(e.target.value)} className="input lg:w-56">
            <option value="">Todos os responsáveis</option>
            <option value="eu">Minhas tarefas</option>
            <option value="ninguem">Sem responsável</option>
            {pessoas.map(([k, n]) => (
              <option key={k} value={k}>{n}</option>
            ))}
          </select>
        </label>
        <label className="flex-[1_1_140px] lg:flex-none">
          <span className="sr-only">Prioridade</span>
          <select value={prio} onChange={(e) => setPrio(e.target.value)} className="input lg:w-48">
            <option value="">Todas as prioridades</option>
            <option value="ALTA">Alta</option>
            <option value="MEDIA">Média</option>
            <option value="BAIXA">Baixa</option>
          </select>
        </label>
        {filtrando && (
          <button
            type="button"
            onClick={() => {
              setFiltro('');
              setBusca('');
              setResp('');
              setPrio('');
            }}
            className="btn-secondary"
          >
            Limpar filtros
          </button>
        )}
      </div>

      {aviso && (
        <p role="alert" className="mx-4 rounded-lg bg-warn-soft px-3.5 py-3 text-sm text-warn lg:mx-0">
          {aviso}
        </p>
      )}
      {cardNaoEncontrado && (
        <p role="status" className="mx-4 rounded-lg bg-warn-soft px-3.5 py-3 text-sm text-warn lg:mx-0">
          Essa tarefa não existe mais ou foi excluída.
        </p>
      )}

      <div role="tablist" aria-label="Colunas" className="mx-4 flex gap-1 rounded-[10px] bg-subtle p-1 lg:hidden">
        {COLUNAS.map((col) => {
          const n = lista.filter((c) => c.coluna === col.valor && visivel(c)).length;
          return (
            <button
              key={col.valor}
              type="button"
              role="tab"
              aria-selected={aba === col.valor}
              onClick={() => setAba(col.valor)}
              className={`h-10 flex-1 cursor-pointer rounded-lg px-1 text-sm ${aba === col.valor ? 'bg-surface font-semibold text-ink' : 'text-ink-2'}`}
            >
              {col.curto} <span className="font-normal text-muted">{n}</span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-4 px-4 lg:-mx-1 lg:grid-cols-[repeat(4,minmax(240px,1fr))] lg:items-start lg:overflow-x-auto lg:px-1 lg:pb-2">
        {COLUNAS.map((col) => {
          const daColuna = lista.filter((c) => c.coluna === col.valor);
          const vis = daColuna.filter(visivel);
          const ehAlvo = alvo?.coluna === col.valor;
          return (
            <section
              key={col.valor}
              aria-label={col.nome}
              className={`flex-col gap-2.5 rounded-[14px] p-0 lg:flex lg:min-h-[240px] lg:bg-subtle lg:p-3 ${aba === col.valor ? 'flex' : 'hidden'} ${ehAlvo ? 'lg:ring-2 lg:ring-link/50' : ''}`}
              onDragOver={
                editor
                  ? (e) => {
                      if (!arrastando) return;
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      const antesDe = antesDeNaPosicao(e.currentTarget, e.clientY);
                      if (alvo?.coluna !== col.valor || alvo.antesDe !== antesDe) setAlvo({ coluna: col.valor, antesDe });
                    }
                  : undefined
              }
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) setAlvo((a) => (a?.coluna === col.valor ? null : a));
              }}
              onDrop={
                editor
                  ? (e) => {
                      e.preventDefault();
                      soltar(col.valor, antesDeNaPosicao(e.currentTarget, e.clientY));
                    }
                  : undefined
              }
            >
              <h2 className="hidden items-center justify-between px-1 pb-1 text-[15px] font-semibold lg:flex">
                {col.nome}
                <span className="text-sm font-normal text-muted">{filtrando ? `${vis.length} de ${daColuna.length}` : daColuna.length}</span>
              </h2>
              {vis.map((c) => (
                <div key={c.id} className="flex flex-col">
                  {ehAlvo && alvo?.antesDe === c.id && <Marcador />}
                  <CartaoCard c={c} slug={quadro.slug} editor={editor} arrastando={arrastando === c.id} onArrastar={setArrastando} />
                </div>
              ))}
              {ehAlvo && alvo?.antesDe === null && <Marcador />}
              {!vis.length && (
                <p className="px-1 py-6 text-center text-[15px] text-muted lg:py-4 lg:text-sm">
                  {filtrando && daColuna.length ? 'Nenhuma tarefa com esse filtro.' : editor && col.valor === 'A_FAZER' ? 'Nenhuma tarefa. Crie uma com + Nova tarefa.' : 'Nenhuma tarefa.'}
                </p>
              )}
              {col.valor === 'CONCLUIDO' && (concluidosAntigos > 0 || todosConcluidos) && (
                <Link href={todosConcluidos ? `/tarefas/${quadro.slug}` : `/tarefas/${quadro.slug}?concluidos=todos`} className="link px-1 py-2 text-sm">
                  {todosConcluidos ? `Mostrar só os últimos ${DIAS_CONCLUIDO} dias` : `Ver concluídos anteriores (${concluidosAntigos})`}
                </Link>
              )}
            </section>
          );
        })}
      </div>

      {card && <CardPainel key={card.id} card={card} todosConcluidos={todosConcluidos} {...ctx} />}
      {novo && <NovoCard onFechar={() => setNovo(false)} {...ctx} />}
    </div>
  );
}

function Marcador() {
  return <div aria-hidden className="my-0.5 h-1 rounded-full bg-link" />;
}

function CartaoCard({ c, slug, editor, arrastando, onArrastar }: { c: CardResumo; slug: string; editor: boolean; arrastando: boolean; onArrastar: (id: number | null) => void }) {
  const nomes = c.responsaveis.map((r) => r.nome);
  return (
    <Link
      href={linkCard(slug, c.id)}
      scroll={false}
      data-card={c.id}
      draggable={editor}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', String(c.id));
        onArrastar(c.id);
      }}
      onDragEnd={() => onArrastar(null)}
      className={`flex flex-col gap-1.5 rounded-xl border border-line bg-surface px-3.5 py-3 text-ink hover:border-field focus-visible:ring-3 focus-visible:ring-brand/25 focus-visible:outline-none ${arrastando ? 'opacity-40' : ''} ${editor ? 'lg:cursor-grab' : ''}`}
    >
      <span className="flex flex-wrap gap-1.5">
        <SeloPrioridade p={c.prioridade} />
        {c.parada && <span className="chip h-6 bg-mark! text-gold!">Parada há {c.diasParada} dias</span>}
      </span>
      <span className="text-base leading-snug font-semibold lg:text-[15px]">{c.titulo}</span>
      <span className="flex flex-wrap gap-x-3 gap-y-0.5 text-[13px] text-muted">
        <span>{nomes.length ? (nomes.length > 3 ? `${nomes.slice(0, 3).join(', ')} +${nomes.length - 3}` : nomes.join(', ')) : 'Sem responsável'}</span>
        {c.checkTotal > 0 && (
          <span>
            Checklist {c.checkFeitos} de {c.checkTotal}
          </span>
        )}
      </span>
      <span className="text-[13px] text-muted">{quando(c)}</span>
    </Link>
  );
}
