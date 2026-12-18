import { Suspense } from 'react';
import { getUsuario } from '@/lib/auth';
import { Brand } from '@/components/shell/Brand';
import { SidebarNav } from '@/components/shell/SidebarNav';
import { BottomTabs } from '@/components/shell/BottomTabs';

async function MenuLateral() {
  return <SidebarNav usuario={await getUsuario()} />;
}

async function Abas() {
  const u = await getUsuario();
  return u ? <BottomTabs /> : null;
}

export default function AppLayout({ children }: LayoutProps<'/'>) {
  return (
    <div className="min-h-dvh lg:flex">
      <aside className="hidden w-[248px] shrink-0 flex-col gap-8 bg-night px-[18px] py-7 text-white lg:sticky lg:top-0 lg:flex lg:h-dvh">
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
