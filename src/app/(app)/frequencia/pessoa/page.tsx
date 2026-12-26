import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { exigirModulo, podeEditar } from '@/core/auth';
import { contar, mesesDoPeriodo, porMes, porPessoa, porTipo, sequencia } from '@/modulos/frequencia/calculos';
import { componentesComFrequencia, registros } from '@/modulos/frequencia/dados';
import { MESES_CURTOS, MESES_LONGOS, SITUACOES, TIPOS, pct, rotuloTipo } from '@/modulos/frequencia/constantes';
import { br, diaSemana } from '@/lib/datas';
import { Carregando, Conteudo, PageHeader, Pagina } from '@/components/shell/PageHeader';
import { SelectFiltro } from '@/components/SelectFiltro';
import { BarraTaxa, ColunasEmpilhadas, Numero, SERIES } from '../Graficos';
import { FiltroPeriodo } from '../FiltroPeriodo';
import { lerPeriodo, str } from '../periodo';

export const metadata: Metadata = { title: 'Frequência por pessoa' };

const COR_SITUACAO = { PRESENTE: 'text-ink', FALTOU: 'font-semibold text-gold', JUSTIFICOU: 'text-ink-2' } as const;

async function Pessoa({ searchParams }: { searchParams: PageProps<'/frequencia/pessoa'>['searchParams'] }) {
  const u = await exigirModulo('frequencia');
  const editor = podeEditar(u, 'frequencia');
  const sp = await searchParams;
  const f = lerPeriodo(sp);
  const [todos, rs] = await Promise.all([componentesComFrequencia(), registros({ de: f.de, ate: f.ate, tipo: f.tipo })]);
  const id = Number(str(sp.id));
  const pessoa = todos.find((c) => c.id === id) ?? null;
  const comparativo = porPessoa(rs).sort((a, b) => (b.taxa ?? 0) - (a.taxa ?? 0) || b.P - a.P);
  const meus = pessoa ? rs.filter((r) => r.componenteId === pessoa.id) : [];
  const c = contar(meus);
  const seq = sequencia(meus);
  const tipos = porTipo(meus).filter((t) => t.total);
  const meses = porMes(meus, mesesDoPeriodo(f.de, f.ate)).map((m) => {
    const [a, mm] = m.mes.split('-').map(Number);
    return { ...m, rotulo: MESES_CURTOS[mm - 1], dica: `${MESES_LONGOS[mm - 1]} de ${a}` };
  });
  const exportar = new URLSearchParams(Object.entries({ id: pessoa ? String(pessoa.id) : '', de: f.de, ate: f.ate, tipo: f.tipo ?? '' }).filter(([, v]) => v));

  return (
    <Pagina>
      <PageHeader secao="Frequência" icone="check" titulo="Frequência por pessoa" tituloCurto="Por pessoa" subtitulo={`De ${br(f.de)} a ${br(f.ate)}.`} />
      <Conteudo>
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1.5">
            <span className="label" aria-hidden="true">Componente</span>
            <SelectFiltro
              rotulo="Componente"
              param="id"
              valor={pessoa ? String(pessoa.id) : ''}
              opcoes={[{ valor: '', rotulo: 'Todos (comparativo)' }, ...todos.map((t) => ({ valor: String(t.id), rotulo: `${t.nome}${t.instrumento ? ` · ${t.instrumento}` : ''}${t.situacao === 'AFASTADO' ? ' (afastado)' : ''}` }))]}
            />
          </div>
          <FiltroPeriodo periodo={f.periodo} de={f.de} ate={f.ate} tipo={f.tipo} />
          <a href={`/frequencia/pessoa/exportar?${exportar}`} className="btn-secondary">Exportar CSV</a>
        </div>

        {pessoa && (
          <>
            <section aria-label={`Resumo de ${pessoa.nome}`} className="card flex flex-col gap-5 p-5 sm:flex-row sm:items-center lg:p-6">
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-[26px] leading-tight font-semibold">{pessoa.nome}</h2>
                <p className="text-[15px] text-muted">
                  {[pessoa.instrumento, pessoa.entrada && `na banda desde ${br(pessoa.entrada).slice(3)}`, pessoa.situacao === 'AFASTADO' && 'afastado'].filter(Boolean).join(' · ')}
                </p>
              </div>
              <div className="sm:text-right">
                <p className="font-display text-[44px] leading-none font-semibold tabular-nums">{pct(c.taxa)}</p>
                <p className="mt-1 text-sm text-muted">de presença no período</p>
                {c.total > 0 && (
                  <p className="mt-1 text-sm text-ink-2">
                    {seq.seguidas} {seq.seguidas === 1 ? 'presença seguida' : 'presenças seguidas'}
                    {seq.ultimaFalta ? ` · última falta em ${br(seq.ultimaFalta).slice(0, 5)}` : ' · nenhuma falta'}
                  </p>
                )}
              </div>
            </section>

            {c.total === 0 ? (
              <p className="card p-6 text-muted">{pessoa.nome} não tem chamadas neste período.</p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
                  <Numero rotulo="Encontros" valor={c.total} />
                  {SERIES.map((s) => (
                    <Numero key={s.k} rotulo={s.r} valor={c[s.k]} />
                  ))}
                </div>
                <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-5">
                  <section aria-label="Mês a mês" className="card flex flex-col gap-4 p-5 lg:p-6">
                    <h2 className="font-display text-[20px] font-semibold">Mês a mês</h2>
                    <ColunasEmpilhadas colunas={meses} titulo={`Presença de ${pessoa.nome} por mês`} />
                  </section>
                  <section aria-label="Por tipo" className="card flex flex-col gap-4 p-5 lg:p-6">
                    <h2 className="font-display text-[20px] font-semibold">Por tipo</h2>
                    <ul className="flex flex-col gap-3">
                      {tipos.map((t) => (
                        <li key={t.tipo} className="grid grid-cols-[minmax(0,1fr)_3.5ch] items-center gap-x-3 gap-y-1">
                          <span className="text-[15px]">
                            {TIPOS.find((x) => x.v === t.tipo)!.r}
                            <span className="text-sm text-muted"> · {t.P} de {t.total}</span>
                          </span>
                          <span className="row-span-2 self-end text-right font-semibold tabular-nums">{pct(t.taxa)}</span>
                          <BarraTaxa taxa={t.taxa} />
                        </li>
                      ))}
                    </ul>
                  </section>
                </div>
                <section aria-label="Histórico" className="card overflow-hidden">
                  <h2 className="border-b border-line px-5 py-4 font-display text-[20px] font-semibold lg:px-6">Histórico</h2>
                  <div className="max-h-[480px] overflow-auto">
                    <table className="w-full text-left text-[15px]">
                      <thead className="sticky top-0 bg-surface text-sm text-muted">
                        <tr>
                          <th className="px-5 py-2.5 font-semibold lg:px-6">Data</th>
                          <th className="px-3 py-2.5 font-semibold">Tipo</th>
                          <th className="px-3 py-2.5 font-semibold">Situação</th>
                          {editor && <th className="px-3 py-2.5 font-semibold">Observação</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {meus.map((r) => (
                          <tr key={r.encontroId} className="border-t border-line-soft">
                            <td className="px-5 py-2.5 whitespace-nowrap tabular-nums lg:px-6">
                              {diaSemana(r.data)}, {br(r.data)}
                            </td>
                            <td className="px-3 py-2.5">{rotuloTipo(r.tipo)}</td>
                            <td className={`px-3 py-2.5 ${COR_SITUACAO[r.situacao]}`}>{SITUACOES.find((s) => s.v === r.situacao)!.r}</td>
                            {editor && <td className="px-3 py-2.5 text-ink-2">{r.observacao ?? '—'}</td>}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </>
            )}
          </>
        )}

        <section aria-label="Comparativo de todos os componentes" className="card overflow-hidden">
          <h2 className="border-b border-line px-5 py-4 font-display text-[20px] font-semibold lg:px-6">Comparativo de todos os componentes</h2>
          {comparativo.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[15px] tabular-nums">
                <thead className="text-sm text-muted">
                  <tr>
                    <th className="px-5 py-2.5 font-semibold lg:px-6">Componente</th>
                    <th className="px-3 py-2.5 font-semibold">Presente</th>
                    <th className="px-3 py-2.5 font-semibold">Faltou</th>
                    <th className="px-3 py-2.5 font-semibold">Justificou</th>
                    <th className="min-w-40 px-3 py-2.5 font-semibold">Presença ▾</th>
                  </tr>
                </thead>
                <tbody>
                  {comparativo.map((p) => (
                    <tr key={p.id} className={`border-t border-line-soft ${p.id === pessoa?.id ? 'bg-brand-soft' : ''}`}>
                      <td className="px-5 py-2.5 lg:px-6">
                        <Link href={`/frequencia/pessoa?${new URLSearchParams({ ...Object.fromEntries(Object.entries(sp).filter(([, v]) => typeof v === 'string')) as Record<string, string>, id: String(p.id) })}`} className="font-semibold hover:underline">
                          {p.nome}
                        </Link>
                      </td>
                      <td className="px-3 py-2.5">{p.P}</td>
                      <td className="px-3 py-2.5">{p.F}</td>
                      <td className="px-3 py-2.5">{p.J}</td>
                      <td className="px-3 py-2.5">
                        <span className="flex items-center gap-2.5">
                          <span className="w-[4ch] text-right font-semibold">{pct(p.taxa)}</span>
                          <BarraTaxa taxa={p.taxa} />
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="p-5 text-muted">Nenhuma chamada neste período.</p>
          )}
        </section>
      </Conteudo>
    </Pagina>
  );
}

export default function Page({ searchParams }: PageProps<'/frequencia/pessoa'>) {
  return (
    <Suspense fallback={<Carregando />}>
      <Pessoa searchParams={searchParams} />
    </Suspense>
  );
}
