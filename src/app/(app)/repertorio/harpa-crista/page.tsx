import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { exigirModulo, podeEditar } from '@/core/auth';
import { contarHarpa, listarHarpa } from '@/modulos/repertorio/dados-harpa';
import { CANTORES, ESTILOS, rotuloEstilo, rotuloTom } from '@/modulos/repertorio/harpa';
import { IconPlus, IconSearch } from '@/components/icons';
import { Carregando, Conteudo, PageHeader, Pagina } from '@/components/shell/PageHeader';
import { SelectFiltro } from '@/components/SelectFiltro';

export const metadata: Metadata = { title: 'Músicas da Harpa Cristã' };

const str = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

async function Lista({ searchParams }: { searchParams: PageProps<'/repertorio/harpa-crista'>['searchParams'] }) {
  const u = await exigirModulo('repertorio');
  const editor = podeEditar(u, 'repertorio');
  const sp = await searchParams;
  const q = str(sp.q);
  const estilo = [...ESTILOS.map((e) => e.valor as string), 'SEM'].includes(str(sp.estilo)) ? str(sp.estilo) : '';
  const cantor = [...CANTORES, 'OUTRO'].includes(str(sp.cantor)) ? str(sp.cantor) : '';
  const [lista, total] = await Promise.all([listarHarpa({ q, estilo, cantor }), contarHarpa()]);

  const novo = (
    <Link href="/repertorio/harpa-crista/novo" className="btn-primary"><IconPlus size={18} />Nova música</Link>
  );

  return (
    <Pagina>
      <PageHeader
        secao="Repertório"
        icone="book"
        titulo="Músicas da Harpa Cristã"
        tituloCurto="Harpa Cristã"
        subtitulo={`${total} ${total === 1 ? 'música cadastrada' : 'músicas cadastradas'}, com o tom, as repetições e quem pode cantar.`}
        acao={editor && novo}
        acaoMobile={
          editor && (
            <Link href="/repertorio/harpa-crista/novo" className="inline-flex h-11 items-center gap-1.5 rounded-[10px] border border-link bg-surface px-3.5 text-[15px] font-semibold text-link">
              <IconPlus size={18} />Nova
            </Link>
          )
        }
      />
      <Conteudo>
        {str(sp.salvo) && <p role="status" className="rounded-lg bg-brand-soft px-3.5 py-3 text-sm font-medium text-brand-ink">Música {str(sp.salvo)} salva.</p>}
        {str(sp.excluido) && <p role="status" className="rounded-lg bg-brand-soft px-3.5 py-3 text-sm font-medium text-brand-ink">Música excluída.</p>}

        <section className="flex flex-col gap-3 lg:card lg:gap-0 lg:overflow-hidden">
          <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center lg:border-b lg:border-line lg:p-4">
            <form action="/repertorio/harpa-crista" className="flex flex-1 lg:min-w-64" role="search">
              {estilo && <input type="hidden" name="estilo" value={estilo} />}
              {cantor && <input type="hidden" name="cantor" value={cantor} />}
              <label className="flex h-12 flex-1 items-center gap-2.5 rounded-[10px] border border-field bg-surface px-3.5 text-muted focus-within:border-brand lg:h-11">
                <IconSearch size={18} />
                <span className="sr-only">Buscar música</span>
                <input name="q" type="search" defaultValue={q} placeholder="Buscar pelo nome ou número…" className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none lg:text-[15px]" />
              </label>
            </form>
            <SelectFiltro
              rotulo="Estilo"
              param="estilo"
              valor={estilo}
              opcoes={[{ valor: '', rotulo: 'Todos os estilos' }, ...ESTILOS.map((e) => ({ valor: e.valor, rotulo: e.rotulo })), { valor: 'SEM', rotulo: 'Sem estilo definido' }]}
              className="lg:w-52"
            />
            <SelectFiltro
              rotulo="Cantor"
              param="cantor"
              valor={cantor}
              opcoes={[{ valor: '', rotulo: 'Todos os cantores' }, ...CANTORES.map((c) => ({ valor: c, rotulo: c })), { valor: 'OUTRO', rotulo: 'Outros cantores' }]}
              className="lg:w-52"
            />
          </div>

          <p className="px-1 text-sm text-muted lg:px-4 lg:pt-3">
            {lista.length} {lista.length === 1 ? 'música' : 'músicas'}
            {(q || estilo || cantor) && <> · <Link href="/repertorio/harpa-crista" className="link">limpar filtros</Link></>}
          </p>

          <ul className="flex flex-col">
            {lista.map((h) => {
              const cantores = [...h.cantores, ...(h.cantoresOutros ? [h.cantoresOutros] : [])];
              const detalhes = [
                rotuloTom(h.tonalidade) && `Tom ${rotuloTom(h.tonalidade)}`,
                h.repeticoes && `${h.repeticoes} ${h.repeticoes === 1 ? 'vez' : 'vezes'}`,
              ].filter(Boolean);
              const estiloTxt = rotuloEstilo(h.estilo, h.estiloOutro);
              const conteudo = (
                <>
                  <span className="w-12 shrink-0 text-right font-display text-lg font-semibold text-brand tabular-nums">{h.numero}</span>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold">{h.nome}</div>
                    {detalhes.length > 0 && <div className="text-sm text-ink-2">{detalhes.join(' · ')}</div>}
                    {cantores.length > 0 && <div className="text-sm text-muted">Cantores: {cantores.join(', ')}</div>}
                  </div>
                  {estiloTxt && <span className="chip shrink-0">{estiloTxt}</span>}
                </>
              );
              const classe = 'flex items-center gap-3 border-t border-line px-1 py-3 lg:px-4';
              return (
                <li key={h.id}>
                  {editor ? (
                    <Link href={`/repertorio/harpa-crista/${h.id}`} className={`${classe} hover:bg-subtle/60`} aria-label={`Editar HC ${h.numero}, ${h.nome}`}>
                      {conteudo}
                    </Link>
                  ) : (
                    <div className={classe}>{conteudo}</div>
                  )}
                </li>
              );
            })}
            {!lista.length && (
              <li className="border-t border-line px-4 py-10 text-center text-muted">
                {total === 0 ? (editor ? 'Nenhuma música da Harpa cadastrada ainda. Comece em "Nova música".' : 'Nenhuma música da Harpa cadastrada ainda.') : 'Nenhuma música encontrada com esses filtros.'}
              </li>
            )}
          </ul>
        </section>
      </Conteudo>
    </Pagina>
  );
}

export default function Page(props: PageProps<'/repertorio/harpa-crista'>) {
  return (
    <Suspense fallback={<Carregando />}>
      <Lista searchParams={props.searchParams} />
    </Suspense>
  );
}
