import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { io } from 'next/cache';
import { exigirModulo, podeEditar, podeExcluir } from '@/core/auth';
import { opcoesComponentes, opcoesItens, ultimasMovimentacoes } from '@/modulos/patrimonio/dados';
import { excluirMovimentacao } from '@/modulos/patrimonio/acoes/patrimonio';
import { descreverItem, rotuloAcao } from '@/modulos/patrimonio/constantes';
import { br, hojeISO } from '@/lib/datas';
import { BotaoConfirmar } from '@/components/BotaoConfirmar';
import { Carregando, Conteudo, PageHeader, Pagina } from '@/components/shell/PageHeader';
import { MovimentacaoForm } from './MovimentacaoForm';

export const metadata: Metadata = { title: 'Movimentações do patrimônio' };

async function Movimentacoes({ searchParams }: { searchParams: PageProps<'/patrimonio/movimentacoes'>['searchParams'] }) {
  const u = await exigirModulo('patrimonio');
  await io();
  const editor = podeEditar(u, 'patrimonio');
  const admin = podeExcluir(u);
  const sp = await searchParams;
  const itemInicial = Number(sp.item) || null;
  const [itens, pessoas, ultimas] = await Promise.all([editor ? opcoesItens() : [], editor ? opcoesComponentes() : [], ultimasMovimentacoes(30)]);

  const lista = (
    <section aria-label="Últimas movimentações" className="card flex flex-col p-5">
      <h2 className="mb-3 font-display text-xl font-semibold">Últimas movimentações</h2>
      {ultimas.length ? (
        <ul className="flex flex-col">
          {ultimas.map((m) => (
            <li key={m.id} className="flex flex-col gap-0.5 border-t border-line-soft py-3 first:border-0 first:pt-0">
              <p className="text-sm text-muted tabular-nums">{br(m.data)}</p>
              <Link href={`/patrimonio/itens/${m.itemId}`} className="font-semibold hover:underline">
                <span className="font-mono">{m.codigo}</span> · {descreverItem(m)}
              </Link>
              <p className="text-[15px] text-ink-2">
                {rotuloAcao(m.acao)}
                {m.componente && ` · ${m.componente}`}
              </p>
              {m.observacoes && <p className="text-sm text-ink-2">{m.observacoes}</p>}
              <div className="text-sm text-muted">
                por {m.registradoNome ?? 'usuário removido'}
                {admin && (
                  <form action={excluirMovimentacao} className="ml-2 inline">
                    <input type="hidden" name="id" value={m.id} />
                    <input type="hidden" name="voltar" value="/patrimonio/movimentacoes" />
                    <BotaoConfirmar mensagem="Excluir esta movimentação do histórico? A situação e o responsável do item não voltam atrás." className="cursor-pointer font-semibold text-warn hover:underline">
                      Excluir
                    </BotaoConfirmar>
                  </form>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">Nenhuma movimentação registrada ainda.</p>
      )}
    </section>
  );

  return (
    <Pagina>
      <PageHeader
        secao="Patrimônio"
        icone="swap"
        titulo="Movimentações"
        subtitulo={editor ? 'Registre entregas, trocas, consertos e devoluções. O item é atualizado sozinho e a movimentação fica no histórico dele.' : 'Entregas, trocas, consertos e devoluções de itens do patrimônio.'}
      />
      <Conteudo>
        {editor ? (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
            <div className="lg:card lg:p-7">
              <MovimentacaoForm itens={itens} pessoas={pessoas} hoje={hojeISO()} itemInicial={itemInicial} />
            </div>
            {lista}
          </div>
        ) : (
          <div className="max-w-3xl">{lista}</div>
        )}
      </Conteudo>
    </Pagina>
  );
}

export default function Page(props: PageProps<'/patrimonio/movimentacoes'>) {
  return (
    <Suspense fallback={<Carregando />}>
      <Movimentacoes searchParams={props.searchParams} />
    </Suspense>
  );
}
