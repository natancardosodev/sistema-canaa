'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { IconChevron, IconGrid, IconLogout, IconUsers } from '@/components/icons';
import { Icone } from '@/components/Icone';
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
        atual ? 'bg-night-active text-white' : 'text-night-text hover:bg-[#222a4d] hover:text-white'
      }`}
    >
      {children}
    </Link>
  );
}

function Secao({ children }: { children: React.ReactNode }) {
  return <div className="mt-4 mb-1.5 px-3.5 text-xs font-semibold tracking-wider text-[#8f97bd] uppercase first:mt-0">{children}</div>;
}

function Grupo({ m, aberto, alternar }: { m: ItemModulo; aberto: boolean; alternar: (v: boolean) => void }) {
  const path = usePathname();
  const dentro = path.startsWith(`/${m.id}/`);
  return (
    <details open={aberto} onToggle={(e) => alternar(e.currentTarget.open)} className="group">
      <summary
        className={`flex cursor-pointer list-none items-center gap-3 rounded-[10px] px-3.5 py-3 text-[15px] font-semibold hover:bg-[#222a4d] hover:text-white [&::-webkit-details-marker]:hidden ${
          dentro ? 'text-white' : 'text-night-text'
        }`}
      >
        <Icone id={m.icone} />
        {m.nome}
        {m.emBreve ? (
          <span className="ml-auto rounded-full bg-[#262f5a] px-2 py-0.5 whitespace-nowrap text-[11px] font-semibold text-[#aeb5d6]">em breve</span>
        ) : (
          <IconChevron size={16} className="ml-auto transition-transform group-open:rotate-90 motion-reduce:transition-none" />
        )}
      </summary>
      <div className="mt-0.5 mb-1.5 ml-[23px] flex flex-col gap-0.5 border-l border-[#343e6e] pl-3">
        {m.emBreve ? (
          <p className="px-3 py-2 text-[13px] leading-snug text-night-muted">As rotas de {m.nome} aparecem aqui quando ela for lançada.</p>
        ) : (
          m.rotas.map((r) => {
            const atual = ativo(path, r.href);
            return (
              <Link
                key={r.href}
                href={r.href}
                aria-current={atual ? 'page' : undefined}
                className={`rounded-lg px-3 py-2 text-sm ${atual ? 'bg-night-active font-semibold text-white' : 'font-medium text-[#aeb5d6] hover:bg-[#222a4d] hover:text-white'}`}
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
        <div className="mt-auto flex flex-col gap-2.5 rounded-xl bg-night-2 p-4">
          <p className="text-sm leading-snug text-night-text">Faz parte da equipe? Entre para ver as funcionalidades liberadas para você.</p>
          <Link href="/login" className="flex h-11 items-center justify-center rounded-[10px] bg-white text-[15px] font-semibold text-night">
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
          </>
        )}
      </nav>
      <div className="mt-auto flex items-center gap-3 rounded-xl bg-night-2 p-3">
        <Avatar nome={usuario.nome} email={usuario.email} foto={usuario.foto} escuro />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold">{usuario.nome || usuario.email}</div>
          <div className="truncate text-xs text-night-muted">{usuario.papel}</div>
        </div>
        <form action="/api/auth/sair" method="post">
          <button aria-label="Sair" title="Sair" className="flex size-10 cursor-pointer items-center justify-center rounded-lg text-night-text hover:bg-[#222a4d]">
            <IconLogout size={18} />
          </button>
        </form>
      </div>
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
      className={`flex shrink-0 items-center justify-center rounded-full text-[13px] font-semibold ${escuro ? 'bg-[#3a4475] text-white' : 'bg-brand-soft text-brand-ink'}`}
    >
      {iniciais(nome, email)}
    </span>
  );
}
