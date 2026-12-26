import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { exigirModulo, podeEditar } from '@/core/auth';
import { contarPorCategoria, listarItens, type FiltroItens } from '@/modulos/patrimonio/dados';
import { CATEGORIAS, SITUACOES, descreverItem, ehCategoria, ehSituacao } from '@/modulos/patrimonio/constantes';
import { IconPlus, IconSearch } from '@/components/icons';
import { Carregando, Conteudo, PageHeader, Pagina } from '@/components/shell/PageHeader';
import { SelectFiltro } from '@/components/SelectFiltro';
import { SeloCondicao, SeloSituacao } from '../Selos';

export const metadata: Metadata = { title: 'Patrimônio' };

const str = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

async function Itens({ searchParams }: { searchParams: PageProps<'/patrimonio/itens'>['searchParams'] }) {
  const u = await exigirModulo('patrimonio');
  const editor = podeEditar(u, 'patrimonio');
  const sp = await searchParams;
  const q = str(sp.q).slice(0, 100);
  const cat = ehCategoria(str(sp.categoria)) ? (str(sp.categoria) as FiltroItens['categoria']) : undefined;
  const situacao = ehSituacao(str(sp.situacao)) ? (str(sp.situacao) as FiltroItens['situacao']) : undefined;
  const condicao = ['BOM', 'CONSERTO'].includes(str(sp.condicao)) ? (str(sp.condicao) as 'BOM' | 'CONSERTO') : undefined;
  const [lista, contagem] = await Promise.all([listarItens({ q, categoria: cat, situacao, condicao }), contarPorCategoria()]);

  const url = (p: Record<string, string>) => {
    const s = new URLSearchParams({ ...(q && { q }), ...(cat && { categoria: cat }), ...(situacao && { situacao }), ...(condicao && { condicao }), ...p });
    for (const [k, v] of [...s]) if (!v) s.delete(k);
    const t = s.toString();
    return `/patrimonio/itens${t ? `?${t}` : ''}`;
  };
  const novo = (
    <Link href={`/patrimonio/itens/novo${cat ? `?categoria=${cat}` : ''}`} className="btn-primary">
      <IconPlus size={18} />
      Novo item
    </Link>
  );

  return (
    <Pagina>
      <PageHeader
        secao="Patrimônio"
        icone="box"
        titulo="Itens do patrimônio"
        tituloCurto="Patrimônio"
        subtitulo={`${contagem.total} ${contagem.total === 1 ? 'item' : 'itens'} em uso ou guardados. Itens baixados (vendidos, perdidos) saem da lista, mas o código não é reaproveitado.`}
        acao={editor && novo}
        acaoMobile={
          editor && (
            <Link href="/patrimonio/itens/novo" className="inline-flex h-11 items-center gap-1.5 rounded-[10px] border border-link bg-surface px-3.5 text-[15px] font-semibold text-link">
              <IconPlus size={18} />
              Novo
            </Link>
          )
        }
      />
      <Conteudo>
        {str(sp.salvo) && <p role="status" className="rounded-lg bg-brand-soft px-3.5 py-3 text-sm font-medium text-brand-ink">Item {str(sp.salvo)} salvo.</p>}
        {str(sp.excluido) && <p role="status" className="rounded-lg bg-brand-soft px-3.5 py-3 text-sm font-medium text-brand-ink">Item excluído.</p>}

        <nav aria-label="Categorias" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {[{ v: '', plural: 'Todos', n: contagem.total }, ...CATEGORIAS.map((c) => ({ v: c.v, plural: c.plural, n: contagem.por[c.v] ?? 0 }))].map((c) => (
            <Link
              key={c.v}
              href={url({ categoria: c.v })}
              aria-current={(cat ?? '') === c.v ? 'true' : undefined}
              className={`flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm whitespace-nowrap ${(cat ?? '') === c.v ? 'border-brand bg-brand font-semibold text-white' : 'border-line bg-surface text-ink-2 hover:border-field'}`}
            >
              {c.plural}
              <span className={(cat ?? '') === c.v ? 'text-white/80' : 'text-muted'}>{c.n}</span>
            </Link>
          ))}
        </nav>

        <section className="flex flex-col gap-3 lg:card lg:gap-0 lg:overflow-hidden">
          <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center lg:border-b lg:border-line lg:p-4">
            <form action="/patrimonio/itens" className="flex flex-1 lg:min-w-64" role="search">
              {cat && <input type="hidden" name="categoria" value={cat} />}
              {situacao && <input type="hidden" name="situacao" value={situacao} />}
              {condicao && <input type="hidden" name="condicao" value={condicao} />}
              <label className="flex h-12 flex-1 items-center gap-2.5 rounded-[10px] border border-field bg-surface px-3.5 text-muted focus-within:border-brand lg:h-11">
                <IconSearch size={18} />
                <span className="sr-only">Buscar item</span>
                <input name="q" type="search" defaultValue={q} placeholder="Código, nome, marca, série ou quem está com ele…" className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none lg:text-[15px]" />
              </label>
            </form>
            <div className="grid grid-cols-2 gap-3 lg:flex">
              <SelectFiltro rotulo="Situação" param="situacao" valor={situacao ?? ''} opcoes={[{ valor: '', rotulo: 'Todas as situações' }, ...SITUACOES.map((s) => ({ valor: s.v, rotulo: s.r }))]} className="lg:w-52" />
              <SelectFiltro
                rotulo="Condição"
                param="condicao"
                valor={condicao ?? ''}
                opcoes={[
                  { valor: '', rotulo: 'Qualquer condição' },
                  { valor: 'BOM', rotulo: 'Em bom estado' },
                  { valor: 'CONSERTO', rotulo: 'Com defeito' },
                ]}
                className="lg:w-48"
              />
            </div>
          </div>

          <p className="px-1 text-sm text-muted lg:px-4 lg:pt-3">
            {lista.length} {lista.length === 1 ? 'item' : 'itens'}
            {(q || situacao || condicao) && (
              <>
                {' '}
                · <Link href={url({ q: '', situacao: '', condicao: '' })} className="link">limpar filtros</Link>
              </>
            )}
          </p>

          <ul className="flex flex-col">
            {lista.map((it) => (
              <li key={it.id}>
                <Link href={`/patrimonio/itens/${it.id}`} className={`flex items-center gap-3 border-t border-line px-1 py-3 hover:bg-subtle/60 lg:px-4 ${it.situacao === 'BAIXADO' ? 'opacity-70' : ''}`}>
                  <span className="w-[4.5rem] shrink-0 font-mono text-[15px] font-semibold tabular-nums text-ink-2">{it.codigo}</span>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold">
                      {descreverItem(it)}
                      {it.sigla && <span className="font-normal text-muted"> · {it.sigla}</span>}
                    </div>
                    <div className="text-sm text-ink-2">
                      {it.categoria === 'PASTA' ? (
                        <>
                          {it.usuarios.length ? it.usuarios.join(', ') : 'Sem componentes'}
                          {it.estante && <span className="text-muted"> · estante {it.estante}</span>}
                        </>
                      ) : (
                        <>
                          {it.responsavel ? `Com ${it.responsavel}` : 'Com a banda'}
                          {it.responsavelAfastado && <span className="text-gold"> (afastado)</span>}
                          {it.referencia && <span className="text-muted"> · ref. {it.referencia}</span>}
                        </>
                      )}
                    </div>
                    {it.condicao !== 'BOM' && it.defeitos && <div className="line-clamp-1 text-sm text-gold">{it.defeitos}</div>}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center">
                    <SeloCondicao v={it.condicao} />
                    <SeloSituacao v={it.situacao} />
                  </div>
                </Link>
              </li>
            ))}
            {!lista.length && (
              <li className="border-t border-line px-4 py-10 text-center text-muted">
                {contagem.total === 0 ? (editor ? 'Nenhum item cadastrado ainda. Comece em "Novo item".' : 'Nenhum item cadastrado ainda.') : 'Nenhum item encontrado com esses filtros.'}
              </li>
            )}
          </ul>
        </section>
      </Conteudo>
    </Pagina>
  );
}

export default function Page(props: PageProps<'/patrimonio/itens'>) {
  return (
    <Suspense fallback={<Carregando />}>
      <Itens searchParams={props.searchParams} />
    </Suspense>
  );
}
