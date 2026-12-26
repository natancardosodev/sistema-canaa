import Link from 'next/link';
import type { IconeId } from '@/modulos';
import { Icone } from '@/components/Icone';
import { IconArrow } from '@/components/icons';

/** Moldura de um bloco do painel: cabeçalho da funcionalidade, conteúdo e atalhos no rodapé. */
export function Bloco({
  titulo,
  icone,
  nivel,
  links,
  className = '',
  children,
}: {
  titulo: string;
  icone: IconeId;
  nivel?: string;
  links: { href: string; rotulo: string }[];
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-label={titulo} className={`card flex flex-col gap-5 p-5 lg:p-6 ${className}`}>
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand text-white"><Icone id={icone} size={20} /></span>
        <h2 className="flex-1 font-display text-[22px] font-semibold">{titulo}</h2>
        {nivel && <span className="chip">{nivel}</span>}
      </div>
      {children}
      <nav aria-label={`Atalhos de ${titulo}`} className="mt-auto flex flex-wrap gap-x-5 gap-y-1 border-t border-line-soft pt-3">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="inline-flex min-h-10 items-center gap-1.5 text-[15px] font-medium text-link hover:underline">
            {l.rotulo}
            <IconArrow size={16} />
          </Link>
        ))}
      </nav>
    </section>
  );
}

export function Numero({ valor, rotulo }: { valor: string | number; rotulo: string }) {
  return (
    <div className="min-w-0">
      <div className="font-display text-[28px] leading-none font-semibold">{valor}</div>
      <div className="mt-1 text-sm text-muted">{rotulo}</div>
    </div>
  );
}

export function Subtitulo({ children }: { children: React.ReactNode }) {
  return <h3 className="mb-2 text-[15px] font-semibold text-ink-2">{children}</h3>;
}

export function Barras({ itens }: { itens: { rotulo: string; valor: number }[] }) {
  const max = Math.max(0, ...itens.map((i) => i.valor));
  return (
    <ul className="flex flex-col gap-2">
      {itens.map((i) => (
        <li key={i.rotulo} className="grid grid-cols-[minmax(0,1fr)_minmax(48px,30%)_2ch] items-center gap-3 text-sm">
          <span className="truncate text-ink-2">{i.rotulo}</span>
          <span className="h-2.5 rounded-r bg-track">
            <span className="block h-2.5 rounded-r-[4px] bg-serie-1" style={{ width: `${max ? Math.max(4, (i.valor / max) * 100) : 0}%` }} />
          </span>
          <span className="text-right font-semibold tabular-nums">{i.valor}</span>
        </li>
      ))}
    </ul>
  );
}

export function SkeletonBloco({ className = '' }: { className?: string }) {
  return <div className={`h-80 animate-pulse rounded-[14px] bg-surface ${className}`} />;
}
