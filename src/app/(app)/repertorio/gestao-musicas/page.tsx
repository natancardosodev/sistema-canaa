import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { exigirModulo, podeEditar, podeExcluir } from '@/core/auth';
import { buscarMusica, catalogo, contarMusicas, listarMusicas, POR_PAGINA, proximoNumero } from '@/modulos/repertorio/dados';
import { Carregando, Conteudo, PageHeader, Pagina } from '@/components/shell/PageHeader';
import { IconPlus, IconSearch, IconX } from '@/components/icons';
import { MusicaForm } from './MusicaForm';
import { ListaMusicas } from './ListaMusicas';

export const metadata: Metadata = { title: 'Gestão de músicas' };

type SP = Awaited<PageProps<'/repertorio/gestao-musicas'>['searchParams']>;
const str = (v: SP[string]) => (typeof v === 'string' ? v : '');

function url(sp: { q?: string; situacao?: string; pagina?: number; editar?: number; nova?: boolean }) {
  const p = new URLSearchParams();
  if (sp.q) p.set('q', sp.q);
  if (sp.situacao && sp.situacao !== 'ativas') p.set('situacao', sp.situacao);
  if (sp.pagina && sp.pagina > 1) p.set('pagina', String(sp.pagina));
  if (sp.editar) p.set('editar', String(sp.editar));
  if (sp.nova) p.set('nova', '1');
  const s = p.toString();
  return `/repertorio/gestao-musicas${s ? `?${s}` : ''}`;
}

async function Gestao({ searchParams }: { searchParams: PageProps<'/repertorio/gestao-musicas'>['searchParams'] }) {
  const u = await exigirModulo('repertorio');
  const editor = podeEditar(u, 'repertorio');
  const sp = await searchParams;
  const q = str(sp.q);
  const situacao = ['ativas', 'inativas', 'todas'].includes(str(sp.situacao)) ? str(sp.situacao) : 'ativas';
  const editarId = editor ? Number(str(sp.editar)) || 0 : 0;
  const nova = editor && str(sp.nova) === '1';
  const ctx = { q, situacao };

  const [{ linhas, total }, contagem, nomes, proximo, editando] = await Promise.all([
    listarMusicas({ ...ctx, pagina: 1 }),
    contarMusicas(),
    catalogo(),
    proximoNumero(),
    editarId ? buscarMusica(editarId) : null,
  ]);
  const painelAberto = nova || !!editando;
  const SEG = [
    { v: 'ativas', r: 'Ativas', n: contagem.ativas },
    { v: 'inativas', r: 'Inativas', n: contagem.inativas },
    { v: 'todas', r: 'Todas', n: contagem.ativas + contagem.inativas },
  ];

  return (
    <Pagina>
      <PageHeader secao="Repertório" icone="music"
        titulo="Gestão de músicas"
        tituloCurto="Músicas"
        subtitulo={`${contagem.ativas} ${contagem.ativas === 1 ? 'ativa' : 'ativas'} e ${contagem.inativas} ${contagem.inativas === 1 ? 'inativa' : 'inativas'}. Só as ativas aparecem no registro de cultos.`}
        acao={
          editor && <Link href={url({ ...ctx, nova: true })} className="btn-primary xl:hidden">
            <IconPlus size={18} />Nova música
          </Link>
        }
        acaoMobile={
          editor && <Link href={url({ ...ctx, nova: true })} className="inline-flex h-11 items-center gap-1.5 rounded-[10px] border border-link bg-surface px-3.5 text-[15px] font-semibold text-link">
            <IconPlus size={18} />Nova
          </Link>
        }
      />
      <Conteudo>
        {str(sp.numeracao) !== '' && (
          <p role="status" className="rounded-lg bg-brand-soft px-3.5 py-3 text-sm font-medium text-brand-ink">
            {Number(str(sp.numeracao)) === 1 ? 'Numeração salva: 1 música mudou de número.' : `Numeração salva: ${Number(str(sp.numeracao)) || 0} músicas mudaram de número.`}
          </p>
        )}
        <div className="flex flex-col items-start gap-6 xl:flex-row">
          <section className="w-full min-w-0 flex-1 lg:card lg:overflow-hidden">
            <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center lg:border-b lg:border-line lg:p-4">
              <form action="/repertorio/gestao-musicas" className="flex flex-1 lg:min-w-64" role="search">
                {situacao !== 'ativas' && <input type="hidden" name="situacao" value={situacao} />}
                <label className="flex h-12 flex-1 items-center gap-2.5 rounded-[10px] border border-field bg-surface px-3.5 text-muted focus-within:border-brand lg:h-11">
                  <IconSearch size={18} />
                  <span className="sr-only">Buscar música</span>
                  <input name="q" type="search" defaultValue={q} placeholder="Buscar por número ou nome…" className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none lg:text-[15px]" />
                </label>
              </form>
              <div role="group" aria-label="Situação" className="flex rounded-[10px] bg-subtle p-1 lg:bg-subtle">
                {SEG.map((s) => (
                  <Link
                    key={s.v}
                    href={url({ q, situacao: s.v })}
                    aria-current={situacao === s.v ? 'true' : undefined}
                    className={`flex h-10 flex-1 items-center justify-center rounded-lg px-3.5 text-sm lg:h-9 ${situacao === s.v ? 'bg-surface font-semibold shadow-sm' : 'text-ink-2'}`}
                  >
                    {s.r} ({s.n})
                  </Link>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 px-1 pt-1 lg:px-4">
              <span className="text-sm text-muted">{total} {total === 1 ? 'música' : 'músicas'}</span>
              {editor && <Link href="/repertorio/gestao-musicas/numeracao" className="link min-h-11 content-center text-[15px]">Reorganizar a numeração</Link>}
            </div>
            <ListaMusicas key={`${q}|${situacao}`} inicial={linhas} total={total} ctx={{ q, situacao }} porPagina={POR_PAGINA} podeEditar={editor} podeExcluir={podeExcluir(u)} />
          </section>

          {/* Painel do formulário: lateral no computador, folha inferior no celular */}
          {editor && <div className={`${painelAberto ? 'fixed inset-0 z-40 flex flex-col justify-end bg-black/55 lg:items-center lg:justify-center' : 'hidden'} xl:static xl:z-auto xl:block xl:w-[340px] xl:shrink-0 xl:bg-transparent`}>
            <Link href={url(ctx)} aria-label="Fechar" tabIndex={-1} className="absolute inset-0 xl:hidden" />
            <section className="relative max-h-[90dvh] w-full overflow-y-auto rounded-t-[20px] bg-surface px-5 pt-3 pb-7 lg:max-w-md lg:rounded-[14px] lg:p-6 xl:max-h-none xl:card">
              <div className="mx-auto mb-3 h-[5px] w-10 rounded-full bg-field lg:hidden" />
              <Link href={url(ctx)} aria-label="Fechar" className="absolute top-3 right-3 flex size-11 items-center justify-center rounded-[10px] text-muted xl:hidden">
                <IconX size={18} />
              </Link>
              <MusicaForm musica={editando} proximoNumero={proximo} nomes={nomes} />
            </section>
          </div>}
        </div>
      </Conteudo>
    </Pagina>
  );
}

export default function Page(props: PageProps<'/repertorio/gestao-musicas'>) {
  return (
    <Suspense fallback={<Carregando />}>
      <Gestao searchParams={props.searchParams} />
    </Suspense>
  );
}
