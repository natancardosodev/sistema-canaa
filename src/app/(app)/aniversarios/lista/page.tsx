import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { exigirModulo, podeAcessar, podeEditar } from '@/core/auth';
import { MESES, contarAtivosSemNascimento, listarAniversariantes, type Aniversariante } from '@/modulos/aniversarios/dados';
import { hojeISO } from '@/lib/datas';
import { IconImage } from '@/components/icons';
import { Carregando, Conteudo, PageHeader, Pagina } from '@/components/shell/PageHeader';

export const metadata: Metadata = { title: 'Aniversariantes' };

const quando = (d: number) => (d === 0 ? 'Hoje' : d === 1 ? 'Amanhã' : `Em ${d} dias`);
const doisDigitos = (n: number) => String(n).padStart(2, '0');

function BotaoCartaz({ a, destaque = false }: { a: Aniversariante; destaque?: boolean }) {
  return (
    <Link
      href={`/aniversarios/cartaz?id=${a.id}`}
      aria-label={`Gerar cartaz de ${a.nome}`}
      className={
        destaque
          ? 'btn-primary inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap'
          : 'inline-flex size-11 shrink-0 items-center justify-center rounded-[10px] text-link hover:bg-subtle'
      }
    >
      <IconImage size={destaque ? 18 : 20} />
      {destaque && 'Gerar cartaz'}
    </Link>
  );
}

async function Lista() {
  const u = await exigirModulo('aniversarios');
  const editor = podeEditar(u, 'aniversarios');
  const [lista, semData] = await Promise.all([listarAniversariantes(editor), contarAtivosSemNascimento()]);
  const mesAtual = Number(hojeISO().slice(5, 7));
  const semana = lista.filter((a) => a.emDias <= 6).sort((a, b) => a.emDias - b.emDias);

  const meses: { mes: number; itens: Aniversariante[] }[] = [];
  for (const a of lista) {
    const g = meses.at(-1);
    if (g?.mes === a.mes) g.itens.push(a);
    else meses.push({ mes: a.mes, itens: [a] });
  }

  return (
    <Pagina>
      <PageHeader
        secao="Aniversários"
        icone="cake"
        titulo="Aniversariantes"
        subtitulo={`${lista.length} componentes ativos, mês a mês a partir de ${MESES[mesAtual - 1].toLowerCase()}.`}
      />
      <Conteudo className="max-w-3xl">
        <section aria-labelledby="semana" className="card flex flex-col gap-3 border-l-4 border-l-gold p-5">
          <h2 id="semana" className="font-display text-[22px] font-semibold">Nos próximos 7 dias</h2>
          {semana.length ? (
            <ul className="flex flex-col divide-y divide-line-soft">
              {semana.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0 flex-1">
                    <p className="text-[17px] font-semibold">{a.nome}</p>
                    <p className="text-sm text-muted">
                      <span className={a.emDias === 0 ? 'font-semibold text-gold' : ''}>{quando(a.emDias)}</span>, {doisDigitos(a.dia)}/{doisDigitos(a.mes)}
                      {a.instrumento && ` · ${a.instrumento}`}
                      {a.idade !== null && ` · faz ${a.idade} anos`}
                    </p>
                  </div>
                  <BotaoCartaz a={a} destaque />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[15px] text-muted">Ninguém faz aniversário nesta semana.</p>
          )}
        </section>

        {editor && semData > 0 && (
          <p className="px-1 text-sm text-muted">
            {semData === 1 ? '1 componente ativo está' : `${semData} componentes ativos estão`} sem data de nascimento e não aparece{semData === 1 ? '' : 'm'} aqui.
            {podeAcessar(u, 'componentes') && <> <Link href="/componentes/cadastro" className="link">Completar no cadastro</Link>.</>}
          </p>
        )}

        {meses.map((g) => (
          <section key={g.mes} aria-labelledby={`mes-${g.mes}`} className="card overflow-hidden">
            <h2 id={`mes-${g.mes}`} className="flex items-baseline justify-between gap-3 border-b border-line px-5 py-3.5">
              <span className="font-display text-[20px] font-semibold">
                {MESES[g.mes - 1]}
                {g.mes === mesAtual && <span className="ml-2 font-sans text-sm font-semibold text-gold">este mês</span>}
              </span>
              <span className="text-sm text-muted">{g.itens.length} {g.itens.length === 1 ? 'aniversariante' : 'aniversariantes'}</span>
            </h2>
            <ul className="divide-y divide-line-soft">
              {g.itens.map((a) => (
                <li key={a.id} className={`flex items-center gap-4 py-2 pr-2 pl-5 ${a.passou ? 'text-muted' : ''}`}>
                  <span className={`w-8 shrink-0 text-center font-display text-[22px] font-semibold tabular-nums ${a.emDias <= 6 ? 'text-gold' : ''}`}>{a.dia}</span>
                  <div className="min-w-0 flex-1 py-1">
                    <p className={`font-semibold ${a.passou ? '' : 'text-ink'}`}>{a.nome}</p>
                    <p className="text-sm text-muted">
                      {[a.instrumento, a.idade !== null && (a.passou ? `fez ${a.idade} anos` : `faz ${a.idade} anos`), a.passou && 'já passou'].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  <BotaoCartaz a={a} />
                </li>
              ))}
            </ul>
          </section>
        ))}
        {!lista.length && <p className="card p-5 text-muted">Nenhum componente ativo tem data de nascimento cadastrada.</p>}
      </Conteudo>
    </Pagina>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Carregando />}>
      <Lista />
    </Suspense>
  );
}
