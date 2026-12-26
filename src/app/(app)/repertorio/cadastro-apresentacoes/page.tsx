import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { io } from 'next/cache';
import { exigirModulo, podeEditar, podeExcluir } from '@/core/auth';
import { buscarApresentacao, catalogo, ultimasApresentacoes } from '@/modulos/repertorio/dados';
import { excluirApresentacao } from '@/modulos/repertorio/acoes/apresentacoes';
import { br, diaSemana, hojeISO } from '@/lib/datas';
import { rotuloCulto } from '@/modulos/repertorio/cultos';
import { BotaoConfirmar } from '@/components/BotaoConfirmar';
import { Carregando, Conteudo, PageHeader, Pagina } from '@/components/shell/PageHeader';
import { ApresentacaoForm } from './ApresentacaoForm';
import { ultimasLives } from '@/modulos/repertorio/youtube';

export const metadata: Metadata = { title: 'Registrar culto' };

async function Cadastro({ searchParams }: { searchParams: PageProps<'/repertorio/cadastro-apresentacoes'>['searchParams'] }) {
  const u = await exigirModulo('repertorio', 'EDITOR');
  await io();
  const sp = await searchParams;
  const editarId = Number(sp.editar) || 0;
  const [musicas, recentes, editando, lives] = await Promise.all([catalogo(), ultimasApresentacoes(12), editarId ? buscarApresentacao(editarId) : null, ultimasLives()]);
  const ultimas = recentes.slice(0, 5);
  const anteriores = recentes.filter((a) => a.id !== editando?.id).map((a) => ({ data: a.data, musicas: a.musicas.map((m) => m.id) }));

  return (
    <Pagina>
      <PageHeader secao="Repertório" icone="music" titulo={editando ? 'Editar culto' : 'Registrar culto'} subtitulo="O que a banda tocou, na ordem, e o link da live." />
      <Conteudo>
        {sp.salvo === '1' && <p role="status" className="rounded-lg bg-brand-soft px-3.5 py-3 text-sm font-medium text-brand-ink">Alterações salvas.</p>}
        <div className="flex flex-col items-start gap-6 xl:flex-row">
          <section className="w-full min-w-0 flex-1 lg:card lg:p-7">
            <ApresentacaoForm catalogo={musicas} inicial={editando} hoje={hojeISO()} lives={lives} anteriores={anteriores} podeChamada={podeEditar(u, 'frequencia')} />
            {editando && podeExcluir(u) && (
              <form action={excluirApresentacao} className="mt-4 flex justify-end">
                <input type="hidden" name="id" value={editando.id} />
                <BotaoConfirmar mensagem={`Excluir o registro do culto de ${br(editando.data)}? Isso não pode ser desfeito.`} className="cursor-pointer text-sm font-semibold text-warn hover:underline">
                  Excluir este registro
                </BotaoConfirmar>
              </form>
            )}
          </section>
          <section className="flex w-full flex-col gap-3 xl:w-[340px] xl:shrink-0" aria-labelledby="ultimos">
            <h2 id="ultimos" className="font-display text-lg font-semibold lg:text-xl">Últimos registros</h2>
            {ultimas.length === 0 && <p className="text-sm text-muted">Nenhuma apresentação registrada ainda.</p>}
            {ultimas.map((a) => (
              <article key={a.id} className="card flex flex-col gap-2.5 p-4">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-[15px]">{diaSemana(a.data)}, {br(a.data)}</strong>
                  <span className={`chip ${a.tipoCulto === 'DOMINGO' ? '' : 'bg-brand-soft! text-brand-ink!'}`}>{rotuloCulto(a.tipoCulto, a.tipoCultoOutro)}</span>
                </div>
                <ol className="list-inside list-decimal text-sm leading-relaxed text-ink-2 marker:text-gold">{a.musicas.map((m) => <li key={m.id}>{m.nome}</li>)}</ol>
                <div className="flex gap-4 text-sm">
                  {a.linkLive && <a href={a.linkLive} target="_blank" rel="noopener noreferrer" className="link">Ver live</a>}
                  <Link href={`/repertorio/cadastro-apresentacoes?editar=${a.id}`} className="link">Editar</Link>
                </div>
              </article>
            ))}
            <Link href="/repertorio/relatorio-geral" className="link py-2 text-sm">Ver histórico completo</Link>
          </section>
        </div>
      </Conteudo>
    </Pagina>
  );
}

export default function Page(props: PageProps<'/repertorio/cadastro-apresentacoes'>) {
  return (
    <Suspense fallback={<Carregando />}>
      <Cadastro searchParams={props.searchParams} />
    </Suspense>
  );
}
