import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { exigirAdminGeral } from '@/core/auth';
import { autoresDaAuditoria, listarAuditoria, type FiltroAuditoria } from '@/core/dados-auditoria';
import { MODULOS, buscarModulo } from '@/modulos';
import { dataValida } from '@/lib/datas';
import { Carregando, Conteudo, PageHeader, Pagina } from '@/components/shell/PageHeader';

export const metadata: Metadata = { title: 'Auditoria' };

type SP = Awaited<PageProps<'/admin/auditoria'>['searchParams']>;
const str = (v: SP[string]) => (Array.isArray(v) ? v[0] : v)?.trim() ?? '';

const ACOES = [
  { v: 'CRIOU', r: 'Criou', classe: 'bg-ok-soft text-ok' },
  { v: 'EDITOU', r: 'Editou', classe: 'bg-brand-soft text-brand-ink' },
  { v: 'EXCLUIU', r: 'Excluiu', classe: 'bg-warn-soft text-warn' },
] as const;

const fmt = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });
const nomeModulo = (m: string) => (m === 'admin' ? 'Usuários e acessos' : (buscarModulo(m)?.nome ?? m));

async function Auditoria({ searchParams }: { searchParams: PageProps<'/admin/auditoria'>['searchParams'] }) {
  await exigirAdminGeral();
  const sp = await searchParams;
  const f: FiltroAuditoria = {
    usuario: Number(str(sp.usuario)) || undefined,
    modulo: [...MODULOS.map((m) => m.id as string), 'admin'].includes(str(sp.modulo)) ? str(sp.modulo) : undefined,
    acao: ACOES.find((x) => x.v === str(sp.acao))?.v,
    de: dataValida(str(sp.de)) ? str(sp.de) : undefined,
    ate: dataValida(str(sp.ate)) ? str(sp.ate) : undefined,
    q: str(sp.q).slice(0, 100) || undefined,
  };
  const pagina = Math.min(40, Math.max(1, Number(str(sp.pagina)) || 1));
  const [{ linhas, temMais, total }, autores] = await Promise.all([listarAuditoria(f, pagina), autoresDaAuditoria()]);
  const filtrando = Object.values(f).some(Boolean);
  const mais = new URLSearchParams(Object.entries({ ...Object.fromEntries(Object.entries(sp).filter(([, v]) => typeof v === 'string')), pagina: String(pagina + 1) }) as [string, string][]);

  return (
    <Pagina>
      <PageHeader secao="Administração" titulo="Auditoria" subtitulo="Quem criou, editou ou excluiu cada registro, e quando. Só o admin geral vê esta tela." />
      <Conteudo>
        <form method="get" className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))_auto_auto] lg:items-end lg:p-5">
          <label className="flex flex-col gap-1.5">
            <span className="label">Buscar</span>
            <input name="q" defaultValue={f.q} placeholder="Nome, e-mail ou registro" className="input" />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="label">Quem</span>
            <select name="usuario" defaultValue={f.usuario ?? ''} className="input">
              <option value="">Todos</option>
              {autores
                .filter((x) => x.id)
                .map((x) => (
                  <option key={x.email} value={x.id!}>
                    {x.nome ? `${x.nome} (${x.email})` : x.email}
                  </option>
                ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="label">Funcionalidade</span>
            <select name="modulo" defaultValue={f.modulo ?? ''} className="input">
              <option value="">Todas</option>
              {MODULOS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nome}
                </option>
              ))}
              <option value="admin">Usuários e acessos</option>
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="label">Ação</span>
            <select name="acao" defaultValue={f.acao ?? ''} className="input">
              <option value="">Todas</option>
              {ACOES.map((x) => (
                <option key={x.v} value={x.v}>
                  {x.r}
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3 sm:col-span-2 lg:col-span-1 lg:w-[19rem]">
            <label className="flex flex-col gap-1.5">
              <span className="label">De</span>
              <input type="date" name="de" defaultValue={f.de} className="input" />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="label">Até</span>
              <input type="date" name="ate" defaultValue={f.ate} className="input" />
            </label>
          </div>
          <div className="flex gap-2">
            <button className="btn-primary">Filtrar</button>
            {filtrando && (
              <Link href="/admin/auditoria" className="btn-secondary">
                Limpar
              </Link>
            )}
          </div>
        </form>

        <p className="px-1 text-sm text-muted">
          {total} {total === 1 ? 'registro' : 'registros'}
          {filtrando && ' com estes filtros'}.
        </p>

        {linhas.length ? (
          <ol className="card divide-y divide-line-soft">
            {linhas.map((l) => {
              const acao = ACOES.find((x) => x.v === l.acao)!;
              return (
                <li key={l.id} className="grid gap-x-4 gap-y-1 px-4 py-3.5 sm:grid-cols-[11.5rem_minmax(0,1fr)] lg:px-5">
                  <time dateTime={l.quando.toISOString()} className="text-sm text-muted tabular-nums">
                    {fmt.format(l.quando).replace(',', ' às')}
                  </time>
                  <div className="flex min-w-0 flex-col gap-1">
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${acao.classe}`}>{acao.r}</span>
                      <span className="text-sm font-semibold text-ink-2">
                        {l.entidade} · {nomeModulo(l.modulo)}
                      </span>
                    </p>
                    <p className="text-[15px] break-words">
                      {l.link && l.acao !== 'EXCLUIU' ? (
                        <Link href={l.link} className="hover:underline">
                          {l.descricao}
                        </Link>
                      ) : (
                        l.descricao
                      )}
                    </p>
                    <p className="text-sm text-muted">
                      por <span className="text-ink-2">{l.usuarioNome || l.usuarioEmail}</span>
                      {l.usuarioNome && <> · {l.usuarioEmail}</>}
                      {!l.usuarioId && ' (usuário removido)'}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="card p-6 text-muted">{filtrando ? 'Nada encontrado com estes filtros.' : 'Ainda não há registros. Tudo o que for criado, editado ou excluído a partir de agora aparece aqui.'}</p>
        )}
        {temMais && (
          <Link href={`/admin/auditoria?${mais}`} scroll={false} className="btn-secondary self-center">
            Carregar mais
          </Link>
        )}
      </Conteudo>
    </Pagina>
  );
}

export default function Page({ searchParams }: PageProps<'/admin/auditoria'>) {
  return (
    <Suspense fallback={<Carregando />}>
      <Auditoria searchParams={searchParams} />
    </Suspense>
  );
}
