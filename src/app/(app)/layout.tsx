import { Suspense } from 'react';
import { getUsuario } from '@/core/auth';
import { Brand } from '@/components/shell/Brand';
import { SidebarNav } from '@/components/shell/SidebarNav';
import { BottomTabs } from '@/components/shell/BottomTabs';
import { montarMenu } from '@/components/shell/menu';

async function MenuLateral() {
  return <SidebarNav menu={montarMenu(await getUsuario())} />;
}

async function Abas() {
  const u = await getUsuario();
  return u ? <BottomTabs menu={montarMenu(u)} /> : null;
}

export default function AppLayout({ children }: LayoutProps<'/'>) {
  return (
    <div className="min-h-dvh lg:flex">
      <aside className="hidden print:hidden! w-[248px] shrink-0 flex-col gap-6 border-r border-line bg-surface px-[18px] py-7 text-ink lg:sticky lg:top-0 lg:flex lg:h-dvh">
        <Brand />
        <Suspense fallback={null}>
          <MenuLateral />
        </Suspense>
      </aside>
      <div className="min-w-0 flex-1 pb-24 lg:pb-0">{children}</div>
      <Suspense fallback={null}>
        <Abas />
      </Suspense>
    </div>
  );
}
