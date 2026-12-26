import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { exigirModulo, podeEditar } from '@/core/auth';
import { contar, mesesDoPeriodo, porMes, porPessoa, porTipo } from '@/modulos/frequencia/calculos';
import { contarAtivos, encontrosDoPeriodo, registros } from '@/modulos/frequencia/dados';
import { MESES_CURTOS, MESES_LONGOS, TIPOS, pct } from '@/modulos/frequencia/constantes';
import { br } from '@/lib/datas';
import { Carregando, Conteudo, PageHeader, Pagina } from '@/components/shell/PageHeader';
import { BarraTaxa, ColunasEmpilhadas, Distribuicao, Numero } from '../Graficos';
import { FiltroPeriodo } from '../FiltroPeriodo';
import { lerPeriodo, variacao } from '../periodo';

export const metadata: Metadata = { title: 'Relatório de frequência' };

const MIN_REGISTROS = 3;

function Painel({ titulo, children, acao }: { titulo: string; children: React.ReactNode; acao?: React.ReactNode }) {
  return (
    <section aria-label={titulo} className="card flex flex-col gap-4 p-5 lg:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-[20px] font-semibold">{titulo}</h2>
        {acao}
      </div>
      {children}
    </section>
  );
}

async function Relatorio({ searchParams }: { searchParams: PageProps<'/frequencia/relatorio'>['searchParams'] }) {
  const u = await exigirModulo('frequencia');
  const f = lerPeriodo(await searchParams);
  const [rs, antes, encontros, ativos] = await Promise.all([
    registros({ de: f.de, ate: f.ate, tipo: f.tipo }),
    registros({ de: f.anterior.de, ate: f.anterior.ate, tipo: f.tipo }),
    encontrosDoPeriodo(f.de, f.ate, f.tipo),
    contarAtivos(),
  ]);
  const total = contar(rs);
  const totalAntes = contar(antes);
  const tipos = porTipo(rs);
  const pessoas = porPessoa(rs).filter((p) => p.total >= MIN_REGISTROS);
  const maisPresentes = [...pessoas].sort((a, b) => (b.taxa ?? 0) - (a.taxa ?? 0) || b.P - a.P).slice(0, 5);
  const maisFaltas = [...pessoas].filter((p) => p.F > 0).sort((a, b) => b.F - a.F || b.J - a.J).slice(0, 5);
  const meses = porMes(rs, mesesDoPeriodo(f.de, f.ate)).map((m) => {
    const [a, mm] = m.mes.split('-').map(Number);
    return { ...m, rotulo: MESES_CURTOS[mm - 1], dica: `${MESES_LONGOS[mm - 1]} de ${a}` };
  });
  const porTipoEncontros = TIPOS.map((t) => ({ ...t, n: encontros.filter((e) => e.tipo === t.v).length })).filter((t) => t.n);
  const pessoaLink = (id: number) => `/frequencia/pessoa?id=${id}`;

  return (
    <Pagina>
      <PageHeader
        secao="Frequência"
        icone="check"
        titulo="Relatório geral"
        tituloCurto="Relatório"
        subtitulo={`De ${br(f.de)} a ${br(f.ate)}${f.tipo ? `, só ${TIPOS.find((t) => t.v === f.tipo)!.plural}` : ''}.`}
        acao={podeEditar(u, 'frequencia') && <Link href="/frequencia/chamada" className="btn-primary">Registrar presença</Link>}
      />
      <Conteudo>
        <FiltroPeriodo periodo={f.periodo} de={f.de} ate={f.ate} tipo={f.tipo} />

        {!rs.length ? (
          <p className="card p-6 text-muted">Nenhuma chamada neste período. Escolha outro período{f.tipo ? ' ou tipo' : ''}.</p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
              <Numero rotulo="Presença média" valor={pct(total.taxa)} detalhe={variacao(total.taxa, totalAntes.taxa) && `${variacao(total.taxa, totalAntes.taxa)} em relação a ${f.anterior.rotulo}`} />
              <Numero rotulo="Encontros" valor={encontros.length} detalhe={porTipoEncontros.map((t) => `${t.n} ${t.n === 1 ? t.r.toLowerCase() : t.plural}`).join(' · ')} />
              <Numero rotulo="Componentes ativos" valor={ativos} />
              <Numero rotulo="Faltas sem justificativa" valor={total.F} detalhe={`${total.total ? Math.round((total.F / total.total) * 100) : 0}% de todas as marcações`} />
            </div>

            <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-5">
              <Painel titulo="Presença por mês">
                <ColunasEmpilhadas colunas={meses} titulo="Presença por mês" />
              </Painel>
              <div className="flex flex-col gap-4 lg:gap-5">
                <Painel titulo="Distribuição das marcações">
                  <Distribuicao c={total} />
                </Painel>
                <Painel titulo="Presença por tipo">
                  <ul className="flex flex-col gap-3">
                    {tipos
                      .filter((t) => t.encontros)
                      .map((t) => (
                        <li key={t.tipo} className="grid grid-cols-[minmax(0,1fr)_3.5ch] items-center gap-x-3 gap-y-1">
                          <span className="text-[15px]">
                            {TIPOS.find((x) => x.v === t.tipo)!.r}
                            <span className="text-sm text-muted"> · {t.encontros} {t.encontros === 1 ? 'encontro' : 'encontros'}</span>
                          </span>
                          <span className="row-span-2 self-end text-right font-semibold tabular-nums">{pct(t.taxa)}</span>
                          <BarraTaxa taxa={t.taxa} />
                        </li>
                      ))}
                  </ul>
                </Painel>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2 lg:gap-5">
              <Painel titulo="Mais presentes" acao={<Link href="/frequencia/pessoa" className="text-sm font-semibold text-link hover:underline">Ver todos</Link>}>
                <ol className="flex flex-col gap-3">
                  {maisPresentes.map((p, i) => (
                    <li key={p.id} className="grid grid-cols-[1.5rem_minmax(0,1fr)_3.5ch] items-center gap-x-3 gap-y-1">
                      <span className="row-span-2 text-sm font-semibold text-gold">{i + 1}</span>
                      <Link href={pessoaLink(p.id)} className="truncate font-semibold hover:underline">{p.nome}</Link>
                      <span className="row-span-2 self-end text-right font-semibold tabular-nums">{pct(p.taxa)}</span>
                      <BarraTaxa taxa={p.taxa} />
                    </li>
                  ))}
                </ol>
              </Painel>
              <Painel titulo="Mais faltas" acao={<Link href="/frequencia/pessoa" className="text-sm font-semibold text-link hover:underline">Ver todos</Link>}>
                {maisFaltas.length ? (
                  <ol className="flex flex-col divide-y divide-line-soft">
                    {maisFaltas.map((p, i) => (
                      <li key={p.id} className="flex items-center gap-3 py-2.5 first:pt-0">
                        <span className="w-6 text-sm font-semibold text-gold">{i + 1}</span>
                        <Link href={pessoaLink(p.id)} className="min-w-0 flex-1 truncate font-semibold hover:underline">{p.nome}</Link>
                        <span className="text-sm tabular-nums">
                          <strong>{p.F}</strong> {p.F === 1 ? 'falta' : 'faltas'}
                          <span className="text-muted"> · {p.J} {p.J === 1 ? 'justificativa' : 'justificativas'}</span>
                        </span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-[15px] text-muted">Ninguém faltou sem justificativa neste período.</p>
                )}
              </Painel>
            </div>
            <p className="text-sm text-muted">Nas listas entram só componentes com ao menos {MIN_REGISTROS} marcações no período.</p>
          </>
        )}
      </Conteudo>
    </Pagina>
  );
}

export default function Page({ searchParams }: PageProps<'/frequencia/relatorio'>) {
  return (
    <Suspense fallback={<Carregando />}>
      <Relatorio searchParams={searchParams} />
    </Suspense>
  );
}
