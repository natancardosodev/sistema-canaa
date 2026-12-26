import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { exigirModulo, podeEditar } from '@/core/auth';
import { contarPorGrupo, listarComponentes } from '@/modulos/componentes/dados';
import { NAIPES, mascararTelefone, rotuloSituacao } from '@/modulos/componentes/constantes';
import { IconPlus, IconSearch } from '@/components/icons';
import { Carregando, Conteudo, PageHeader, Pagina } from '@/components/shell/PageHeader';
import { SelectFiltro } from '@/components/SelectFiltro';

export const metadata: Metadata = { title: 'Componentes' };

const str = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

function iniciais(nome: string) {
  const p = nome.trim().split(/\s+/);
  return ((p[0]?.[0] ?? '') + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase();
}

async function Cadastro({ searchParams }: { searchParams: PageProps<'/componentes/cadastro'>['searchParams'] }) {
  const u = await exigirModulo('componentes');
  const editor = podeEditar(u, 'componentes');
  const sp = await searchParams;
  const q = str(sp.q);
  const grupo = ['ativos', 'afastados', 'todos'].includes(str(sp.grupo)) ? str(sp.grupo) : 'ativos';
  const instrumento = str(sp.instrumento);
  const [lista, contagem] = await Promise.all([listarComponentes({ q, grupo, instrumento }, editor), contarPorGrupo()]);

  const url = (p: Record<string, string>) => {
    const s = new URLSearchParams({ ...(q && { q }), ...(grupo !== 'ativos' && { grupo }), ...(instrumento && { instrumento }), ...p });
    for (const [k, v] of [...s]) if (!v) s.delete(k);
    const t = s.toString();
    return `/componentes/cadastro${t ? `?${t}` : ''}`;
  };
  const SEG = [
    { v: 'ativos', r: 'Ativos', n: contagem.ativos },
    { v: 'afastados', r: 'Afastados', n: contagem.afastados },
    { v: 'todos', r: 'Todos', n: contagem.todos },
  ];

  return (
    <Pagina>
      <PageHeader
        secao="Componentes"
        icone="users"
        titulo="Cadastro de componentes"
        tituloCurto="Componentes"
        subtitulo={`${contagem.ativos} ${contagem.ativos === 1 ? 'componente ativo' : 'componentes ativos'}. Afastados saem da chamada, mas o histórico continua.`}
        acao={editor && <Link href="/componentes/cadastro/novo" className="btn-primary"><IconPlus size={18} />Novo componente</Link>}
        acaoMobile={
          editor && (
            <Link href="/componentes/cadastro/novo" className="inline-flex h-11 items-center gap-1.5 rounded-[10px] border border-link bg-surface px-3.5 text-[15px] font-semibold text-link">
              <IconPlus size={18} />Novo
            </Link>
          )
        }
      />
      <Conteudo>
        {str(sp.salvo) && <p role="status" className="rounded-lg bg-brand-soft px-3.5 py-3 text-sm font-medium text-brand-ink">Cadastro de {str(sp.salvo)} salvo.</p>}
        {str(sp.excluido) && <p role="status" className="rounded-lg bg-brand-soft px-3.5 py-3 text-sm font-medium text-brand-ink">Componente excluído.</p>}

        <section className="flex flex-col gap-3 lg:card lg:gap-0 lg:overflow-hidden">
          <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center lg:border-b lg:border-line lg:p-4">
            <form action="/componentes/cadastro" className="flex flex-1 lg:min-w-64" role="search">
              {grupo !== 'ativos' && <input type="hidden" name="grupo" value={grupo} />}
              {instrumento && <input type="hidden" name="instrumento" value={instrumento} />}
              <label className="flex h-12 flex-1 items-center gap-2.5 rounded-[10px] border border-field bg-surface px-3.5 text-muted focus-within:border-brand lg:h-11">
                <IconSearch size={18} />
                <span className="sr-only">Buscar componente</span>
                <input name="q" type="search" defaultValue={q} placeholder="Buscar pelo nome…" className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none lg:text-[15px]" />
              </label>
            </form>
            <SelectFiltro
              rotulo="Instrumento"
              param="instrumento"
              valor={instrumento}
              opcoes={[{ valor: '', rotulo: 'Todos os instrumentos' }, ...NAIPES.flatMap((n) => n.instrumentos.map((i) => ({ valor: i, rotulo: i, grupo: n.naipe })))]}
              className="lg:w-60"
            />
            <div role="group" aria-label="Situação" className="flex rounded-[10px] bg-subtle p-1">
              {SEG.map((s) => (
                <Link
                  key={s.v}
                  href={url({ grupo: s.v === 'ativos' ? '' : s.v })}
                  aria-current={grupo === s.v ? 'true' : undefined}
                  className={`flex h-10 flex-1 items-center justify-center rounded-lg px-3.5 text-sm whitespace-nowrap lg:h-9 ${grupo === s.v ? 'bg-surface font-semibold shadow-sm' : 'text-ink-2'}`}
                >
                  {s.r} ({s.n})
                </Link>
              ))}
            </div>
          </div>

          <p className="px-1 text-sm text-muted lg:px-4 lg:pt-3">
            {lista.length} {lista.length === 1 ? 'componente' : 'componentes'}
            {(q || instrumento) && <> · <Link href={url({ q: '', instrumento: '' })} className="link">limpar filtros</Link></>}
          </p>

          <ul className="flex flex-col">
            {lista.map((c) => {
              const principal = c.instrumentos.find((i) => i.principal)?.instrumento ?? c.instrumentos[0]?.instrumento;
              const outros = c.instrumentos.filter((i) => i.instrumento !== principal).map((i) => i.instrumento);
              const conteudo = (
                <>
                  <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-subtle text-[13px] font-semibold">
                    {iniciais(c.nomeCurto || c.nome)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span className="font-semibold">{c.nomeCurto || c.nome}</span>
                      {c.nomeCurto && <span className="truncate text-sm text-muted">{c.nome}</span>}
                    </div>
                    <div className="text-sm text-ink-2">
                      {principal ?? 'Sem instrumento'}
                      {outros.length > 0 && <span className="text-muted"> e {outros.join(', ')}</span>}
                      {c.instrumentoDaIgreja && <span className="text-muted"> · instrumento da igreja</span>}
                    </div>
                    {editor && c.incompleto && <div className="text-sm text-gold">Falta {!c.nascimento && !c.telefone ? 'nascimento e telefone' : !c.nascimento ? 'data de nascimento' : 'telefone'}</div>}
                  </div>
                  {editor && (
                    <div className="hidden shrink-0 text-right text-sm text-muted sm:block">
                      <div>{mascararTelefone(c.telefone)}</div>
                      <div>{c.idade !== null ? `${c.idade} anos` : ''}</div>
                    </div>
                  )}
                  <span className={`chip shrink-0 ${c.situacao === 'AFASTADO' ? '' : c.situacao === 'INTEGRANTE' ? 'bg-brand-soft! text-brand-ink!' : 'bg-ok-soft! text-ok!'}`}>{rotuloSituacao(c.situacao)}</span>
                </>
              );
              const classe = `flex items-center gap-3 border-t border-line px-1 py-3 lg:px-4 ${c.situacao === 'AFASTADO' ? 'opacity-75' : ''}`;
              return (
                <li key={c.id}>
                  {editor ? (
                    <Link href={`/componentes/cadastro/${c.id}`} className={`${classe} hover:bg-subtle/60`} aria-label={`Editar ${c.nomeCurto || c.nome}`}>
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
                {contagem.todos === 0 ? (editor ? 'Nenhum componente cadastrado ainda. Comece em "Novo componente".' : 'Nenhum componente cadastrado ainda.') : 'Ninguém encontrado com esses filtros.'}
              </li>
            )}
          </ul>
        </section>
      </Conteudo>
    </Pagina>
  );
}

export default function Page(props: PageProps<'/componentes/cadastro'>) {
  return (
    <Suspense fallback={<Carregando />}>
      <Cadastro searchParams={props.searchParams} />
    </Suspense>
  );
}
