import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { exigirModulo, podeExcluir } from '@/core/auth';
import { buscarEncontro, listaDaChamada, ultimosEncontros } from '@/modulos/frequencia/dados';
import { ehTipo, pct, rotuloTipo, type TipoEncontro } from '@/modulos/frequencia/constantes';
import { excluirEncontro } from '@/modulos/frequencia/acoes/chamada';
import { br, dataValida, diaSemana, hojeISO } from '@/lib/datas';
import { BotaoConfirmar } from '@/components/BotaoConfirmar';
import { Carregando, Conteudo, PageHeader, Pagina } from '@/components/shell/PageHeader';
import { ChamadaForm } from './ChamadaForm';

export const metadata: Metadata = { title: 'Registrar presença' };

const str = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

/** Domingo é dia de culto; nos outros dias o mais comum é ensaio. */
function tipoPadrao(data: string): TipoEncontro {
  return diaSemana(data) === 'Dom' ? 'CULTO' : 'ENSAIO';
}

async function Chamada({ searchParams }: { searchParams: PageProps<'/frequencia/chamada'>['searchParams'] }) {
  const u = await exigirModulo('frequencia', 'EDITOR');
  const sp = await searchParams;
  const hoje = hojeISO();
  const data = dataValida(str(sp.data)) && str(sp.data) <= hoje ? str(sp.data) : hoje;
  const tipo = ehTipo(str(sp.tipo)) ? (str(sp.tipo) as TipoEncontro) : tipoPadrao(data);
  const encontro = await buscarEncontro(data, tipo);
  const [lista, ultimos] = await Promise.all([listaDaChamada(encontro?.id ?? null), ultimosEncontros(6)]);

  return (
    <Pagina>
      <PageHeader secao="Frequência" icone="check" titulo="Registrar presença" tituloCurto="Chamada" subtitulo="Escolha o encontro e marque quem veio. Se a chamada já existe, ela abre para editar." />
      <Conteudo>
        {str(sp.salvo) && (
          <p role="status" className="rounded-lg bg-ok-soft px-3.5 py-3 text-sm font-medium text-ok">
            ✓ Chamada de {rotuloTipo(tipo).toLowerCase()} de {br(data).slice(0, 5)} salva.
          </p>
        )}
        {str(sp.excluido) && <p role="status" className="rounded-lg bg-brand-soft px-3.5 py-3 text-sm font-medium text-brand-ink">Chamada excluída.</p>}
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-8">
          <ChamadaForm
            key={`${tipo}-${data}-${encontro?.atualizadoEm.getTime() ?? 0}`}
            tipo={tipo}
            data={data}
            hoje={hoje}
            existente={encontro ? { descricao: encontro.descricao, marcas: encontro.presencas } : null}
            componentes={lista}
          />
          <aside className="flex flex-col gap-4">
            <section aria-labelledby="ultimos" className="card p-5">
              <h2 id="ultimos" className="mb-3 font-display text-[20px] font-semibold">Últimos registros</h2>
              {ultimos.length ? (
                <ul className="flex flex-col divide-y divide-line-soft">
                  {ultimos.map((x) => {
                    const atual = x.data === data && x.tipo === tipo;
                    return (
                      <li key={x.id}>
                        <Link
                          href={`/frequencia/chamada?tipo=${x.tipo}&data=${x.data}`}
                          aria-current={atual ? 'page' : undefined}
                          className={`flex items-center justify-between gap-3 rounded-lg px-2 py-2.5 hover:bg-subtle ${atual ? 'bg-brand-soft' : ''}`}
                        >
                          <span className="min-w-0">
                            <span className="block font-semibold">{rotuloTipo(x.tipo)}</span>
                            <span className="block truncate text-sm text-muted">
                              {diaSemana(x.data)}, {br(x.data).slice(0, 5)}
                              {x.descricao && ` · ${x.descricao}`}
                            </span>
                          </span>
                          <span className="shrink-0 text-sm font-semibold tabular-nums">{pct(x.total ? x.presentes / x.total : null)}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-sm text-muted">Nenhuma chamada registrada ainda.</p>
              )}
            </section>
            {encontro && podeExcluir(u) && (
              <form action={excluirEncontro} className="card p-5">
                <input type="hidden" name="id" value={encontro.id} />
                <p className="mb-3 text-sm text-muted">Excluir apaga esta chamada inteira. Para corrigir uma marcação, edite e salve de novo.</p>
                <BotaoConfirmar mensagem={`Excluir a chamada de ${rotuloTipo(tipo).toLowerCase()} de ${br(data)}?`} className="btn-secondary w-full text-warn">
                  Excluir esta chamada
                </BotaoConfirmar>
              </form>
            )}
          </aside>
        </div>
      </Conteudo>
    </Pagina>
  );
}

export default function Page({ searchParams }: PageProps<'/frequencia/chamada'>) {
  return (
    <Suspense fallback={<Carregando />}>
      <Chamada searchParams={searchParams} />
    </Suspense>
  );
}
