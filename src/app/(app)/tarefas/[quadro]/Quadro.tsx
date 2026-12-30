import { notFound } from 'next/navigation';
import { io } from 'next/cache';
import { ROTULO_NIVEL, exigirModulo, papelNo, podeEditar, podeExcluir } from '@/core/auth';
import { PageHeader, Pagina } from '@/components/shell/PageHeader';
import { buscarCard, contarPendencias, listarCards, opcoesResponsaveis } from '@/modulos/tarefas/dados';
import { quadroPorSlug } from '@/modulos/tarefas/quadros';
import { QuadroCliente } from './QuadroCliente';

const SUBTITULO = {
  ADMIN: 'Você é admin geral: pode tudo neste quadro, inclusive excluir.',
  EDITOR: 'Você é Editor neste quadro: cria, move e conclui tarefas.',
  LEITOR: 'Você é Leitor neste quadro: vê as tarefas, escreve atualizações e marca o checklist.',
};

/** Quadro de tarefas; com `cardId`, já abre aquela tarefa (o link copiado do card). */
export async function Quadro({ params, searchParams, comCard }: { params: Promise<{ quadro: string; id?: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>; comCard?: boolean }) {
  const p = await params;
  const q = quadroPorSlug(p.quadro);
  if (!q) notFound();
  const u = await exigirModulo(q.modulo);
  await io();
  const sp = await searchParams;
  const todos = sp.concluidos === 'todos';
  const cardId = comCard ? Number(p.id) : 0;
  if (comCard && !(cardId > 0)) notFound();
  const editor = podeEditar(u, q.modulo);
  const [{ cards, concluidosAntigos }, card, opcoes] = await Promise.all([
    listarCards(q.valor, todos),
    cardId ? buscarCard(cardId, q.valor) : null,
    editor ? opcoesResponsaveis(q) : [],
  ]);
  const nivel = papelNo(u, q.modulo)!;

  return (
    <Pagina>
      <PageHeader secao="Tarefas" icone="board" titulo={q.nome} subtitulo={SUBTITULO[nivel]} />
      <QuadroCliente
        quadro={{ slug: q.slug, nome: q.nome }}
        cards={cards}
        concluidosAntigos={todos ? 0 : concluidosAntigos}
        todosConcluidos={todos}
        pendencias={contarPendencias(cards, u.id)}
        card={card}
        cardNaoEncontrado={!!cardId && !card}
        opcoes={opcoes}
        eu={{ id: u.id, nivel: ROTULO_NIVEL[nivel] }}
        editor={editor}
        admin={podeExcluir(u)}
      />
    </Pagina>
  );
}
