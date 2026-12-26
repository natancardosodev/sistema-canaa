'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IconGrid } from '@/components/icons';
import { Icone } from '@/components/Icone';
import { SeloNovidade } from '@/components/pwa/versao';
import type { DadosMenu } from './menu';

/** Abas do celular: as rotas da funcionalidade atual + Menu (trocar de funcionalidade, conta, admin). */
export function BottomTabs({ menu }: { menu: DadosMenu }) {
  const path = usePathname();
  const comRotas = menu.modulos.filter((m) => m.rotas.length);
  const atual = comRotas.find((m) => path.startsWith(`/${m.id}/`)) ?? comRotas[0];
  const abas = (atual?.rotas ?? []).slice(0, 4).map((r) => ({ ...r, ativo: path === r.href || path.startsWith(r.href + '/') }));
  const menuAtivo = !abas.some((a) => a.ativo);
  const classe = (on: boolean) => `flex flex-1 flex-col items-center gap-1 pt-2.5 pb-3 text-xs ${on ? 'font-semibold text-brand' : 'font-medium text-muted'}`;

  return (
    <nav aria-label="Menu principal" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden">
      {abas.map((a) => (
        <Link key={a.href} href={a.href} aria-current={a.ativo ? 'page' : undefined} className={classe(a.ativo)}>
          <Icone id={a.icone} size={22} />
          {a.curto}
        </Link>
      ))}
      <Link href="/menu" aria-current={menuAtivo && path === '/menu' ? 'page' : undefined} className={`relative ${classe(menuAtivo)}`}>
        <IconGrid size={22} />
        <SeloNovidade ponto />
        Menu
      </Link>
    </nav>
  );
}
