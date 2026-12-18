import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { io } from 'next/cache';
import { exigirAdmin } from '@/lib/auth';
import { listarMembros } from '@/lib/dados';
import { alterarPapel, removerMembro } from '@/lib/acoes/membros';
import { br } from '@/lib/datas';
import { Avatar } from '@/components/shell/SidebarNav';
import { BotaoConfirmar } from '@/components/BotaoConfirmar';
import { Carregando, Conteudo, PageHeader, Pagina } from '@/components/shell/PageHeader';
import { AutorizarForm } from './AutorizarForm';

export const metadata: Metadata = { title: 'Membros autorizados' };

function ultimoAcesso(d: Date | null) {
  if (!d) return 'Nunca entrou';
  const iso = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(d);
  const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
  return iso === hoje ? 'Hoje' : br(iso);
}

async function Membros() {
  const eu = await exigirAdmin();
  await io();
  const membros = await listarMembros();
  const admins = membros.filter((m) => m.papel === 'ADMIN').length;

  return (
    <Pagina>
      <PageHeader titulo="Membros autorizados" tituloCurto="Membros" subtitulo="Só estes e-mails conseguem entrar com Google. O nome e a foto vêm da conta Google no primeiro acesso." />
      <Conteudo>
        <Link href="/conta" className="link text-[15px] lg:hidden">‹ Conta</Link>
        <AutorizarForm />
        <ul className="flex flex-col gap-2 lg:card lg:gap-0 lg:overflow-hidden">
          <li aria-hidden="true" className="hidden grid-cols-[minmax(0,42%)_16%_20%_minmax(0,1fr)] border-b border-line bg-[#f8f9fc] px-4 py-3 text-xs font-semibold tracking-wide text-muted uppercase lg:grid">
            <span>Membro</span><span>Permissão</span><span>Último acesso</span><span className="text-right">Ações</span>
          </li>
          {membros.map((m) => {
            const souEu = m.id === eu.id;
            const ultimoAdmin = m.papel === 'ADMIN' && admins === 1;
            return (
              <li key={m.id} className="card flex items-center gap-3 py-3 pr-2 pl-3.5 lg:grid lg:grid-cols-[minmax(0,42%)_16%_20%_minmax(0,1fr)] lg:gap-0 lg:rounded-none lg:border-0 lg:border-b lg:border-line-soft lg:px-4 lg:py-3.5 lg:last:border-0">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <Avatar nome={m.nome} email={m.email} foto={m.foto} size={40} />
                  <div className="min-w-0">
                    <div className={`font-semibold ${m.nome ? '' : 'text-muted'}`}>{m.nome || 'Aguardando primeiro acesso'}</div>
                    <div className="truncate text-[13px] text-muted lg:text-sm">{m.email}</div>
                    <div className="mt-1.5 flex items-center gap-2 lg:hidden">
                      <span className={`chip ${m.papel === 'ADMIN' ? 'bg-brand-soft! text-brand-ink!' : ''}`}>{m.papel === 'ADMIN' ? 'Admin' : 'Membro'}</span>
                      <span className="text-xs text-muted">{ultimoAcesso(m.ultimoAcesso)}</span>
                    </div>
                  </div>
                </div>
                <div className="hidden lg:block">
                  {souEu || ultimoAdmin ? (
                    <span className={`chip ${m.papel === 'ADMIN' ? 'bg-brand-soft! text-brand-ink!' : ''}`}>{m.papel === 'ADMIN' ? 'Admin' : 'Membro'}</span>
                  ) : (
                    <form action={alterarPapel} className="flex items-center gap-1.5">
                      <input type="hidden" name="id" value={m.id} />
                      <input type="hidden" name="papel" value={m.papel === 'ADMIN' ? 'MEMBRO' : 'ADMIN'} />
                      <span className={`chip ${m.papel === 'ADMIN' ? 'bg-brand-soft! text-brand-ink!' : ''}`}>{m.papel === 'ADMIN' ? 'Admin' : 'Membro'}</span>
                      <button className="cursor-pointer text-xs font-semibold text-brand-dark hover:underline">{m.papel === 'ADMIN' ? 'tornar membro' : 'tornar admin'}</button>
                    </form>
                  )}
                </div>
                <div className="hidden text-muted lg:block">{ultimoAcesso(m.ultimoAcesso)}</div>
                <div className="flex shrink-0 justify-end">
                  {souEu ? (
                    <span className="px-2 text-sm text-muted">Você</span>
                  ) : (
                    <form action={removerMembro}>
                      <input type="hidden" name="id" value={m.id} />
                      <BotaoConfirmar mensagem={`Remover ${m.email}? A pessoa não vai mais conseguir entrar.`} className="h-9 cursor-pointer rounded-lg border border-field bg-white px-3.5 text-sm text-warn hover:bg-warn-soft">
                        Remover
                      </BotaoConfirmar>
                    </form>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </Conteudo>
    </Pagina>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Carregando />}>
      <Membros />
    </Suspense>
  );
}
