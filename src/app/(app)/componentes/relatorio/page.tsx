import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { exigirModulo, podeEditar } from '@/core/auth';
import { FAIXAS, anosDeEntrada, indicadoresComponentes, listarComponentes } from '@/modulos/componentes/dados';
import { NAIPES, SITUACOES, mascararTelefone, rotuloSituacao } from '@/modulos/componentes/constantes';
import { br } from '@/lib/datas';
import { Carregando, Conteudo, PageHeader, Pagina } from '@/components/shell/PageHeader';
import { lerFiltros, paramsDe } from './filtros';

export const metadata: Metadata = { title: 'Relatório de componentes' };

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

function Numero({ valor, rotulo, detalhe }: { valor: string | number; rotulo: string; detalhe?: string }) {
  return (
    <div className="card flex flex-col gap-1 p-4">
      <span className="text-sm text-muted">{rotulo}</span>
      <span className="font-display text-[30px] leading-none font-semibold">{valor}</span>
      {detalhe && <span className="text-sm text-ink-2">{detalhe}</span>}
    </div>
  );
}

/** Barra horizontal com o valor escrito ao lado (uma série só, sem legenda). */
function Barra({ rotulo, valor, max, extra }: { rotulo: string; valor: number; max: number; extra?: string }) {
  return (
    <li className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 text-sm sm:grid-cols-[11rem_1fr_auto]">
      <span className="truncate text-ink-2">{rotulo}</span>
      <span className="h-3 rounded-r bg-track">
        <span className="block h-3 rounded-r-[4px] bg-serie-1" style={{ width: `${max ? Math.max(3, (valor / max) * 100) : 0}%` }} />
      </span>
      <span className="text-right tabular-nums">
        <strong>{valor}</strong>
        {extra && <span className="text-muted"> {extra}</span>}
      </span>
    </li>
  );
}

async function Relatorio({ searchParams }: { searchParams: PageProps<'/componentes/relatorio'>['searchParams'] }) {
  const u = await exigirModulo('componentes');
  const editor = podeEditar(u, 'componentes');
  const filtros = lerFiltros(await searchParams);
  const [n, lista, anos] = await Promise.all([indicadoresComponentes(), listarComponentes(filtros, editor), anosDeEntrada()]);

  const porInstrumento = NAIPES.flatMap((g) =>
    g.instrumentos.map((i) => {
      const achado = n.porInstrumento.find((x) => x.instrumento === i);
      return { naipe: g.naipe, instrumento: i, principal: achado?.principal ?? 0, total: achado?.total ?? 0 };
    }),
  ).filter((x) => x.total > 0);
  const maxInstr = Math.max(0, ...porInstrumento.map((x) => x.total));
  const faixas = FAIXAS.map((f) => ({ ...f, total: n.faixas.find((x) => x.faixa === f.valor)?.total ?? 0 })).filter((f) => f.total > 0 || f.valor !== 'sem-data');
  const maxFaixa = Math.max(0, ...faixas.map((f) => f.total));
  const exportar = `/componentes/relatorio/exportar?${paramsDe(filtros)}`;
  const temFiltro = paramsDe(filtros).toString() !== '';
  const varEntrada = n.entraramNoAno - n.entraramAnoPassado;

  return (
    <Pagina>
      <PageHeader secao="Componentes" icone="chart" titulo="Relatório de componentes" tituloCurto="Relatório" subtitulo="Números sobre quem está ativo na banda e a lista com filtros." />
      <Conteudo>
        <section aria-labelledby="numeros" className="flex flex-col gap-3">
          <h2 id="numeros" className="sr-only">Números importantes</h2>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            <Numero valor={n.ativos} rotulo="Componentes ativos" detalhe={[plural(n.integrantes, 'integrante', 'integrantes'), plural(n.alunos, 'aluno', 'alunos'), plural(n.maestros, 'maestro', 'maestros')].filter((t) => !t.startsWith('0 ')).join(', ')} />
            <Numero
              valor={n.entraramNoAno}
              rotulo={`Entraram em ${n.ano}`}
              detalhe={`Em ${n.ano - 1}: ${n.entraramAnoPassado}${varEntrada === 0 ? ', o mesmo número' : varEntrada > 0 ? `, ${varEntrada} a mais agora` : `, ${-varEntrada} a menos agora`}`}
            />
            <Numero valor={n.menores} rotulo="Menores de idade" detalhe={n.ativos ? `${Math.round((n.menores / n.ativos) * 100)}% dos ativos` : undefined} />
            <Numero
              valor={n.tempoMedio !== null ? `${String(n.tempoMedio).replace('.', ',')} anos` : '—'}
              rotulo="Tempo médio de banda"
              detalhe={n.semEntrada ? `${plural(n.semEntrada, 'ativo', 'ativos')} sem data de entrada` : undefined}
            />
            <Numero valor={n.igreja} rotulo="Usam instrumento da igreja" />
            <Numero valor={n.incompletos} rotulo="Cadastros incompletos" detalhe={n.incompletos ? 'Sem nascimento ou telefone' : 'Todos completos'} />
          </div>
        </section>

        <div className="grid gap-4 lg:grid-cols-2">
          <section aria-labelledby="instr" className="card flex flex-col gap-3 p-4 lg:p-5">
            <div>
              <h2 id="instr" className="font-display text-lg font-semibold">Por instrumento</h2>
              <p className="text-sm text-muted">Ativos que tocam cada instrumento. Entre parênteses, quantos o têm como principal.</p>
            </div>
            {porInstrumento.length ? (
              <ul className="flex flex-col gap-2.5">
                {porInstrumento.map((x) => (
                  <Barra key={x.instrumento} rotulo={x.instrumento} valor={x.total} max={maxInstr} extra={`(${x.principal})`} />
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">Nenhum instrumento cadastrado ainda.</p>
            )}
          </section>
          <section aria-labelledby="faixa" className="card flex flex-col gap-3 p-4 lg:p-5">
            <div>
              <h2 id="faixa" className="font-display text-lg font-semibold">Faixa etária</h2>
              <p className="text-sm text-muted">Componentes ativos.</p>
            </div>
            <ul className="flex flex-col gap-2.5">
              {faixas.map((f) => (
                <Barra key={f.valor} rotulo={f.rotulo} valor={f.total} max={maxFaixa} />
              ))}
            </ul>
          </section>
        </div>

        <section aria-labelledby="lista" className="flex flex-col gap-3 lg:card lg:gap-0 lg:overflow-hidden">
          <div className="flex flex-col gap-3 lg:border-b lg:border-line lg:p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="lista" className="font-display text-lg font-semibold">Lista</h2>
              <a href={exportar} className="link text-[15px]">Exportar CSV ({lista.length})</a>
            </div>
            <form action="/componentes/relatorio" className="grid grid-cols-2 gap-2.5 lg:grid-cols-[repeat(5,minmax(0,1fr))_auto] lg:items-end">
              <label className="flex flex-col gap-1.5">
                <span className="label">Situação</span>
                <select name="grupo" defaultValue={filtros.grupo} className="input">
                  <option value="ativos">Ativos</option>
                  {SITUACOES.filter((s) => s.valor !== 'AFASTADO').map((s) => <option key={s.valor} value={s.valor}>Só {s.plural.toLowerCase()}</option>)}
                  <option value="afastados">Afastados</option>
                  <option value="todos">Todos</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="label">Instrumento</span>
                <select name="instrumento" defaultValue={filtros.instrumento ?? ''} className="input">
                  <option value="">Todos</option>
                  {NAIPES.map((g) => (
                    <optgroup key={g.naipe} label={g.naipe}>
                      {g.instrumentos.map((i) => <option key={i} value={i}>{i}</option>)}
                    </optgroup>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="label">Faixa etária</span>
                <select name="faixa" defaultValue={filtros.faixa ?? ''} className="input">
                  <option value="">Todas</option>
                  {FAIXAS.map((f) => <option key={f.valor} value={f.valor}>{f.rotulo}</option>)}
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="label">Ano de entrada</span>
                <select name="ano" defaultValue={filtros.anoEntrada ?? ''} className="input">
                  <option value="">Todos</option>
                  {anos.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              </label>
              <label className="col-span-2 flex min-h-11 cursor-pointer items-center gap-2 text-[15px] lg:col-span-1 lg:mb-1">
                <input type="checkbox" name="igreja" value="1" defaultChecked={filtros.igreja} className="size-5 accent-(--prim)" />
                Instrumento da igreja
              </label>
              <div className="col-span-2 flex items-center gap-3 lg:col-span-1">
                <button type="submit" className="btn-primary">Filtrar</button>
                {temFiltro && <Link href="/componentes/relatorio" className="link text-[15px]">Limpar</Link>}
              </div>
            </form>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-[15px]">
              <thead>
                <tr className="border-b border-line bg-subtle text-left text-sm text-ink-2">
                  <th className="min-w-52 px-4 py-2.5 font-semibold">Nome</th>
                  <th className="px-4 py-2.5 font-semibold">Situação</th>
                  <th className="px-4 py-2.5 font-semibold">Instrumento</th>
                  <th className="px-4 py-2.5 font-semibold">Entrada</th>
                  {editor && <th className="px-4 py-2.5 font-semibold">Idade</th>}
                  {editor && <th className="px-4 py-2.5 font-semibold">Telefone</th>}
                </tr>
              </thead>
              <tbody>
                {lista.map((c) => (
                  <tr key={c.id} className="border-b border-line-soft last:border-0">
                    <td className="px-4 py-2.5">
                      <div className="font-semibold">{c.nomeCurto || c.nome}</div>
                      {c.nomeCurto && <div className="text-sm text-muted">{c.nome}</div>}
                    </td>
                    <td className="px-4 py-2.5">{rotuloSituacao(c.situacao)}</td>
                    <td className="px-4 py-2.5">
                      {c.instrumentos.find((i) => i.principal)?.instrumento ?? '—'}
                      {c.instrumentoDaIgreja && <span className="block text-sm text-muted">da igreja</span>}
                    </td>
                    <td className="px-4 py-2.5 tabular-nums">{c.entrada ? (c.entradaSoAno ? c.entrada.slice(0, 4) : br(c.entrada)) : '—'}</td>
                    {editor && <td className="px-4 py-2.5 tabular-nums">{c.idade ?? '—'}</td>}
                    {editor && <td className="px-4 py-2.5 whitespace-nowrap tabular-nums">{mascararTelefone(c.telefone) || '—'}</td>}
                  </tr>
                ))}
                {!lista.length && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-muted">Ninguém com esses filtros.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {!editor && <p className="px-1 py-2 text-sm text-muted lg:border-t lg:border-line lg:px-4 lg:py-3">Idade e contatos aparecem só para editores.</p>}
        </section>
      </Conteudo>
    </Pagina>
  );
}

export default function Page(props: PageProps<'/componentes/relatorio'>) {
  return (
    <Suspense fallback={<Carregando />}>
      <Relatorio searchParams={props.searchParams} />
    </Suspense>
  );
}
