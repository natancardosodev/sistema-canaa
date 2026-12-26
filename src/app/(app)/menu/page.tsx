import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ROTULO_NIVEL, exigirUsuario, papelNo } from '@/core/auth';
import type { ModuloId } from '@/modulos';
import { IconChevron, IconHistory, IconSparkle, IconUsers } from '@/components/icons';
import { SeloNovidade, VERSAO_ATUAL } from '@/components/pwa/versao';
import { Icone } from '@/components/Icone';
import { Avatar } from '@/components/shell/SidebarNav';
import { SeletorTema } from '@/components/SeletorTema';
import { montarMenu } from '@/components/shell/menu';
import { Carregando, Conteudo, PageHeader, Pagina } from '@/components/shell/PageHeader';

export const metadata: Metadata = { title: 'Menu' };

const LINHA = 'flex items-center justify-between gap-3 py-3.5 pr-4 text-base text-ink hover:bg-ground';
const SECAO = 'mx-1 mt-1 text-[15px] font-semibold text-muted';

async function Menu() {
  const u = await exigirUsuario();
  const menu = montarMenu(u);

  return (
    <Pagina>
      <PageHeader secao="Sistema Canaã" titulo="Menu" />
      <Conteudo className="max-w-xl">
        <div className="card flex items-center gap-3.5 p-4">
          <Avatar nome={u.nome} email={u.email} foto={u.foto} size={48} />
          <div className="min-w-0">
            <div className="font-semibold">{u.nome || 'Sem nome'}</div>
            <div className="truncate text-sm text-muted">{u.email} · {menu.usuario?.papel}</div>
          </div>
        </div>

        <Link href="/" className="card flex items-center justify-between px-4 py-3.5 text-base hover:bg-ground">
          Início <IconChevron size={18} className="text-muted" />
        </Link>

        {menu.modulos.length > 0 && <h2 className={SECAO}>Funcionalidades</h2>}
        {menu.modulos.map((m) =>
          m.emBreve ? (
            <section key={m.id} className="flex items-center gap-3 rounded-xl border border-dashed border-field bg-subtle/50 px-4 py-3.5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-subtle text-muted"><Icone id={m.icone} /></span>
              <div className="flex-1 font-bold text-ink-2">{m.nome}</div>
              <span className="chip bg-subtle!">Em breve</span>
            </section>
          ) : (
            <section key={m.id} className="card overflow-hidden">
              <div className="flex items-center gap-3 border-b border-line-soft px-4 py-3.5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-brand text-white"><Icone id={m.icone} /></span>
                <div className="flex-1">
                  <div className="font-bold">{m.nome}</div>
                  <div className="text-[13px] text-muted">
                    {papelNo(u, m.id as ModuloId) ? ROTULO_NIVEL[papelNo(u, m.id as ModuloId)!] : 'Só páginas públicas'}
                  </div>
                </div>
              </div>
              <nav aria-label={`Rotas de ${m.nome}`} className="flex flex-col pl-[68px]">
                {m.rotas.map((r) => (
                  <Link key={r.href} href={r.href} className={`${LINHA} border-b border-line-soft last:border-0`}>
                    {r.rotulo} <IconChevron size={18} className="text-muted" />
                  </Link>
                ))}
              </nav>
            </section>
          ),
        )}

        {menu.gestor && (
          <>
            <h2 className={SECAO}>Administração</h2>
            <nav aria-label="Administração" className="card overflow-hidden">
              <Link href="/admin/usuarios" className={`${LINHA} border-b border-line-soft pl-4`}>
                <span className="flex items-center gap-3"><IconUsers />Usuários e acessos</span>
                <IconChevron size={18} className="text-muted" />
              </Link>
              <Link href="/admin/auditoria" className={`${LINHA} pl-4`}>
                <span className="flex items-center gap-3"><IconHistory />Auditoria</span>
                <IconChevron size={18} className="text-muted" />
              </Link>
            </nav>
          </>
        )}

        <h2 className={SECAO}>Sistema</h2>
        <nav aria-label="Sistema" className="card overflow-hidden">
          <Link href="/atualizacoes" className={`${LINHA} pl-4`}>
            <span className="flex flex-1 items-center gap-3">
              <IconSparkle />
              <span>
                Atualizações
                <span className="block text-sm text-muted">Versão {VERSAO_ATUAL}</span>
              </span>
              <SeloNovidade />
            </span>
            <IconChevron size={18} className="text-muted" />
          </Link>
        </nav>

        <section className="card p-3">
          <SeletorTema />
        </section>

        <form action="/api/auth/sair" method="post" className="card overflow-hidden">
          <button className="w-full cursor-pointer p-4 text-left text-base font-semibold text-warn hover:bg-ground">Sair</button>
        </form>
      </Conteudo>
    </Pagina>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Carregando />}>
      <Menu />
    </Suspense>
  );
}
