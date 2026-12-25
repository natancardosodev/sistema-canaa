import type { IconeId } from '@/modulos';
import { BrandMark } from './Brand';

const SOBRE = 'text-xs font-semibold tracking-wider uppercase';

export function PageHeader({
  titulo,
  tituloCurto,
  subtitulo,
  acao,
  acaoMobile,
  secao,
  icone,
}: {
  /** Funcionalidade ou área (ex.: Repertório), mostrada acima do título. */
  secao?: string;
  icone?: IconeId;
  titulo: string;
  tituloCurto?: string;
  subtitulo?: React.ReactNode;
  acao?: React.ReactNode;
  acaoMobile?: React.ReactNode;
}) {
  return (
    <>
      <header className="sticky top-0 z-20 flex min-h-[72px] items-center gap-3 border-b border-line bg-ground/95 py-3.5 pr-3 pl-5 text-ink backdrop-blur lg:hidden">
        <BrandMark size={36} icone={icone} />
        <div className="min-w-0 flex-1">
          {secao && <div className={`${SOBRE} text-muted`}>{secao}</div>}
          <h1 className="font-display text-[22px] leading-tight font-semibold">{tituloCurto ?? titulo}</h1>
        </div>
        {acaoMobile}
      </header>
      <header className="hidden flex-wrap items-end justify-between gap-4 lg:flex">
        <div>
          {secao && <div className={`${SOBRE} mb-1.5 text-[13px] text-muted`}>{secao}</div>}
          <h1 className="font-display text-[34px] leading-tight font-semibold">{titulo}</h1>
          {subtitulo && <p className="mt-1.5 text-base text-muted">{subtitulo}</p>}
        </div>
        {acao}
      </header>
    </>
  );
}

export function Pagina({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col gap-4 lg:gap-7 lg:px-12 lg:py-10">{children}</div>;
}

export function Conteudo({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`flex flex-col gap-4 px-4 lg:gap-6 lg:px-0 ${className}`}>{children}</div>;
}

export function Carregando() {
  return (
    <div className="flex flex-col gap-4 p-4 lg:px-12 lg:py-10" aria-busy="true" aria-label="Carregando">
      <div className="h-10 w-64 animate-pulse rounded-lg bg-line" />
      <div className="h-48 animate-pulse rounded-xl bg-surface" />
      <div className="h-32 animate-pulse rounded-xl bg-surface" />
    </div>
  );
}
