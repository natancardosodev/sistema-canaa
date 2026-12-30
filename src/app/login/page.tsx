import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { IconGoogle } from '@/components/icons';
import { BrandMark } from '@/components/shell/Brand';
import { CartaoAcesso } from '@/components/CartaoAcesso';
import { getUsuario } from '@/core/auth';
import { voltaSegura } from '@/core/volta';

export const metadata: Metadata = { title: 'Entrar' };

const ERROS: Record<string, string> = {
  sessao: 'O login expirou. Tente de novo.',
  google: 'Não foi possível confirmar sua conta Google. Tente de novo.',
  email: 'Sua conta Google não tem um e-mail verificado.',
  config: 'O login com Google ainda não foi configurado neste servidor.',
};

async function JaLogado({ searchParams }: { searchParams: PageProps<'/login'>['searchParams'] }) {
  if (await getUsuario()) redirect(voltaSegura((await searchParams).volta) ?? '/');
  return null;
}

async function BotaoGoogle({ searchParams }: { searchParams: PageProps<'/login'>['searchParams'] }) {
  const volta = voltaSegura((await searchParams).volta);
  return (
    <a
      href={volta ? `/api/auth/google?volta=${encodeURIComponent(volta)}` : '/api/auth/google'}
      className="flex h-[52px] w-full items-center justify-center gap-3 rounded-xl border border-field text-base font-semibold hover:bg-ground"
    >
      <IconGoogle />
      Entrar com Google
    </a>
  );
}

async function Erro({ searchParams }: { searchParams: PageProps<'/login'>['searchParams'] }) {
  const erro = (await searchParams).erro;
  const msg = typeof erro === 'string' ? ERROS[erro] : undefined;
  if (!msg) return null;
  return <p role="alert" className="w-full rounded-lg bg-warn-soft px-3 py-2.5 text-sm text-warn">{msg}</p>;
}

export default function Login(props: PageProps<'/login'>) {
  return (
    <CartaoAcesso>
      <Suspense fallback={null}>
        <JaLogado searchParams={props.searchParams} />
      </Suspense>
      <BrandMark size={64} />
      <div>
        <h1 className="font-display text-[30px] leading-tight font-semibold">Sistema Canaã</h1>
        <p className="mt-2.5 text-base leading-relaxed text-muted">
          Entre com sua conta Google para usar as funcionalidades liberadas para você.
        </p>
      </div>
      <Suspense fallback={null}>
        <Erro searchParams={props.searchParams} />
      </Suspense>
      <Suspense fallback={<div className="h-[52px] w-full rounded-xl border border-field" />}>
        <BotaoGoogle searchParams={props.searchParams} />
      </Suspense>
      <p className="text-sm text-muted">Só entram e-mails autorizados pela administração.</p>
      <Link href="/repertorio/relatorio-geral" className="link w-full border-t border-line-soft pt-4 text-[15px]">
        Ver o relatório do Repertório sem entrar →
      </Link>
    </CartaoAcesso>
  );
}
