import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { exigirUsuario } from '@/lib/auth';
import { Avatar } from '@/components/shell/SidebarNav';
import { Carregando, Conteudo, PageHeader, Pagina } from '@/components/shell/PageHeader';

export const metadata: Metadata = { title: 'Conta' };

async function Conta() {
  const u = await exigirUsuario();
  return (
    <Pagina>
      <PageHeader titulo="Conta" />
      <Conteudo className="max-w-xl">
        <div className="card flex items-center gap-3.5 p-4">
          <Avatar nome={u.nome} email={u.email} foto={u.foto} size={48} />
          <div className="min-w-0">
            <div className="font-semibold">{u.nome || 'Sem nome'}</div>
            <div className="truncate text-sm text-muted">{u.email} · {u.papel === 'ADMIN' ? 'Admin' : 'Membro'}</div>
          </div>
        </div>
        <nav aria-label="Conta" className="card flex flex-col overflow-hidden">
          {u.papel === 'ADMIN' && (
            <Link href="/membros" className="flex items-center justify-between border-b border-line-soft p-4 text-base hover:bg-ground">
              Membros autorizados <span aria-hidden="true" className="text-muted">›</span>
            </Link>
          )}
          <form action="/api/auth/sair" method="post">
            <button className="w-full cursor-pointer p-4 text-left text-base font-semibold text-warn hover:bg-ground">Sair</button>
          </form>
        </nav>
      </Conteudo>
    </Pagina>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Carregando />}>
      <Conta />
    </Suspense>
  );
}
