'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { IconArchive, IconEdit, IconRestore, IconTrash } from '@/components/icons';
import { definirAtivo, excluirMusica, maisMusicas } from '@/modulos/repertorio/acoes/musicas';
import { haQuanto } from '@/lib/datas';
import type { MusicaLinha } from '@/modulos/repertorio/dados';

type Ctx = { q: string; situacao: string };

function separarNome(nome: string) {
  const m = nome.match(/^(.*?)\s*(\(HC\s*\d+\))\s*$/i);
  return m ? { principal: m[1], extra: m[2] } : { principal: nome, extra: '' };
}

function Nome({ nome }: { nome: string }) {
  const { principal, extra } = separarNome(nome);
  return <>{principal}{extra && <span className="font-sans text-[15px] text-muted"> {extra}</span>}</>;
}

function editarHref(ctx: Ctx, id: number) {
  const p = new URLSearchParams();
  if (ctx.q) p.set('q', ctx.q);
  if (ctx.situacao !== 'ativas') p.set('situacao', ctx.situacao);
  p.set('editar', String(id));
  return `/repertorio/gestao-musicas?${p}`;
}

function info(m: MusicaLinha) {
  if (!m.ativo) return 'Inativa: não aparece no registro de cultos';
  if (!m.vezes) return 'Nunca tocada';
  return `${m.vezes} ${m.vezes === 1 ? 'vez' : 'vezes'}, a última ${haQuanto(m.ultima)}`;
}

/** Faz tempo (mais de 3 meses) ou nunca tocou: vira sugestão em dourado. */
function esquecida(m: MusicaLinha) {
  if (!m.ativo) return false;
  if (!m.ultima) return true;
  return Date.now() - new Date(m.ultima + 'T12:00:00').getTime() > 90 * 86400000;
}

type Aviso = { texto: string; desfazer?: () => void };

export function ListaMusicas({ inicial, total, ctx, porPagina, podeEditar, podeExcluir }: { inicial: MusicaLinha[]; total: number; ctx: Ctx; porPagina: number; podeEditar: boolean; podeExcluir: boolean }) {
  const router = useRouter();
  const [linhas, setLinhas] = useState(inicial);
  const [pagina, setPagina] = useState(1);
  const [carregando, setCarregando] = useState(false);
  const [aberto, setAberto] = useState<number | null>(null);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [, iniciar] = useTransition();
  const fim = useRef<HTMLLIElement>(null);
  const acabou = linhas.length >= total || pagina * porPagina >= total;

  useEffect(() => {
    if (acabou || carregando) return;
    const el = fim.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      async ([e]) => {
        if (!e.isIntersecting) return;
        obs.disconnect();
        setCarregando(true);
        try {
          const mais = await maisMusicas({ ...ctx, pagina: pagina + 1 });
          setLinhas((l) => [...l, ...mais.filter((m) => !l.some((x) => x.id === m.id))]);
          setPagina((p) => p + 1);
        } finally {
          setCarregando(false);
        }
      },
      { rootMargin: '300px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [acabou, carregando, ctx, pagina]);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 7000);
    return () => clearTimeout(t);
  }, [aviso]);

  function trocarAtivo(m: MusicaLinha, ativo: boolean, comDesfazer = true) {
    setAberto(null);
    setLinhas((l) => l.map((x) => (x.id === m.id ? { ...x, ativo } : x)));
    iniciar(async () => {
      const r = await definirAtivo(m.id, ativo);
      if ('erro' in r) {
        setLinhas((l) => l.map((x) => (x.id === m.id ? { ...x, ativo: !ativo } : x)));
        setAviso({ texto: r.erro });
        return;
      }
      router.refresh();
      setAviso({
        texto: ativo ? `${m.nome} voltou para as ativas.` : `${m.nome} foi inativada e sai do registro de cultos.`,
        desfazer: comDesfazer ? () => trocarAtivo(m, !ativo, false) : undefined,
      });
    });
  }

  function excluir(m: MusicaLinha) {
    if (!confirm(`Excluir "${m.nome}"? Ela nunca foi tocada, então nada do histórico é afetado.`)) return;
    setAberto(null);
    iniciar(async () => {
      const r = await excluirMusica(m.id);
      if ('erro' in r) return setAviso({ texto: r.erro });
      if (r.acao === 'excluida') setLinhas((l) => l.filter((x) => x.id !== m.id));
      else setLinhas((l) => l.map((x) => (x.id === m.id ? { ...x, ativo: false } : x)));
      router.refresh();
      setAviso({ texto: r.acao === 'excluida' ? `${m.nome} foi excluída.` : `${m.nome} já foi tocada, então foi inativada.` });
    });
  }

  if (!linhas.length) {
    return <p className="px-4 py-10 text-center text-muted">{ctx.q ? `Nenhuma música encontrada para "${ctx.q}".` : 'Nenhuma música aqui.'}</p>;
  }

  return (
    <>
      <ul aria-label="Lista de músicas" className="flex flex-col lg:px-2">
        {linhas.map((m) => {
          const on = aberto === m.id;
          return (
            <li key={m.id} className="border-t border-line first:border-t-0 lg:first:border-t-0">
              <div className={`flex items-center gap-3 py-2.5 pl-1 lg:px-3 ${m.ativo ? '' : 'opacity-75'}`}>
                <span className="w-9 shrink-0 text-sm text-muted tabular-nums">{m.numero}</span>
                <div className="min-w-0 flex-1">
                  <div className="font-display text-lg leading-snug">
                    <Nome nome={m.nome} />
                  </div>
                  <div className={`text-sm ${esquecida(m) ? 'text-gold' : 'text-muted'}`}>{info(m)}</div>
                </div>
                {podeEditar && <button
                  type="button"
                  onClick={() => setAberto(on ? null : m.id)}
                  aria-expanded={on}
                  aria-label={`Ações para ${m.nome}`}
                  className={`flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-subtle ${on ? 'bg-brand-soft text-brand-ink' : ''}`}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="12" cy="19" r="1.8" /></svg>
                </button>}
              </div>
              {podeEditar && on && (
                <div className="flex flex-wrap gap-2 pb-3 pl-[52px] lg:pl-[60px]">
                  <Link href={editarHref(ctx, m.id)} className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-field bg-surface px-3.5 text-[15px] hover:bg-subtle">
                    <IconEdit size={16} />Editar
                  </Link>
                  {m.ativo ? (
                    <button type="button" onClick={() => trocarAtivo(m, false)} className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[10px] border border-warn-line bg-surface px-3.5 text-[15px] font-semibold text-warn">
                      <IconArchive size={16} />Inativar
                    </button>
                  ) : (
                    <button type="button" onClick={() => trocarAtivo(m, true)} className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[10px] border border-link bg-surface px-3.5 text-[15px] font-semibold text-link">
                      <IconRestore size={16} />Reativar
                    </button>
                  )}
                  {podeExcluir && m.vezes === 0 && (
                    <button type="button" onClick={() => excluir(m)} className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[10px] px-3 text-[15px] text-warn hover:underline">
                      <IconTrash size={16} />Excluir
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
        <li ref={fim} aria-live="polite" className="border-t border-line py-4 text-center text-sm text-muted">
          {carregando ? 'Carregando mais músicas…' : acabou ? `Fim da lista: ${total} ${total === 1 ? 'música' : 'músicas'}` : ''}
        </li>
      </ul>

      {aviso && (
        <div role="status" className="fixed inset-x-4 bottom-24 z-40 mx-auto flex max-w-md items-center gap-3 rounded-xl bg-ink py-2.5 pr-2.5 pl-4 text-ground shadow-pop lg:bottom-8">
          <span className="flex-1 text-[15px]">{aviso.texto}</span>
          {aviso.desfazer && (
            <button
              type="button"
              onClick={() => {
                const f = aviso.desfazer!;
                setAviso(null);
                f();
              }}
              className="h-10 cursor-pointer rounded-lg px-3 text-[15px] font-bold underline"
            >
              Desfazer
            </button>
          )}
        </div>
      )}
    </>
  );
}
