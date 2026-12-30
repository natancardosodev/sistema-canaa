'use client';

import { useRouter } from 'next/navigation';
import { startTransition, useActionState, useEffect, useRef, useState } from 'react';
import { IconLink, IconTrash, IconX } from '@/components/icons';
import { Avatar } from '@/components/shell/SidebarNav';
import {
  adicionarItem,
  editarAtualizacao,
  enviarAtualizacao,
  excluirAtualizacao,
  excluirCard,
  marcarItem,
  moverCard,
  removerItem,
  salvarCard,
} from '@/modulos/tarefas/acoes';
import type { Atualizacao, CardAberto } from '@/modulos/tarefas/dados';
import { COLUNAS, MINUTOS_EDICAO, linkCard, nomeColuna } from '@/modulos/tarefas/quadros';
import type { Coluna } from '@/modulos/tarefas/schema';
import { ESTADO_INICIAL, type Estado } from '@/lib/estado';
import { CamposCard } from './CamposCard';
import { Painel } from './Painel';
import type { Contexto } from './QuadroCliente';
import { SeloPrioridade } from './Selos';

const FORMATO = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

function horario(iso: string) {
  const p = Object.fromEntries(FORMATO.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  const anoAtual = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', year: 'numeric' }).format(new Date());
  return `${p.day}/${p.month}${p.year === anoAtual ? '' : `/${p.year}`} às ${p.hour}:${p.minute}`;
}

const DIA = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric' });
const dia = (iso: string) => DIA.format(new Date(iso));

export function CardPainel({ card, todosConcluidos, ...ctx }: Contexto & { card: CardAberto; todosConcluidos: boolean }) {
  const { quadro, editor, admin } = ctx;
  const router = useRouter();
  const [editando, setEditando] = useState(false);
  const [estadoEdicao, salvar, salvando] = useActionState(async (anterior: Estado, dados: FormData) => {
    const r = await salvarCard(card.id, anterior, dados);
    if (r.ok) setEditando(false);
    return r;
  }, ESTADO_INICIAL);
  const [copiado, setCopiado] = useState(false);
  const [aviso, setAviso] = useState('');

  function fechar() {
    router.push(`/tarefas/${quadro.slug}${todosConcluidos ? '?concluidos=todos' : ''}`, { scroll: false });
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(location.origin + linkCard(quadro.slug, card.id));
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      setAviso('Não deu para copiar. Copie o endereço na barra do navegador.');
    }
  }

  function mover(coluna: Coluna) {
    startTransition(async () => {
      const r = await moverCard(card.id, coluna);
      if (r.erro) setAviso(r.erro);
    });
  }

  const nomes = card.responsaveis.map((r) => (r.componente ? `${r.nome} (componente)` : r.nome));

  return (
    <Painel titulo={card.titulo} onFechar={fechar} protegido={editando}>
      <div className="flex h-full flex-col">
        <header className="flex items-center gap-2 border-b border-line px-4 py-2.5 lg:px-7">
          <span className="flex-1 truncate text-sm text-muted">
            {quadro.nome} · tarefa #{card.id}
          </span>
          <button type="button" onClick={copiar} className="btn-secondary h-10! px-3.5! text-sm!">
            <IconLink size={16} />
            {copiado ? 'Link copiado' : 'Copiar link'}
          </button>
          {editor &&
            (editando ? (
              <button key="salvar" type="submit" form={`editar-${card.id}`} disabled={salvando} className="btn-primary h-10! px-4! text-sm!">
                {salvando ? 'Salvando…' : 'Salvar'}
              </button>
            ) : (
              <button key="editar" type="button" onClick={() => setEditando(true)} className="btn-secondary h-10! px-4! text-sm!">
                Editar
              </button>
            ))}
          <form method="dialog">
            <button aria-label="Fechar a tarefa" className="flex size-11 cursor-pointer items-center justify-center rounded-[10px] hover:bg-subtle">
              <IconX size={24} strokeWidth={2.5} />
            </button>
          </form>
        </header>

        <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-4 py-5 lg:px-7">
          {aviso && <p role="alert" className="rounded-lg bg-warn-soft px-3.5 py-3 text-sm text-warn">{aviso}</p>}

          {editando ? (
            <EditarCard card={card} ctx={ctx} estado={estadoEdicao} acao={salvar} onCancelar={() => setEditando(false)} />
          ) : (
            <section className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <SeloPrioridade p={card.prioridade} />
                {!editor && <span className="chip h-6">{nomeColuna(card.coluna)}</span>}
                {card.parada && <span className="chip h-6 bg-mark! text-gold!">Parada há {card.diasParada} dias</span>}
              </div>
              <div>
                <h2 className="font-display text-[26px] leading-tight font-semibold">{card.titulo}</h2>
                <p className="mt-1 text-sm text-muted">
                  Criada {card.criadoPorNome ? `por ${card.criadoPorNome} ` : ''}em {dia(card.criadoEm)}
                </p>
              </div>
              {editor && (
                <div className="flex flex-wrap items-end gap-3">
                  <label className="flex min-w-[200px] flex-1 flex-col gap-1.5 lg:max-w-xs">
                    <span className="label">Mover para</span>
                    <select value={card.coluna} onChange={(e) => mover(e.target.value as Coluna)} className="input">
                      {COLUNAS.map((c) => (
                        <option key={c.valor} value={c.valor}>{c.nome}</option>
                      ))}
                    </select>
                  </label>
                </div>
              )}
              <dl className="flex flex-col gap-3 text-[15px]">
                <div>
                  <dt className="label">Responsáveis</dt>
                  <dd className="mt-0.5 text-ink-2">{nomes.length ? nomes.join(', ') : 'Ninguém ainda.'}</dd>
                </div>
                {card.descricao && (
                  <div>
                    <dt className="label">Descrição</dt>
                    <dd className="mt-0.5 leading-relaxed whitespace-pre-line text-ink-2">{card.descricao}</dd>
                  </div>
                )}
              </dl>
            </section>
          )}

          <Checklist card={card} editor={editor} onErro={setAviso} />
          <Conversa card={card} eu={ctx.eu.id} admin={admin} onErro={setAviso} />

          {admin && (
            <form
              action={async () => {
                if (confirm('Excluir esta tarefa, com o checklist e as atualizações? Não dá para desfazer.')) await excluirCard(card.id);
              }}
              className="border-t border-line-soft pt-4"
            >
              <button className="inline-flex min-h-10 cursor-pointer items-center gap-2 text-[15px] font-semibold text-warn hover:underline">
                <IconTrash size={16} />
                Excluir tarefa
              </button>
            </form>
          )}
        </div>

        <NovaAtualizacao cardId={card.id} />
      </div>
    </Painel>
  );
}

/** Formulário de edição; o botão Salvar fica no topo do painel (form=editar-<id>). */
function EditarCard({ card, ctx, estado, acao, onCancelar }: { card: CardAberto; ctx: Contexto; estado: Estado; acao: (d: FormData) => void; onCancelar: () => void }) {
  return (
    <form
      id={`editar-${card.id}`}
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(ev) => {
        ev.preventDefault();
        const dados = new FormData(ev.currentTarget);
        startTransition(() => acao(dados));
      }}
    >
      <CamposCard
        prefixo={`card-${card.id}`}
        inicial={{ titulo: card.titulo, descricao: card.descricao ?? '', prioridade: card.prioridade, responsaveis: card.responsaveis.map((r) => r.chave) }}
        opcoes={ctx.opcoes}
        erros={estado.erros}
      />
      {estado.erro && <p role="alert" className="text-sm text-warn">{estado.erro}</p>}
      <button type="button" onClick={onCancelar} className="btn-secondary self-start">
        Cancelar edição
      </button>
    </form>
  );
}

function Checklist({ card, editor, onErro }: { card: CardAberto; editor: boolean; onErro: (m: string) => void }) {
  const [novo, setNovo] = useState('');
  const [marcados, setMarcados] = useState<Record<number, boolean>>({});
  if (!card.itens.length && !editor) return null;
  const feito = (id: number, padrao: boolean) => marcados[id] ?? padrao;
  const feitos = card.itens.filter((i) => feito(i.id, i.feito)).length;

  function rodar(p: Promise<{ erro?: string }>) {
    startTransition(async () => {
      const r = await p;
      if (r.erro) onErro(r.erro);
    });
  }

  return (
    <section aria-labelledby={`check-${card.id}`} className="flex flex-col gap-1">
      <h3 id={`check-${card.id}`} className="mb-1 text-[15px] font-semibold">
        Checklist{card.itens.length > 0 && <span className="font-normal text-muted"> · {feitos} de {card.itens.length}</span>}
      </h3>
      {card.itens.map((i) => {
        const f = feito(i.id, i.feito);
        return (
          <div key={i.id} className="group flex items-center gap-1">
            <label className="flex min-h-11 flex-1 cursor-pointer items-center gap-3 rounded-lg px-1 hover:bg-subtle">
              <input
                type="checkbox"
                checked={f}
                onChange={(e) => {
                  const v = e.target.checked;
                  setMarcados((m) => ({ ...m, [i.id]: v }));
                  rodar(marcarItem(i.id, v));
                }}
                className="size-5 shrink-0 accent-brand"
              />
              <span className={`text-[15px] ${f ? 'text-muted line-through' : ''}`}>{i.texto}</span>
            </label>
            {editor && (
              <button type="button" onClick={() => rodar(removerItem(i.id))} aria-label={`Tirar o item ${i.texto}`} className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-subtle hover:text-ink">
                <IconX size={16} />
              </button>
            )}
          </div>
        );
      })}
      {editor && (
        <form
          className="mt-1 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!novo.trim()) return;
            rodar(adicionarItem(card.id, novo));
            setNovo('');
          }}
        >
          <label className="flex-1">
            <span className="sr-only">Novo item do checklist</span>
            <input value={novo} onChange={(e) => setNovo(e.target.value)} maxLength={300} placeholder="Novo item…" className="input" />
          </label>
          <button type="submit" className="btn-secondary">Incluir</button>
        </form>
      )}
    </section>
  );
}

function Conversa({ card, eu, admin, onErro }: { card: CardAberto; eu: number; admin: boolean; onErro: (m: string) => void }) {
  // Hora atual só depois de montar, para o botão Editar não divergir entre servidor e navegador.
  const [agora, setAgora] = useState<number | null>(null);
  useEffect(() => {
    const atualizar = () => setAgora(Date.now());
    const primeiro = setTimeout(atualizar, 0);
    const t = setInterval(atualizar, 30_000);
    return () => {
      clearTimeout(primeiro);
      clearInterval(t);
    };
  }, []);
  const fim = useRef<HTMLDivElement>(null);
  const total = card.atualizacoes.length;
  // Desce até o fim só quando chega uma atualização nova (não ao abrir o card).
  const anterior = useRef(total);
  useEffect(() => {
    if (total > anterior.current) fim.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    anterior.current = total;
  }, [total]);

  return (
    <section aria-labelledby={`conversa-${card.id}`} className="flex flex-col gap-3 border-t border-line-soft pt-5">
      <h3 id={`conversa-${card.id}`} className="font-display text-xl font-semibold">Atualizações</h3>
      {card.atualizacoes.map((a) =>
        a.tipo === 'EVENTO' ? (
          <p key={a.id} className="text-center text-[13px] text-muted">
            {a.texto} · {horario(a.criadoEm)}
          </p>
        ) : (
          <Mensagem key={a.id} a={a} podeEditar={a.autorId === eu && agora !== null && agora - new Date(a.criadoEm).getTime() < MINUTOS_EDICAO * 60_000} admin={admin} onErro={onErro} />
        ),
      )}
      {!card.atualizacoes.some((a) => a.tipo === 'MENSAGEM') && <p className="text-[15px] text-muted">Ninguém escreveu ainda. Conte como a tarefa está andando na caixa abaixo.</p>}
      <div ref={fim} />
    </section>
  );
}

function Mensagem({ a, podeEditar, admin, onErro }: { a: Atualizacao; podeEditar: boolean; admin: boolean; onErro: (m: string) => void }) {
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState(a.texto);
  return (
    <article className="flex gap-3">
      <Avatar nome={a.autorNome} email={a.autorNome} foto={a.foto} size={34} />
      <div className="min-w-0 flex-1 rounded-xl bg-subtle px-3.5 py-2.5">
        <div className="flex flex-wrap items-baseline gap-x-2 text-[13px] text-muted">
          <span className="font-semibold text-ink">{a.autorNome}</span>
          <span>{horario(a.criadoEm)}</span>
          {a.editadoEm && <span>(editada)</span>}
          <span className="ml-auto flex gap-3">
            {podeEditar && !editando && (
              <button key="editar" type="button" onClick={() => setEditando(true)} className="link text-[13px]">Editar</button>
            )}
            {admin && (
              <button
                type="button"
                onClick={() => {
                  if (!confirm('Excluir esta atualização?')) return;
                  startTransition(async () => {
                    const r = await excluirAtualizacao(a.id);
                    if (r.erro) onErro(r.erro);
                  });
                }}
                className="text-[13px] font-semibold text-warn hover:underline"
              >
                Excluir
              </button>
            )}
          </span>
        </div>
        {editando ? (
          <form
            className="mt-2 flex flex-col gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              startTransition(async () => {
                const r = await editarAtualizacao(a.id, texto);
                if (r.erro) onErro(r.erro);
                else setEditando(false);
              });
            }}
          >
            <label>
              <span className="sr-only">Editar a atualização</span>
              <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={3} maxLength={4000} className="input h-auto py-2.5 leading-relaxed" />
            </label>
            <div className="flex gap-2">
              <button type="submit" className="btn-primary h-10! text-sm!">Salvar</button>
              <button type="button" onClick={() => { setTexto(a.texto); setEditando(false); }} className="btn-secondary h-10! text-sm!">Cancelar</button>
            </div>
          </form>
        ) : (
          <p className="mt-0.5 text-[15px] leading-relaxed break-words whitespace-pre-line">{a.texto}</p>
        )}
      </div>
    </article>
  );
}

function NovaAtualizacao({ cardId }: { cardId: number }) {
  const [estado, acao, enviando] = useActionState(enviarAtualizacao.bind(null, cardId), ESTADO_INICIAL);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (estado.versao) form.current?.reset();
  }, [estado.versao]);
  const enviar = () => {
    if (!form.current) return;
    const dados = new FormData(form.current);
    if (!String(dados.get('texto') ?? '').trim()) return;
    startTransition(() => acao(dados));
  };
  return (
    <form
      ref={form}
      onSubmit={(e) => {
        e.preventDefault();
        enviar();
      }}
      className="flex flex-col gap-2 border-t border-line bg-surface px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:px-7"
    >
      <label htmlFor={`nova-${cardId}`} className="sr-only">Escreva uma atualização</label>
      <div className="flex items-end gap-2">
        <textarea
          id={`nova-${cardId}`}
          name="texto"
          rows={2}
          maxLength={4000}
          placeholder="Escreva como a tarefa está andando…"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              enviar();
            }
          }}
          className="input h-auto flex-1 resize-y py-2.5 leading-relaxed"
        />
        <button type="submit" disabled={enviando} className="btn-primary shrink-0">
          {enviando ? 'Enviando…' : <><span className="lg:hidden">Enviar</span><span className="hidden lg:inline">Enviar atualização</span></>}
        </button>
      </div>
      {estado.erro && <p role="alert" className="text-sm text-warn">{estado.erro}</p>}
    </form>
  );
}
