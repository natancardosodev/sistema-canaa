import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { exigirModulo } from '@/core/auth';
import { dadosRelatorio } from '@/modulos/patrimonio/dados';
import { montarRelatorio } from '@/modulos/patrimonio/relatorio';
import { descreverItem, rotuloCondicao } from '@/modulos/patrimonio/constantes';
import { br, haQuanto, hojeISO } from '@/lib/datas';
import { IconDownload } from '@/components/icons';
import { Carregando, Conteudo, PageHeader, Pagina } from '@/components/shell/PageHeader';
import { Barras } from '../../_painel/Bloco';
import { Numero } from '../../frequencia/Graficos';
import { BotaoImprimir } from '../../frequencia/mes/BotaoImprimir';
import { SeloSituacao } from '../Selos';

export const metadata: Metadata = { title: 'Relatório do patrimônio' };

function Tabela({ titulo, descricao, vazio, cab, children, id }: { titulo: string; descricao: string; vazio: string; cab: string[]; children: React.ReactNode[]; id: string }) {
  return (
    <section aria-labelledby={id} className="card overflow-hidden break-inside-avoid">
      <div className="border-b border-line px-5 py-4 lg:px-6">
        <h2 id={id} className="font-display text-[20px] font-semibold">
          {titulo} <span className="font-sans text-base font-normal text-muted">({children.length})</span>
        </h2>
        <p className="text-sm text-muted">{descricao}</p>
      </div>
      {children.length ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[15px]">
            <thead className="text-sm text-muted">
              <tr>
                {cab.map((c) => (
                  <th key={c} className="px-5 py-2.5 font-semibold first:lg:pl-6">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>{children}</tbody>
          </table>
        </div>
      ) : (
        <p className="px-5 py-6 text-muted lg:px-6">{vazio}</p>
      )}
    </section>
  );
}

const TD = 'border-t border-line-soft px-5 py-3 align-top first:lg:pl-6';

async function Relatorio() {
  await exigirModulo('patrimonio');
  const r = montarRelatorio(await dadosRelatorio());

  return (
    <Pagina>
      <PageHeader
        secao="Patrimônio"
        icone="chart"
        titulo="Relatório do patrimônio"
        tituloCurto="Relatório"
        subtitulo="O que precisa de conserto, o que está no conserto e o que precisa voltar para a banda."
        acao={
          <div className="flex gap-2 print:hidden">
            <a href="/patrimonio/relatorio/exportar" className="btn-secondary">
              <IconDownload size={18} />
              Exportar CSV
            </a>
            <BotaoImprimir />
          </div>
        }
      />
      <Conteudo>
        <h2 className="hidden font-display text-2xl font-semibold print:block">Patrimônio da Banda Canaã · {br(hojeISO())}</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          <Numero rotulo="Itens" valor={r.total} detalhe={r.baixados ? `e ${r.baixados} ${r.baixados === 1 ? 'baixado' : 'baixados'}` : undefined} />
          <Numero rotulo="Precisam de conserto" valor={<span className={r.conserto.length ? 'text-gold' : ''}>{r.conserto.length}</span>} detalhe="ainda não foram para o conserto" />
          <Numero rotulo="Em conserto" valor={r.emConserto.length} />
          <Numero rotulo="Pendências de devolução" valor={r.pendencias.length} detalhe="com afastados ou aguardando" />
        </div>

        <Tabela
          id="t-conserto"
          titulo="Precisam de conserto"
          descricao="Itens com defeito que ainda não foram entregues para conserto, do mais antigo para o mais recente."
          vazio="Nenhum item com defeito esperando conserto."
          cab={['Código', 'Item', 'Defeitos', 'Desde', 'Com quem']}
        >
          {r.conserto.map((i) => (
            <tr key={i.id}>
              <td className={`${TD} font-mono font-semibold`}>
                <Link href={`/patrimonio/itens/${i.id}`} className="hover:underline">{i.codigo}</Link>
              </td>
              <td className={TD}>
                {descreverItem(i)}
                <span className="block text-sm text-muted">{rotuloCondicao(i.condicao)}</span>
              </td>
              <td className={`${TD} min-w-56 text-ink-2`}>{i.defeitos || '—'}</td>
              <td className={`${TD} whitespace-nowrap`}>{i.condicaoDesde ? haQuanto(i.condicaoDesde) : '—'}</td>
              <td className={TD}>
                {i.responsavel ?? 'Banda'}
                {i.situacao !== 'DISPONIVEL' && <span className="block"><SeloSituacao v={i.situacao} /></span>}
              </td>
            </tr>
          ))}
        </Tabela>

        <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
          <Tabela id="t-em-conserto" titulo="Em conserto" descricao="Desde quando estão no conserto e com quem foram entregues." vazio="Nenhum item no conserto." cab={['Código', 'Item', 'Desde', 'Entregue por']}>
            {r.emConserto.map((i) => (
              <tr key={i.id}>
                <td className={`${TD} font-mono font-semibold`}>
                  <Link href={`/patrimonio/itens/${i.id}`} className="hover:underline">{i.codigo}</Link>
                </td>
                <td className={TD}>{descreverItem(i)}</td>
                <td className={`${TD} whitespace-nowrap`}>
                  {br(i.desdeConserto) || '—'}
                  {i.desdeConserto && <span className="block text-sm text-muted">{haQuanto(i.desdeConserto)}</span>}
                </td>
                <td className={TD}>{i.entrega?.componente ?? i.entrega?.registradoNome ?? '—'}</td>
              </tr>
            ))}
          </Tabela>
          <Tabela id="t-pendencias" titulo="Pendências de devolução" descricao="Itens com componentes afastados ou marcados como aguardando devolução." vazio="Nenhuma pendência." cab={['Código', 'Item', 'Com quem']}>
            {r.pendencias.map((i) => (
              <tr key={i.id}>
                <td className={`${TD} font-mono font-semibold`}>
                  <Link href={`/patrimonio/itens/${i.id}`} className="hover:underline">{i.codigo}</Link>
                </td>
                <td className={TD}>{descreverItem(i)}</td>
                <td className={TD}>
                  {i.responsavel ?? 'Banda'}
                  {i.responsavelAfastado && <span className="text-gold"> (afastado)</span>}
                </td>
              </tr>
            ))}
          </Tabela>
        </div>

        <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
          <section aria-label="Por categoria" className="card flex flex-col gap-4 p-5 break-inside-avoid lg:p-6">
            <h2 className="font-display text-[20px] font-semibold">Por categoria</h2>
            <Barras itens={r.porCategoria} />
          </section>
          <section aria-label="Por situação" className="card flex flex-col gap-4 p-5 break-inside-avoid lg:p-6">
            <h2 className="font-display text-[20px] font-semibold">Por situação</h2>
            <Barras itens={r.porSituacao} />
          </section>
          <section aria-label="Instrumentos por tipo" className="card flex flex-col gap-4 p-5 break-inside-avoid lg:p-6">
            <h2 className="font-display text-[20px] font-semibold">Instrumentos por tipo</h2>
            {r.porInstrumento.length ? <Barras itens={r.porInstrumento} /> : <p className="text-sm text-muted">Nenhum instrumento cadastrado.</p>}
          </section>
        </div>
      </Conteudo>
    </Pagina>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Carregando />}>
      <Relatorio />
    </Suspense>
  );
}
