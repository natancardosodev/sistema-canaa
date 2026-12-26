import type { Metadata } from 'next';
import { Suspense } from 'react';
import { exigirUsuario } from '@/core/auth';
import { VERSOES } from '@/lib/versoes';
import { Carregando, Conteudo, PageHeader, Pagina } from '@/components/shell/PageHeader';
import { AcoesAtualizacao } from './AcoesAtualizacao';

export const metadata: Metadata = { title: 'Atualizações' };

const fmtDia = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: 'numeric', month: 'long', year: 'numeric' });
const fmtHora = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' });

/** Versões agrupadas pelo dia em que saíram (a mais nova primeiro). */
function porDia() {
  const grupos: { dia: string; versoes: typeof VERSOES }[] = [];
  for (const v of VERSOES.filter((v) => !v.titulo.startsWith('Initial commit'))) {
    const dia = fmtDia.format(new Date(v.data));
    const g = grupos.at(-1);
    if (g?.dia === dia) g.versoes.push(v);
    else grupos.push({ dia, versoes: [v] });
  }
  return grupos;
}

async function Atualizacoes() {
  await exigirUsuario();
  const atual = VERSOES[0];

  return (
    <Pagina>
      <PageHeader secao="Sistema Canaã" titulo="Atualizações do sistema" tituloCurto="Atualizações" subtitulo="O que mudou em cada versão, da mais nova para a mais antiga." />
      <Conteudo className="max-w-3xl">
        <section aria-label="Versão em uso" className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between lg:p-6">
          <div>
            <p className="text-sm text-muted">Você está usando</p>
            <p className="font-display text-[32px] leading-tight font-semibold">Versão {atual?.versao}</p>
            {atual && <p className="text-sm text-muted">Publicada em {fmtDia.format(new Date(atual.data))}</p>}
          </div>
          <div className="sm:max-w-64">
            <AcoesAtualizacao />
          </div>
        </section>
        <p className="-mt-1 px-1 text-sm text-muted">
          Se algo parecer desatualizado ou travado, use <strong className="font-semibold text-ink-2">Limpar cache e atualizar</strong>: o sistema apaga o que o navegador guardou e carrega tudo de novo. Você continua conectado.
        </p>

        <ol aria-label="Versões" className="flex flex-col gap-6">
          {porDia().map((g) => (
            <li key={g.dia} className="flex flex-col gap-3">
              <h2 className="px-1 text-[15px] font-semibold text-muted">{g.dia}</h2>
              <ol className="flex flex-col gap-3">
                {g.versoes.map((v) => (
                  <li key={v.hash} className="card flex flex-col gap-2.5 p-5">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className={`rounded-full px-2.5 py-0.5 text-sm font-semibold tabular-nums ${v === atual ? 'bg-brand text-white' : 'bg-subtle text-ink-2'}`}>
                        {v.versao}
                      </span>
                      {v === atual && <span className="text-sm font-semibold text-brand-ink">Versão atual</span>}
                      <span className="ml-auto text-sm text-muted">{fmtHora.format(new Date(v.data))}</span>
                    </div>
                    <h3 className="font-display text-[19px] leading-snug font-semibold">{v.titulo}</h3>
                    {v.itens.length > 0 && (
                      <ul className="flex list-disc flex-col gap-1.5 pl-5 text-[15px] leading-relaxed text-ink-2 marker:text-muted">
                        {v.itens.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ol>
      </Conteudo>
    </Pagina>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Carregando />}>
      <Atualizacoes />
    </Suspense>
  );
}
