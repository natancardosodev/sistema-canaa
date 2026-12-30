import Link from 'next/link';
import { dadosRelatorio, ultimasMovimentacoes } from '@/modulos/patrimonio/dados';
import { montarRelatorio } from '@/modulos/patrimonio/relatorio';
import { descreverItem, rotuloAcao } from '@/modulos/patrimonio/constantes';
import { br } from '@/lib/datas';
import { Bloco, Numero, Subtitulo } from './Bloco';
import { Detalhes } from './Detalhes';

export async function BlocoPatrimonio({ editor, nivel }: { editor: boolean; nivel?: string }) {
  const [todos, ultimas] = await Promise.all([dadosRelatorio(), ultimasMovimentacoes(4)]);
  const r = montarRelatorio(todos);
  const links = [
    { href: '/patrimonio/itens', rotulo: 'Itens' },
    { href: '/patrimonio/relatorio', rotulo: 'Relatório' },
  ];
  if (editor) links.splice(1, 0, { href: '/patrimonio/movimentacoes', rotulo: 'Registrar movimentação' });

  return (
    <Bloco titulo="Patrimônio" icone="box" nivel={nivel} links={links}>
      <div className="grid grid-cols-3 gap-4">
        <Numero valor={r.total} rotulo={r.total === 1 ? 'item' : 'itens'} />
        <Link href="/patrimonio/relatorio#t-conserto" className="rounded-lg hover:bg-subtle/60">
          <Numero valor={r.conserto.length} rotulo="precisam de conserto" />
        </Link>
        <Numero valor={r.emConserto.length} rotulo="em conserto" />
      </div>
      {r.pendencias.length > 0 && (
        <p className="rounded-lg bg-warn-soft px-3.5 py-2.5 text-sm text-warn">
          {r.pendencias.length} {r.pendencias.length === 1 ? 'item precisa' : 'itens precisam'} voltar para a banda (com afastados ou aguardando devolução).
        </p>
      )}
      <Detalhes rotulo="Ver últimas movimentações">
        <div>
          <Subtitulo>Últimas movimentações</Subtitulo>
        {ultimas.length ? (
          <ul className="flex flex-col gap-2 text-[15px]">
            {ultimas.map((m) => (
              <li key={m.id} className="flex items-baseline justify-between gap-3">
                <Link href={`/patrimonio/itens/${m.itemId}`} className="min-w-0 truncate hover:underline">
                  <span className="font-mono font-semibold">{m.codigo}</span> {descreverItem(m)}
                  <span className="text-muted"> · {rotuloAcao(m.acao)}{m.componente ? `, ${m.componente}` : ''}</span>
                </Link>
                <span className="shrink-0 text-sm text-muted tabular-nums">{br(m.data).slice(0, 5)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">Nenhuma movimentação registrada ainda.</p>
        )}
        </div>
      </Detalhes>
    </Bloco>
  );
}
