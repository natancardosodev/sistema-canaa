import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { io } from 'next/cache';
import { getUsuario } from '@/core/auth';
import { haMaisTempoSemTocar, indicadores, maisTocadas, pesquisarHistorico } from '@/modulos/repertorio/dados';
import { br, haQuanto } from '@/lib/datas';
import { rotuloCulto, TIPOS_CULTO } from '@/modulos/repertorio/cultos';
import { Carregando, Conteudo, PageHeader, Pagina } from '@/components/shell/PageHeader';
import { IconFilter, IconSearch } from '@/components/icons';
import { SelectPeriodo } from './SelectPeriodo';
import { lerFiltros, PERIODOS } from './filtros';

export const metadata: Metadata = { title: 'Relatório geral' };

function Kpi({ rotulo, children, extra }: { rotulo: string; children: React.ReactNode; extra?: string }) {
  return (
    <div className="card p-3.5 lg:p-5">
      <div className="text-[13px] text-muted lg:text-sm">{rotulo}</div>
      <div className="mt-1 font-display text-[28px] leading-tight font-semibold lg:mt-1.5 lg:text-[34px]">{children}</div>
      {extra && <div className="text-xs text-muted lg:text-[13px]">{extra}</div>}
    </div>
  );
}

function Destacar({ nome, ids, id }: { nome: string; ids: number[]; id: number }) {
  return ids.includes(id) ? <mark className="rounded-[3px] bg-mark px-[3px] text-ink">{nome}</mark> : <>{nome}</>;
}

async function Relatorio({ searchParams }: { searchParams: PageProps<'/repertorio/relatorio-geral'>['searchParams'] }) {
  const sp = await searchParams;
  await io();
  const { periodo, intervalo, historico, limite } = lerFiltros(sp);
  const [usuario, kpi, top, semTocar, hist] = await Promise.all([
    getUsuario(),
    indicadores(intervalo),
    maisTocadas(intervalo, 10),
    haMaisTempoSemTocar(5),
    pesquisarHistorico(historico, limite),
  ]);
  const maior = top[0]?.vezes ?? 1;
  const nomePeriodo = PERIODOS.find((p) => p.v === periodo)!.r.toLowerCase();
  const filtrosAtivos = [historico.de || historico.ate, historico.tipo].filter(Boolean).length;
  const qs = new URLSearchParams(Object.entries({ ...historico }).filter(([, v]) => v) as [string, string][]);
  const maisUrl = new URLSearchParams(qs);
  if (periodo !== 'ano') maisUrl.set('periodo', periodo);
  maisUrl.set('limite', String(limite + 50));

  const barra = (t: (typeof top)[number]) => (
    <div key={t.id} className="flex flex-col gap-1.5 text-sm xl:grid xl:grid-cols-[220px_minmax(0,1fr)_40px] xl:items-center xl:gap-3">
      <div className="flex justify-between gap-3 xl:contents">
        <span className="xl:truncate">{t.nome}</span>
        <strong className="xl:order-3">{t.vezes}</strong>
      </div>
      <div className="h-2.5 rounded bg-subtle xl:h-3.5 xl:bg-transparent">
        <div className="h-full rounded bg-brand" style={{ width: `${Math.max(4, (t.vezes / maior) * 100)}%` }} />
      </div>
    </div>
  );

  return (
    <Pagina>
      <PageHeader secao="Repertório" icone="music"
        titulo="Relatório geral"
        tituloCurto="Relatório"
        subtitulo={`Panorama do repertório · ${nomePeriodo}`}
        acao={<SelectPeriodo valor={periodo} />}
        acaoMobile={!usuario && <Link href="/login" className="inline-flex h-11 items-center rounded-[10px] border border-link bg-surface px-4 text-[15px] font-semibold text-link">Entrar</Link>}
      />
      <Conteudo>
        <div className="lg:hidden"><SelectPeriodo valor={periodo} /></div>

        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-4">
          <Kpi rotulo="Cultos registrados">{kpi.cultos}</Kpi>
          <Kpi rotulo="Músicas tocadas">{kpi.distintas}<span className="font-sans text-sm font-medium text-muted lg:text-base"> de {kpi.catalogo}</span></Kpi>
          <Kpi rotulo="Execuções no período">{kpi.execucoes}</Kpi>
          <Kpi rotulo="Mais tocada" extra={top[0] ? `${top[0].vezes} ${top[0].vezes === 1 ? 'vez' : 'vezes'}` : undefined}>
            <span className="block text-base leading-tight lg:text-[22px]">{top[0]?.nome ?? '—'}</span>
          </Kpi>
        </div>

        <div className="flex flex-col gap-4 xl:flex-row xl:items-stretch">
          <section className="card flex min-w-0 flex-col gap-3 p-4 xl:flex-[999] lg:gap-3.5 lg:p-6" aria-labelledby="top10">
            <h2 id="top10" className="mb-1 font-display text-lg font-semibold lg:text-xl">Top 10 mais tocadas</h2>
            {top.length === 0 && <p className="text-sm text-muted">Nenhuma apresentação neste período.</p>}
            {top.slice(0, 5).map(barra)}
            {top.length > 5 && (
              <>
                <div className="hidden flex-col gap-3.5 lg:flex">{top.slice(5).map(barra)}</div>
                <details className="group lg:hidden">
                  <summary className="btn-secondary w-full list-none group-open:hidden [&::-webkit-details-marker]:hidden">Ver as {top.length}</summary>
                  <div className="flex flex-col gap-3">{top.slice(5).map(barra)}</div>
                </details>
              </>
            )}
          </section>
          <section className="card flex flex-col p-4 xl:flex-1 xl:basis-[300px] lg:p-6" aria-labelledby="semtocar">
            <h2 id="semtocar" className="font-display text-lg font-semibold lg:text-xl">Há mais tempo sem tocar</h2>
            <p className="mt-1 mb-2.5 hidden text-sm text-muted lg:block">Ideias para variar o repertório</p>
            <ul>
              {semTocar.map((m) => (
                <li key={m.id} className="flex justify-between gap-3 border-line-soft py-3 text-[15px] not-last:border-b lg:border-t lg:not-last:border-b-0">
                  <span>{m.nome}</span>
                  <span className={`shrink-0 text-sm ${m.ultima ? 'text-muted' : 'font-semibold text-warn'}`}>{haQuanto(m.ultima)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section className="flex flex-col gap-2.5 lg:card lg:gap-0 lg:overflow-hidden" aria-labelledby="historico">
          <div className="flex flex-col gap-2.5 lg:gap-4 lg:border-b lg:border-line lg:px-6 lg:pt-6 lg:pb-5">
            <h2 id="historico" className="font-display text-lg font-semibold lg:text-xl">Pesquisar histórico</h2>
            <form action="/repertorio/relatorio-geral" role="search" className="flex flex-col gap-2.5 lg:flex-row lg:flex-wrap lg:items-end lg:gap-3">
              {periodo !== 'ano' && <input type="hidden" name="periodo" value={periodo} />}
              <div className="flex gap-2 lg:contents">
                <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm font-semibold lg:flex-[2_1_240px]">
                  <span className="sr-only lg:not-sr-only">Música</span>
                  <span className="flex h-12 items-center gap-2 rounded-[10px] border border-field bg-surface px-3 text-muted focus-within:border-brand lg:h-11">
                    <IconSearch size={18} />
                    <input name="musica" type="search" defaultValue={historico.musica} placeholder="Nome da música" className="min-w-0 flex-1 bg-transparent text-base font-normal text-ink outline-none lg:text-[15px]" />
                  </span>
                </label>
                <button type="submit" className="btn-primary px-4! lg:order-last">Buscar</button>
              </div>
              <input type="checkbox" id="mostrar-filtros" className="peer sr-only lg:hidden" defaultChecked={filtrosAtivos > 0} />
              <label htmlFor="mostrar-filtros" className="btn-secondary peer-focus-visible:ring-3 peer-focus-visible:ring-brand/30 lg:hidden">
                <IconFilter size={18} />Filtros{filtrosAtivos ? ` · ${filtrosAtivos}` : ''}
              </label>
              <div className="hidden grid-cols-2 gap-2.5 peer-checked:grid lg:contents">
                <label className="flex flex-col gap-1.5 text-sm font-semibold lg:flex-[1_1_150px]">De<input name="de" type="date" defaultValue={historico.de} className="input font-normal" /></label>
                <label className="flex flex-col gap-1.5 text-sm font-semibold lg:flex-[1_1_150px]">Até<input name="ate" type="date" defaultValue={historico.ate} className="input font-normal" /></label>
                <label className="col-span-2 flex flex-col gap-1.5 text-sm font-semibold lg:flex-[1_1_170px]">
                  Tipo do culto
                  <select name="tipo" defaultValue={historico.tipo ?? ''} className="input font-normal">
                    <option value="">Todos</option>
                    {TIPOS_CULTO.map((t) => <option key={t.valor} value={t.valor}>{t.rotulo}</option>)}
                  </select>
                </label>
              </div>
              <a href={`/repertorio/relatorio-geral/exportar?${qs}`} className="btn-secondary hidden lg:order-last lg:inline-flex">Exportar CSV</a>
            </form>
            {(qs.size > 0) && (
              <Link href={periodo !== 'ano' ? `/repertorio/relatorio-geral?periodo=${periodo}` : '/repertorio/relatorio-geral'} className="link self-start text-sm">Limpar filtros</Link>
            )}
            {hist.resumo && (
              <div className="flex flex-col gap-1 rounded-[10px] bg-brand-soft px-4 py-3 text-sm text-brand-ink lg:flex-row lg:flex-wrap lg:items-center lg:gap-6 lg:px-[18px] lg:py-3.5 lg:text-[15px]">
                <strong>{hist.resumo.nome}</strong>
                <span>Tocada <strong>{hist.resumo.vezes} {hist.resumo.vezes === 1 ? 'vez' : 'vezes'}</strong>{historico.de || historico.ate ? ' no período' : ''}</span>
                {hist.resumo.ultima && <span>Última vez: <strong>{br(hist.resumo.ultima)}</strong></span>}
                {hist.resumo.tipoComum && <span className="hidden lg:inline">Mais comum em: <strong>{rotuloCulto(hist.resumo.tipoComum)}</strong></span>}
              </div>
            )}
            {historico.musica && hist.idsMusica.length > 1 && (
              <p className="text-sm text-muted">{hist.idsMusica.length} músicas combinam com &ldquo;{historico.musica}&rdquo;.</p>
            )}
          </div>

          {hist.linhas.length === 0 ? (
            <p className="px-4 py-10 text-center text-muted">Nenhuma apresentação encontrada.</p>
          ) : (
            <>
              <div className="hidden overflow-x-auto xl:block">
                <table className="w-full min-w-[760px] border-separate border-spacing-0 text-[15px]">
                  <thead>
                    <tr className="text-left text-xs font-semibold tracking-wide text-muted uppercase">
                      <th scope="col" className="w-[14%] border-b border-line bg-subtle px-4 py-3">Data</th>
                      <th scope="col" className="w-[14%] border-b border-line bg-subtle px-4 py-3">Culto</th>
                      <th scope="col" className="w-[44%] border-b border-line bg-subtle px-4 py-3">Músicas</th>
                      <th scope="col" className="w-[12%] border-b border-line bg-subtle px-4 py-3">Live</th>
                      <th scope="col" className="w-[16%] border-b border-line bg-subtle px-4 py-3">Observações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {hist.linhas.map((a) => (
                      <tr key={a.id} className="align-top [&>*]:border-b [&>*]:border-line-soft [&:last-child>*]:border-0">
                        <th scope="row" className="px-4 py-3.5 text-left font-semibold">{br(a.data)}</th>
                        <td className="px-4 py-3.5">{rotuloCulto(a.tipoCulto, a.tipoCultoOutro)}</td>
                        <td className="px-4 py-3.5 text-ink-2">
                          {a.musicas.map((m, i) => <span key={m.id}>{i > 0 && ' · '}<Destacar nome={m.nome} id={m.id} ids={hist.idsMusica} /></span>)}
                        </td>
                        <td className="px-4 py-3.5">{a.linkLive ? <a href={a.linkLive} target="_blank" rel="noopener noreferrer" className="link font-normal">Assistir</a> : <span className="text-muted">—</span>}</td>
                        <td className="px-4 py-3.5 text-muted">{a.observacoes || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-col gap-2.5 lg:p-4 xl:hidden">
                {hist.linhas.map((a) => (
                  <article key={a.id} className="card flex flex-col gap-2 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-[15px]">{br(a.data)}</strong>
                      <span className="chip">{rotuloCulto(a.tipoCulto, a.tipoCultoOutro)}</span>
                    </div>
                    <p className="text-sm leading-relaxed text-ink-2">
                      {a.musicas.map((m, i) => <span key={m.id}>{i > 0 && ' · '}<Destacar nome={m.nome} id={m.id} ids={hist.idsMusica} /></span>)}
                    </p>
                    {a.observacoes && <p className="text-[13px] text-muted">{a.observacoes}</p>}
                    {a.linkLive && <a href={a.linkLive} target="_blank" rel="noopener noreferrer" className="link text-sm">Assistir live</a>}
                  </article>
                ))}
              </div>
            </>
          )}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-2 py-1 text-sm text-muted lg:border-t lg:border-line lg:px-4 lg:py-3.5">
            <span>Mostrando {hist.linhas.length} de {hist.total} {hist.total === 1 ? 'resultado' : 'resultados'}</span>
            {hist.total > hist.linhas.length && <>· <Link href={`/repertorio/relatorio-geral?${maisUrl}`} scroll={false} className="link">Ver mais</Link></>}
          </div>
        </section>
      </Conteudo>
    </Pagina>
  );
}

export default function Page(props: PageProps<'/repertorio/relatorio-geral'>) {
  return (
    <Suspense fallback={<Carregando />}>
      <Relatorio searchParams={props.searchParams} />
    </Suspense>
  );
}
