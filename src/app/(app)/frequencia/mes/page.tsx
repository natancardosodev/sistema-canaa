import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { exigirModulo } from '@/core/auth';
import { contar, porEncontro, porPessoa } from '@/modulos/frequencia/calculos';
import { encontrosDoPeriodo, registros } from '@/modulos/frequencia/dados';
import { MESES_LONGOS, SITUACOES, TIPOS, pct, rotuloTipo } from '@/modulos/frequencia/constantes';
import { hojeISO, somarMeses } from '@/lib/datas';
import { Carregando, Conteudo, PageHeader, Pagina } from '@/components/shell/PageHeader';
import { ColunasEmpilhadas, Numero, SERIES } from '../Graficos';
import { str, variacao } from '../periodo';
import { BotaoImprimir } from './BotaoImprimir';

export const metadata: Metadata = { title: 'Frequência por mês' };

const CELULA = { PRESENTE: 'bg-serie-1 text-white', FALTOU: 'bg-serie-2 text-white', JUSTIFICOU: 'bg-serie-3 text-white' } as const;

function ultimoDia(mes: string) {
  const [a, m] = mes.split('-').map(Number);
  return new Date(Date.UTC(a, m, 0)).toISOString().slice(0, 10);
}
const rotuloMes = (mes: string) => `${MESES_LONGOS[Number(mes.slice(5, 7)) - 1]} de ${mes.slice(0, 4)}`;

async function Mes({ searchParams }: { searchParams: PageProps<'/frequencia/mes'>['searchParams'] }) {
  await exigirModulo('frequencia');
  const sp = await searchParams;
  const atual = hojeISO().slice(0, 7);
  const mes = /^\d{4}-(0[1-9]|1[0-2])$/.test(str(sp.mes)) && str(sp.mes) <= atual ? str(sp.mes) : atual;
  const anterior = somarMeses(`${mes}-01`, -1).slice(0, 7);
  const seguinte = somarMeses(`${mes}-01`, 1).slice(0, 7);
  const [rs, rsAntes, encontros] = await Promise.all([
    registros({ de: `${mes}-01`, ate: ultimoDia(mes) }),
    registros({ de: `${anterior}-01`, ate: ultimoDia(anterior) }),
    encontrosDoPeriodo(`${mes}-01`, ultimoDia(mes)),
  ]);
  const c = contar(rs);
  const cAntes = contar(rsAntes);
  const porEnc = new Map(porEncontro(rs).map((e) => [e.id, e]));
  const colunas = encontros.map((e) => {
    const x = porEnc.get(e.id) ?? { P: 0, F: 0, J: 0, total: 0, taxa: null };
    return { ...x, rotulo: e.data.slice(8, 10), sub: rotuloTipo(e.tipo).slice(0, 3).toLowerCase(), dica: `${rotuloTipo(e.tipo)} de ${e.data.slice(8, 10)}/${e.data.slice(5, 7)}${e.descricao ? ` · ${e.descricao}` : ''}` };
  });
  const pessoas = porPessoa(rs).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const marca = new Map(rs.map((r) => [`${r.componenteId}-${r.encontroId}`, r.situacao]));
  const faltosos = new Set(rs.filter((r) => r.situacao === 'FALTOU').map((r) => r.componenteId)).size;

  return (
    <Pagina>
      <PageHeader secao="Frequência" icone="check" titulo="Frequência por mês" tituloCurto="Por mês" subtitulo="Grade de chamada e presença em cada encontro do mês." acao={<BotaoImprimir />} />
      <Conteudo>
        <nav aria-label="Escolher mês" className="flex items-center gap-2 print:hidden">
          <Link href={`/frequencia/mes?mes=${anterior}`} className="btn-secondary" aria-label={`Mês anterior: ${rotuloMes(anterior)}`}>‹</Link>
          <h2 className="min-w-48 text-center font-display text-[22px] font-semibold first-letter:uppercase">{rotuloMes(mes)}</h2>
          {seguinte <= atual ? (
            <Link href={`/frequencia/mes?mes=${seguinte}`} className="btn-secondary" aria-label={`Próximo mês: ${rotuloMes(seguinte)}`}>›</Link>
          ) : (
            <span className="btn-secondary opacity-40" aria-hidden="true">›</span>
          )}
        </nav>
        <h2 className="hidden font-display text-2xl font-semibold first-letter:uppercase print:block">Frequência de {rotuloMes(mes)}</h2>

        {!encontros.length ? (
          <p className="card p-6 text-muted">Nenhuma chamada em {rotuloMes(mes)}.</p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
              <Numero rotulo="Presença no mês" valor={pct(c.taxa)} detalhe={variacao(c.taxa, cAntes.taxa) && `${variacao(c.taxa, cAntes.taxa)} sobre o mês anterior`} />
              <Numero
                rotulo="Encontros"
                valor={encontros.length}
                detalhe={TIPOS.map((t) => ({ ...t, n: encontros.filter((e) => e.tipo === t.v).length }))
                  .filter((t) => t.n)
                  .map((t) => `${t.n} ${t.n === 1 ? t.r.toLowerCase() : t.plural}`)
                  .join(' · ')}
              />
              <Numero rotulo="Faltas" valor={c.F} detalhe={`${faltosos} ${faltosos === 1 ? 'pessoa' : 'pessoas diferentes'}`} />
              <Numero rotulo="Justificativas" valor={c.J} />
            </div>

            <section aria-label="Presença por encontro" className="card flex flex-col gap-4 p-5 break-inside-avoid lg:p-6">
              <h2 className="font-display text-[20px] font-semibold">Presença por encontro</h2>
              <ColunasEmpilhadas colunas={colunas} titulo="Presença por encontro" />
            </section>

            <section aria-label="Grade de chamada" className="card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 lg:px-6">
                <h2 className="font-display text-[20px] font-semibold">Grade de chamada</h2>
                <ul className="flex gap-3 text-sm text-ink-2">
                  {SITUACOES.map((s, i) => (
                    <li key={s.v} className="flex items-center gap-1.5">
                      <span aria-hidden="true" className={`flex size-5 items-center justify-center rounded text-[11px] font-bold ${SERIES[i].bg} text-white`}>{s.letra}</span>
                      {s.r}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm tabular-nums">
                  <thead className="text-muted">
                    <tr>
                      <th className="sticky left-0 bg-surface px-5 py-2.5 font-semibold lg:px-6">Componente</th>
                      {encontros.map((e) => (
                        <th key={e.id} className="px-1.5 py-2.5 text-center font-semibold" title={`${rotuloTipo(e.tipo)} de ${e.data.slice(8, 10)}/${e.data.slice(5, 7)}`}>
                          {e.data.slice(8, 10)}
                          <span className="block text-[11px] font-normal">{rotuloTipo(e.tipo).slice(0, 3).toLowerCase()}</span>
                        </th>
                      ))}
                      <th className="px-4 py-2.5 text-right font-semibold">% mês</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pessoas.map((p) => (
                      <tr key={p.id} className="border-t border-line-soft">
                        <th scope="row" className="sticky left-0 max-w-44 truncate bg-surface px-5 py-2 font-semibold text-ink lg:px-6">{p.nome}</th>
                        {encontros.map((e) => {
                          const s = marca.get(`${p.id}-${e.id}`);
                          const info = SITUACOES.find((x) => x.v === s);
                          return (
                            <td key={e.id} className="px-1.5 py-2 text-center">
                              {info ? (
                                <span title={info.r} className={`mx-auto flex size-7 items-center justify-center rounded-md text-xs font-bold ${CELULA[info.v]}`}>
                                  {info.letra}
                                </span>
                              ) : (
                                <span className="text-muted" title="Sem marcação">·</span>
                              )}
                            </td>
                          );
                        })}
                        <td className={`px-4 py-2 text-right font-semibold ${p.taxa !== null && p.taxa < 0.7 ? 'text-gold' : ''}`}>{pct(p.taxa)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </Conteudo>
    </Pagina>
  );
}

export default function Page({ searchParams }: PageProps<'/frequencia/mes'>) {
  return (
    <Suspense fallback={<Carregando />}>
      <Mes searchParams={searchParams} />
    </Suspense>
  );
}
