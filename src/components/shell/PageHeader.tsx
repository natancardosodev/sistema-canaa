import { BrandMark } from './Brand';

export function PageHeader({
  titulo,
  tituloCurto,
  subtitulo,
  acao,
  acaoMobile,
}: {
  titulo: string;
  tituloCurto?: string;
  subtitulo?: React.ReactNode;
  acao?: React.ReactNode;
  acaoMobile?: React.ReactNode;
}) {
  return (
    <>
      <header className="sticky top-0 z-20 flex min-h-[72px] items-center gap-3 bg-night py-3.5 pr-3 pl-5 text-white lg:hidden">
        <BrandMark size={36} />
        <h1 className="flex-1 font-display text-xl font-bold">{tituloCurto ?? titulo}</h1>
        {acaoMobile}
      </header>
      <header className="hidden flex-wrap items-end justify-between gap-4 lg:flex">
        <div>
          <h1 className="font-display text-[34px] leading-tight font-bold">{titulo}</h1>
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
      <div className="h-48 animate-pulse rounded-xl bg-white" />
      <div className="h-32 animate-pulse rounded-xl bg-white" />
    </div>
  );
}
