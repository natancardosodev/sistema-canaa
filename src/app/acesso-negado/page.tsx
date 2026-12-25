import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { Suspense } from 'react';
import { IconLock } from '@/components/icons';
import { CartaoAcesso } from '@/components/CartaoAcesso';

export const metadata: Metadata = { title: 'Acesso não autorizado' };

async function Mensagem() {
  const email = (await cookies()).get('negado')?.value;
  return (
    <p className="mt-2.5 text-base leading-relaxed text-muted">
      {email ? (
        <>O e-mail <strong className="text-ink">{email}</strong> ainda não tem acesso ao Sistema Canaã.</>
      ) : (
        <>Seu e-mail ainda não tem acesso ao Sistema Canaã.</>
      )}{' '}
      Peça a um administrador para liberar o seu acesso.
    </p>
  );
}

export default function AcessoNegado() {
  return (
    <CartaoAcesso>
      <span className="flex size-16 items-center justify-center rounded-full bg-warn-soft text-warn-line">
        <IconLock size={30} />
      </span>
      <div>
        <h1 className="font-display text-[26px] font-semibold">Acesso não autorizado</h1>
        <Suspense fallback={<p className="mt-2.5 text-muted">Seu e-mail ainda não tem acesso ao Sistema Canaã.</p>}>
          <Mensagem />
        </Suspense>
      </div>
      <a href="/api/auth/google" className="flex h-[52px] w-full items-center justify-center rounded-xl border border-field text-base font-semibold hover:bg-ground">
        Entrar com outra conta
      </a>
      <a href="/repertorio/relatorio-geral" className="link text-[15px]">Ver o relatório do Repertório</a>
    </CartaoAcesso>
  );
}
