'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IconCalendar, IconChart, IconMusic, IconUser } from '@/components/icons';

const TABS = [
  { href: '/gestao-musicas', label: 'Músicas', I: IconMusic },
  { href: '/cadastro-apresentacoes', label: 'Cadastro', I: IconCalendar },
  { href: '/relatorio-geral', label: 'Relatório', I: IconChart },
  { href: '/conta', label: 'Conta', I: IconUser, extra: ['/membros'] },
];

export function BottomTabs() {
  const path = usePathname();
  return (
    <nav
      aria-label="Menu principal"
      className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {TABS.map(({ href, label, I, extra }) => {
        const ativo = path.startsWith(href) || extra?.some((e) => path.startsWith(e));
        return (
          <Link
            key={href}
            href={href}
            aria-current={ativo ? 'page' : undefined}
            className={`flex flex-1 flex-col items-center gap-1 pt-2.5 pb-3 text-xs ${ativo ? 'font-semibold text-brand' : 'font-medium text-muted'}`}
          >
            <I size={22} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
