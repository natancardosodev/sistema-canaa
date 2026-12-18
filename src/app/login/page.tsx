import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { IconGoogle } from '@/components/icons';
import { BrandMark } from '@/components/shell/Brand';
import { CartaoAcesso } from '@/components/CartaoAcesso';
import { getUsuario } from '@/lib/auth';

export const metadata: Metadata = { title: 'Entrar' };

const ERROS: Record<string, string> = {
  sessao: 'O login expirou. Tente de novo.',
  google: 'Não foi possível confirmar sua conta Google. Tente de novo.',
  email: 'Sua conta Google não tem um e-mail verificado.',
  config: 'O login com Google ainda não foi configurado neste servidor.',
};

async function JaLogado() {
  if (await getUsuario()) redirect('/cadastro-apresentacoes');
  return null;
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
        <JaLogado />
      </Suspense>
      <BrandMark size={64} />
      <div>
        <h1 className="font-display text-[30px] leading-tight font-bold">Repertório Canaã</h1>
        <p className="mt-2.5 text-base leading-relaxed text-muted">
          Entre com sua conta Google para registrar e consultar as músicas tocadas nos cultos.
        </p>
      </div>
      <Suspense fallback={null}>
        <Erro searchParams={props.searchParams} />
      </Suspense>
      <a
        href="/api/auth/google"
        className="flex h-[52px] w-full items-center justify-center gap-3 rounded-xl border border-field text-base font-semibold hover:bg-ground"
      >
        <IconGoogle />
        Entrar com Google
      </a>
      <p className="text-sm text-muted">Só entram e-mails autorizados pelo líder da banda.</p>
      <Link href="/relatorio-geral" className="link w-full border-t border-line-soft pt-4 text-[15px]">
        Ver o relatório geral sem entrar →
      </Link>
    </CartaoAcesso>
  );
}
