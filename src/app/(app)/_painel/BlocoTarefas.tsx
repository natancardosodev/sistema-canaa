import Link from 'next/link';
import { podeAcessar, type Usuario } from '@/core/auth';
import { resumoInicio } from '@/modulos/tarefas/dados';
import { QUADROS, linkCard, nomeColuna } from '@/modulos/tarefas/quadros';
import { SeloPrioridade } from '../tarefas/[quadro]/Selos';
import { Bloco, Subtitulo } from './Bloco';

/** Tarefas no Início: o que está com a pessoa e as pendências de cada quadro liberado. */
export async function BlocoTarefas({ u }: { u: Usuario }) {
  const quadros = QUADROS.filter((q) => podeAcessar(u, q.modulo));
  const resumo = await resumoInicio(quadros, u.id);
  const vazio = (p: (typeof resumo)[number]['pendencias']) => !p.minhas && !p.analise && !p.alta && !p.paradas && !p.semResponsavel;
  const comPendencia = resumo.filter((r) => !vazio(r.pendencias));
  const semPendencia = resumo.filter((r) => vazio(r.pendencias));
  const comigo = resumo.flatMap((r) => r.comigo.map((c) => ({ ...c, q: r.quadro })));

  return (
    <Bloco
      titulo="Tarefas"
      icone="board"
      // Cada linha de quadro já abre o quadro; sem atalhos repetidos no rodapé.
      links={[]}
      className="lg:col-span-2"
    >
      <div className="grid gap-4 lg:grid-cols-2 lg:gap-8">
        <ul className="flex flex-col gap-2">
          {comPendencia.map(({ quadro: q, pendencias: p }) => {
            const partes = [
              p.minhas && `${p.minhas} com você`,
              p.analise && `${p.analise} esperando análise`,
              p.alta && `${p.alta} de prioridade alta`,
              p.paradas && `${p.paradas} ${p.paradas === 1 ? 'parada' : 'paradas'}`,
              p.semResponsavel && `${p.semResponsavel} sem responsável`,
            ].filter(Boolean);
            return (
              <li key={q.slug}>
                <Link href={`/tarefas/${q.slug}`} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 rounded-lg border border-line-soft px-3.5 py-2 hover:bg-subtle/60 lg:py-2.5">
                  <span className="font-semibold">{q.nome}</span>
                  <span className="text-sm text-muted">{partes.join(' · ')}</span>
                </Link>
              </li>
            );
          })}
          {semPendencia.length > 0 && (
            // Quadros sem pendência ficam juntos numa linha, para o bloco não crescer à toa.
            <li className="flex flex-wrap items-baseline gap-x-2 px-1 py-1 text-sm text-muted">
              {semPendencia.map((r, i) => (
                <span key={r.quadro.slug}>
                  <Link href={`/tarefas/${r.quadro.slug}`} className="font-semibold text-ink hover:underline">{r.quadro.nome}</Link>
                  {i < semPendencia.length - 1 ? (i === semPendencia.length - 2 ? ' e' : ',') : ''}
                </span>
              ))}
              <span>sem pendências</span>
            </li>
          )}
        </ul>
        <div>
          <Subtitulo>Com você agora</Subtitulo>
          {comigo.length ? (
            <ul className="flex flex-col">
              {comigo.slice(0, 6).map((c) => (
                <li key={c.id} className="border-t border-line-soft first:border-t-0">
                  <Link href={linkCard(c.q.slug, c.id)} className="flex flex-col gap-1 py-2.5 hover:underline">
                    <span className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
                      <SeloPrioridade p={c.prioridade} />
                      {c.parada && <span className="chip h-6 bg-mark! text-gold!">Parada</span>}
                      {c.q.nome} · {nomeColuna(c.coluna)}
                    </span>
                    <span className="text-[15px] font-semibold">{c.titulo}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Nenhuma tarefa em aberto com você.</p>
          )}
          {comigo.length > 6 && <p className="mt-1 text-sm text-muted">E mais {comigo.length - 6} nos quadros.</p>}
        </div>
      </div>
    </Bloco>
  );
}
