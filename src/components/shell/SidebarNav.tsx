'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { IconChevron, IconGrid, IconHistory, IconLogout, IconSparkle, IconUsers } from '@/components/icons';
import { SeloNovidade, VERSAO_ATUAL } from '@/components/pwa/versao';
import { Icone } from '@/components/Icone';
import { SeletorTema } from '@/components/SeletorTema';
import { iniciais } from './iniciais';
import type { DadosMenu, ItemModulo } from './menu';

const ativo = (path: string, href: string) => path === href || path.startsWith(href + '/');

function Item({ href, children }: { href: string; children: React.ReactNode }) {
  const atual = ativo(usePathname(), href);
  return (
    <Link
      href={href}
      aria-current={atual ? 'page' : undefined}
      className={`flex items-center gap-3 rounded-[10px] px-3.5 py-3 text-[15px] font-medium ${
        atual ? 'bg-brand-soft font-semibold text-brand-ink' : 'text-ink hover:bg-subtle'
      }`}
    >
      {children}
    </Link>
  );
}

function Secao({ children }: { children: React.ReactNode }) {
  return <div className="mt-4 mb-1.5 px-3.5 text-[13px] font-semibold text-muted first:mt-0">{children}</div>;
}

function Grupo({ m, aberto, alternar }: { m: ItemModulo; aberto: boolean; alternar: (v: boolean) => void }) {
  const path = usePathname();
  const dentro = path.startsWith(`/${m.id}/`);
  return (
    <details open={aberto} onToggle={(e) => alternar(e.currentTarget.open)} className="group">
      <summary
        className={`flex cursor-pointer list-none items-center gap-3 rounded-[10px] px-3.5 py-3 text-[15px] font-semibold hover:bg-subtle [&::-webkit-details-marker]:hidden ${
          dentro ? 'text-ink' : 'text-ink-2'
        }`}
      >
        <Icone id={m.icone} />
        {m.nome}
        {m.emBreve ? (
          <span className="ml-auto rounded-full bg-subtle px-2 py-0.5 whitespace-nowrap text-xs font-semibold text-muted">em breve</span>
        ) : (
          <IconChevron size={16} className="ml-auto transition-transform group-open:rotate-90 motion-reduce:transition-none" />
        )}
      </summary>
      <div className="mt-0.5 mb-1.5 ml-[23px] flex flex-col gap-0.5 border-l border-line pl-3">
        {m.emBreve ? (
          <p className="px-3 py-2 text-[13px] leading-snug text-muted">As rotas de {m.nome} aparecem aqui quando ela for lançada.</p>
        ) : (
          m.rotas.map((r) => {
            const atual = ativo(path, r.href);
            return (
              <Link
                key={r.href}
                href={r.href}
                aria-current={atual ? 'page' : undefined}
                className={`rounded-lg px-3 py-2 text-sm ${atual ? 'bg-brand-soft font-semibold text-brand-ink' : 'text-ink-2 hover:bg-subtle'}`}
              >
                {r.rotulo}
              </Link>
            );
          })
        )}
      </div>
    </details>
  );
}

function Grupos({ modulos }: { modulos: ItemModulo[] }) {
  const path = usePathname();
  const atual = modulos.find((m) => path.startsWith(`/${m.id}/`))?.id ?? modulos.find((m) => !m.emBreve)?.id;
  const [manual, setManual] = useState<Record<string, boolean>>({});
  return modulos.map((m) => (
    <Grupo key={m.id} m={m} aberto={manual[m.id] ?? m.id === atual} alternar={(v) => setManual((s) => (s[m.id] === v ? s : { ...s, [m.id]: v }))} />
  ));
}

export function SidebarNav({ menu }: { menu: DadosMenu }) {
  const { usuario, modulos, gestor } = menu;
  if (!usuario) {
    return (
      <>
        <nav aria-label="Menu principal" className="flex flex-col gap-1">
          <Secao>Páginas públicas</Secao>
          <Grupos modulos={modulos} />
        </nav>
        <div className="mt-auto flex flex-col gap-2.5 rounded-xl bg-subtle p-4">
          <p className="text-sm leading-snug text-ink-2">Faz parte da equipe? Entre para ver as funcionalidades liberadas para você.</p>
          <Link href="/login" className="flex h-11 items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white">
            Entrar
          </Link>
        </div>
      </>
    );
  }
  return (
    <>
      <nav aria-label="Menu principal" className="flex min-h-0 flex-col gap-1 overflow-y-auto">
        <Item href="/"><IconGrid />Início</Item>
        {modulos.length > 0 && <Secao>Funcionalidades</Secao>}
        <Grupos modulos={modulos} />
        {gestor && (
          <>
            <Secao>Administração</Secao>
            <Item href="/admin/usuarios"><IconUsers />Usuários e acessos</Item>
            <Item href="/admin/auditoria"><IconHistory />Auditoria</Item>
          </>
        )}
        <Secao>Sistema</Secao>
        <Item href="/atualizacoes"><IconSparkle />Atualizações<SeloNovidade /></Item>
      </nav>
      <details className="group relative mt-auto">
        <summary aria-label={`${usuario.nome || usuario.email}, ${usuario.papel}. Conta e aparência`} className="flex cursor-pointer list-none items-center gap-3 rounded-xl border border-line p-3 hover:bg-subtle group-open:border-link [&::-webkit-details-marker]:hidden">
          <Avatar nome={usuario.nome} email={usuario.email} foto={usuario.foto} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold">{usuario.nome || usuario.email}</div>
            <div className="truncate text-[13px] text-muted">{usuario.papel}</div>
          </div>
          <IconChevron size={16} className="-rotate-90 text-muted" />
        </summary>
        <div className="absolute bottom-full left-0 z-30 mb-2 flex w-full flex-col gap-1 rounded-xl border border-line bg-surface p-2.5 shadow-pop">
          <div className="px-2.5 pt-1 pb-2 leading-tight">
            <div className="text-sm font-semibold">{usuario.nome || usuario.email}</div>
            <div className="text-[13px] text-muted">{usuario.papel}</div>
          </div>
          <SeletorTema compacto />
          <div className="my-1 h-px bg-line" />
          <Link href="/atualizacoes" className="flex h-10 items-center rounded-lg px-2.5 text-sm text-muted hover:bg-subtle">Versão {VERSAO_ATUAL}</Link>
          <form action="/api/auth/sair" method="post">
            <button className="flex h-11 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-left text-base text-ink hover:bg-subtle">
              <IconLogout size={18} />Sair
            </button>
          </form>
        </div>
      </details>
    </>
  );
}

export function Avatar({ nome, email, foto, escuro, size = 36 }: { nome: string | null; email: string; foto: string | null; escuro?: boolean; size?: number }) {
  if (foto) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={foto} alt="" width={size} height={size} referrerPolicy="no-referrer" className="shrink-0 rounded-full" />;
  }
  return (
    <span
      style={{ width: size, height: size }}
      className={`flex shrink-0 items-center justify-center rounded-full text-[13px] font-semibold ${escuro ? 'bg-brand text-white' : 'bg-subtle text-ink'}`}
    >
      {iniciais(nome, email)}
    </span>
  );
}
