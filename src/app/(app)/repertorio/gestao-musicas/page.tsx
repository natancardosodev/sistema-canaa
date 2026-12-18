import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { exigirModulo } from '@/core/auth';
import { buscarMusica, catalogo, contarMusicas, listarMusicas, POR_PAGINA, proximoNumero, type MusicaLinha } from '@/modulos/repertorio/dados';
import { alternarAtivo, excluirMusica } from '@/modulos/repertorio/acoes/musicas';
import { br } from '@/lib/datas';
import { Carregando, Conteudo, PageHeader, Pagina } from '@/components/shell/PageHeader';
import { BotaoConfirmar } from '@/components/BotaoConfirmar';
import { IconArchive, IconEdit, IconPlus, IconRestore, IconSearch, IconTrash, IconX } from '@/components/icons';
import { MusicaForm } from './MusicaForm';

export const metadata: Metadata = { title: 'Gestão de músicas' };

type SP = Awaited<PageProps<'/repertorio/gestao-musicas'>['searchParams']>;
const str = (v: SP[string]) => (typeof v === 'string' ? v : '');

function separarNome(nome: string) {
  const m = nome.match(/^(.*?)\s*(\(HC\s*\d+\))\s*$/i);
  return m ? { principal: m[1], extra: m[2] } : { principal: nome, extra: '' };
}

function Nome({ nome }: { nome: string }) {
  const { principal, extra } = separarNome(nome);
  return <>{principal}{extra && <span className="font-medium text-muted"> {extra}</span>}</>;
}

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

function Acoes({ m, ctx, menu }: { m: MusicaLinha; ctx: { q: string; situacao: string; pagina: number }; menu?: boolean }) {
  const cls = menu
    ? 'flex w-full cursor-pointer items-center gap-2.5 px-4 py-3 text-left text-[15px] hover:bg-ground'
    : 'inline-flex size-9 cursor-pointer items-center justify-center rounded-lg border border-line bg-white text-muted hover:text-ink';
  return (
    <>
      <Link href={url({ ...ctx, editar: m.id })} className={cls} aria-label={menu ? undefined : `Editar ${m.nome}`} title="Editar">
        <IconEdit size={16} />{menu && 'Editar'}
      </Link>
      {m.vezes === 0 ? (
        <form action={excluirMusica} className={menu ? '' : 'contents'}>
          <input type="hidden" name="id" value={m.id} />
          <BotaoConfirmar mensagem={`Excluir "${m.nome}"? Ela nunca foi tocada, então nada do histórico é afetado.`} className={`${cls} ${menu ? 'text-warn' : ''}`} aria-label={menu ? undefined : `Excluir ${m.nome}`} title="Excluir">
            <IconTrash size={16} />{menu && 'Excluir'}
          </BotaoConfirmar>
        </form>
      ) : (
        <form action={alternarAtivo} className={menu ? '' : 'contents'}>
          <input type="hidden" name="id" value={m.id} />
          <button className={cls} aria-label={menu ? undefined : `${m.ativo ? 'Desativar' : 'Reativar'} ${m.nome}`} title={m.ativo ? 'Desativar' : 'Reativar'}>
            {m.ativo ? <IconArchive size={16} /> : <IconRestore size={16} />}
            {menu && (m.ativo ? 'Desativar' : 'Reativar')}
          </button>
        </form>
      )}
    </>
  );
}

async function Gestao({ searchParams }: { searchParams: PageProps<'/repertorio/gestao-musicas'>['searchParams'] }) {
  await exigirModulo('repertorio');
  const sp = await searchParams;
  const q = str(sp.q);
  const situacao = ['ativas', 'inativas', 'todas'].includes(str(sp.situacao)) ? str(sp.situacao) : 'ativas';
  const pagina = Math.max(1, Number(str(sp.pagina)) || 1);
  const editarId = Number(str(sp.editar)) || 0;
  const nova = str(sp.nova) === '1';
  const ctx = { q, situacao, pagina };

  const [{ linhas, total }, contagem, nomes, proximo, editando] = await Promise.all([
    listarMusicas(ctx),
    contarMusicas(),
    catalogo(),
    proximoNumero(),
    editarId ? buscarMusica(editarId) : null,
  ]);
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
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
        subtitulo={`Catálogo usado no cadastro das apresentações · ${contagem.ativas} músicas ativas`}
        acao={
          <Link href={url({ ...ctx, nova: true })} className="btn-primary xl:hidden">
            <IconPlus size={18} />Nova música
          </Link>
        }
        acaoMobile={
          <Link href={url({ ...ctx, nova: true })} className="inline-flex h-11 items-center gap-1.5 rounded-[10px] bg-white px-3.5 text-[15px] font-semibold text-night">
            <IconPlus size={18} />Nova
          </Link>
        }
      />
      <Conteudo>
        <div className="flex flex-col items-start gap-6 xl:flex-row">
          <section className="w-full min-w-0 flex-1 lg:card lg:overflow-hidden">
            <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center lg:border-b lg:border-line lg:p-4">
              <form action="/repertorio/gestao-musicas" className="flex flex-1 lg:min-w-64" role="search">
                {situacao !== 'ativas' && <input type="hidden" name="situacao" value={situacao} />}
                <label className="flex h-12 flex-1 items-center gap-2.5 rounded-[10px] border border-field bg-white px-3.5 text-muted focus-within:border-brand lg:h-11">
                  <IconSearch size={18} />
                  <span className="sr-only">Buscar música</span>
                  <input name="q" type="search" defaultValue={q} placeholder="Buscar por número ou nome…" className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none lg:text-[15px]" />
                </label>
              </form>
              <div role="group" aria-label="Situação" className="flex rounded-[10px] bg-[#e9ecf3] p-1 lg:bg-[#f1f3f8]">
                {SEG.map((s) => (
                  <Link
                    key={s.v}
                    href={url({ q, situacao: s.v })}
                    aria-current={situacao === s.v ? 'true' : undefined}
                    className={`flex h-10 flex-1 items-center justify-center rounded-lg px-3.5 text-sm lg:h-9 ${situacao === s.v ? 'bg-white font-semibold shadow-sm' : 'text-[#3b4354]'}`}
                  >
                    {s.r}{situacao === s.v ? ` · ${s.n}` : ''}
                  </Link>
                ))}
              </div>
            </div>

            {linhas.length === 0 ? (
              <p className="px-4 py-10 text-center text-muted">{q ? `Nenhuma música encontrada para "${q}".` : 'Nenhuma música aqui.'}</p>
            ) : (
              <>
                {/* Tabela: tablet e computador */}
                <div className="hidden overflow-x-auto md:block max-lg:mt-3 max-lg:card">
                  <table className="w-full min-w-[640px] border-separate border-spacing-0">
                    <thead>
                      <tr className="text-left text-xs font-semibold tracking-wide text-muted uppercase">
                        <th scope="col" className="w-[10%] border-b border-line bg-[#f8f9fc] px-4 py-3">Nº</th>
                        <th scope="col" className="w-[44%] border-b border-line bg-[#f8f9fc] px-4 py-3">Nome</th>
                        <th scope="col" className="w-[12%] border-b border-line bg-[#f8f9fc] px-4 py-3">Tocada</th>
                        <th scope="col" className="w-[16%] border-b border-line bg-[#f8f9fc] px-4 py-3">Última vez</th>
                        <th scope="col" className="w-[18%] border-b border-line bg-[#f8f9fc] px-4 py-3 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="text-[15px]">
                      {linhas.map((m) => (
                        <tr key={m.id} className={`[&>*]:border-b [&>*]:border-line-soft [&:last-child>*]:border-0 ${m.ativo ? '' : 'text-muted'}`}>
                          <td className="px-4 py-3.5 text-muted tabular-nums">{String(m.numero).padStart(3, '0')}</td>
                          <th scope="row" className="px-4 py-3.5 text-left font-semibold">
                            <Nome nome={m.nome} />
                            {!m.ativo && <span className="chip ml-2 align-middle">Inativa</span>}
                          </th>
                          <td className={`px-4 py-3.5 tabular-nums ${m.vezes ? '' : 'text-muted'}`}>{m.vezes}×</td>
                          <td className="px-4 py-3.5 text-muted">{m.ultima ? br(m.ultima) : 'Nunca tocada'}</td>
                          <td className="px-4 py-3.5 text-right">
                            <div className="inline-flex gap-2"><Acoes m={m} ctx={ctx} /></div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {/* Cartões: celular */}
                <ul className="mt-3 flex flex-col gap-2 md:hidden">
                  {linhas.map((m) => (
                    <li key={m.id} className="card flex items-center gap-3 py-3 pr-1.5 pl-3.5">
                      <span className="w-[30px] text-[13px] text-muted tabular-nums">{String(m.numero).padStart(3, '0')}</span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[15px] font-semibold"><Nome nome={m.nome} />{!m.ativo && <span className="chip ml-2">Inativa</span>}</div>
                        <div className={`mt-0.5 text-[13px] ${m.vezes ? 'text-muted' : 'text-warn'}`}>
                          {m.vezes ? `${m.vezes}× · última ${br(m.ultima)}` : 'Nunca tocada'}
                        </div>
                      </div>
                      <details className="relative">
                        <summary aria-label={`Opções de ${m.nome}`} className="flex size-11 cursor-pointer list-none items-center justify-center rounded-[10px] text-muted [&::-webkit-details-marker]:hidden">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="12" cy="19" r="1.8" /></svg>
                        </summary>
                        <div className="absolute top-11 right-0 z-10 w-44 overflow-hidden rounded-xl border border-line bg-white shadow-lg">
                          <Acoes m={m} ctx={ctx} menu />
                        </div>
                      </details>
                    </li>
                  ))}
                </ul>
              </>
            )}

            {paginas > 1 && (
              <nav aria-label="Páginas" className="flex items-center justify-between gap-3 px-1 py-3.5 text-sm text-muted lg:border-t lg:border-line lg:px-4">
                <span>Mostrando {(pagina - 1) * POR_PAGINA + 1}–{Math.min(pagina * POR_PAGINA, total)} de {total}</span>
                <div className="flex gap-2">
                  {pagina > 1 ? <Link className="btn-secondary h-9! px-3.5! text-sm!" href={url({ ...ctx, pagina: pagina - 1 })}>Anterior</Link> : <span className="btn-secondary h-9! px-3.5! text-sm! opacity-50">Anterior</span>}
                  {pagina < paginas ? <Link className="btn-secondary h-9! px-3.5! text-sm!" href={url({ ...ctx, pagina: pagina + 1 })}>Próxima</Link> : <span className="btn-secondary h-9! px-3.5! text-sm! opacity-50">Próxima</span>}
                </div>
              </nav>
            )}
          </section>

          {/* Painel do formulário: lateral no computador, folha inferior no celular */}
          <div className={`${painelAberto ? 'fixed inset-0 z-40 flex flex-col justify-end bg-night/55 lg:items-center lg:justify-center' : 'hidden'} xl:static xl:z-auto xl:block xl:w-[340px] xl:shrink-0 xl:bg-transparent`}>
            <Link href={url(ctx)} aria-label="Fechar" tabIndex={-1} className="absolute inset-0 xl:hidden" />
            <section className="relative max-h-[90dvh] w-full overflow-y-auto rounded-t-[20px] bg-white px-5 pt-3 pb-7 lg:max-w-md lg:rounded-[14px] lg:p-6 xl:max-h-none xl:card">
              <div className="mx-auto mb-3 h-[5px] w-10 rounded-full bg-field lg:hidden" />
              <Link href={url(ctx)} aria-label="Fechar" className="absolute top-3 right-3 flex size-11 items-center justify-center rounded-[10px] text-muted xl:hidden">
                <IconX size={18} />
              </Link>
              <MusicaForm musica={editando} proximoNumero={proximo} nomes={nomes} />
            </section>
          </div>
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
