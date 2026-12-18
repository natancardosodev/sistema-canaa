'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IconCalendar, IconChart, IconLogout, IconMusic, IconUsers } from '@/components/icons';
import type { Usuario } from '@/lib/auth';
import { iniciais, NAV } from './nav';

const ICONS = { music: IconMusic, calendar: IconCalendar, chart: IconChart };

function Item({ href, children }: { href: string; children: React.ReactNode }) {
  const ativo = usePathname().startsWith(href);
  return (
    <Link
      href={href}
      aria-current={ativo ? 'page' : undefined}
      className={`flex items-center gap-3 rounded-[10px] px-3.5 py-3 text-[15px] font-medium ${
        ativo ? 'bg-night-active text-white' : 'text-night-text hover:bg-[#222a4d] hover:text-white'
      }`}
    >
      {children}
    </Link>
  );
}

export function SidebarNav({ usuario }: { usuario: Usuario | null }) {
  if (!usuario) {
    return (
      <>
        <nav aria-label="Menu principal" className="flex flex-col gap-1">
          <Item href="/relatorio-geral"><IconChart />Relatório geral</Item>
        </nav>
        <div className="mt-auto flex flex-col gap-2.5 rounded-xl bg-night-2 p-4">
          <p className="text-sm leading-snug text-night-text">Faz parte da banda? Entre para cadastrar músicas e apresentações.</p>
          <Link href="/login" className="flex h-11 items-center justify-center rounded-[10px] bg-white text-[15px] font-semibold text-night">
            Entrar
          </Link>
        </div>
      </>
    );
  }
  return (
    <>
      <nav aria-label="Menu principal" className="flex flex-col gap-1">
        {NAV.map((n) => {
          const I = ICONS[n.icon];
          return <Item key={n.href} href={n.href}><I />{n.label}</Item>;
        })}
      </nav>
      {usuario.papel === 'ADMIN' && (
        <div className="flex flex-col gap-2">
          <div className="px-3.5 text-xs font-semibold tracking-wider text-[#8f97bd] uppercase">Administração</div>
          <nav aria-label="Administração">
            <Item href="/membros"><IconUsers />Membros autorizados</Item>
          </nav>
        </div>
      )}
      <div className="mt-auto flex items-center gap-3 rounded-xl bg-night-2 p-3">
        <Avatar nome={usuario.nome} email={usuario.email} foto={usuario.foto} escuro />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold">{usuario.nome || usuario.email}</div>
          <div className="text-xs text-night-muted">{usuario.papel === 'ADMIN' ? 'Admin' : 'Membro'}</div>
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
