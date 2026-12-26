import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { exigirModulo, podeEditar, podeExcluir } from '@/core/auth';
import { buscarItem, historicoDoItem, listarItens, opcoesComponentes, opcoesEstantes, proximosCodigos } from '@/modulos/patrimonio/dados';
import { excluirItem } from '@/modulos/patrimonio/acoes/patrimonio';
import { CATEGORIAS, categoria, descreverItem, ehCategoria, rotuloCondicao } from '@/modulos/patrimonio/constantes';
import type { Categoria } from '@/modulos/patrimonio/schema';
import { br, haQuanto } from '@/lib/datas';
import { BotaoConfirmar } from '@/components/BotaoConfirmar';
import { IconSwap } from '@/components/icons';
import { Carregando, Conteudo, PageHeader, Pagina } from '@/components/shell/PageHeader';
import { Historico } from '../../Historico';
import { SeloCondicao, SeloSituacao } from '../../Selos';
import { ItemForm, type DadosItem } from '../ItemForm';

export const metadata: Metadata = { title: 'Item do patrimônio' };

function Linha({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-3 border-t border-line-soft py-2.5 text-[15px] first:border-0">
      <dt className="text-muted">{rotulo}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

async function Detalhe({ params, searchParams }: { params: PageProps<'/patrimonio/itens/[id]'>['params']; searchParams: PageProps<'/patrimonio/itens/[id]'>['searchParams'] }) {
  const u = await exigirModulo('patrimonio');
  const editor = podeEditar(u, 'patrimonio');
  const { id } = await params;
  const sp = await searchParams;
  const novo = id === 'novo';
  if (novo && !editor) notFound();
  const item = novo ? null : await buscarItem(Number(id) || 0);
  if (!novo && !item) notFound();

  const [historico, pessoas, estantes, proximos, todos] = await Promise.all([
    item ? historicoDoItem(item.id) : [],
    opcoesComponentes(),
    opcoesEstantes(),
    proximosCodigos(),
    editor ? listarItens({ baixados: true }) : [],
  ]);
  const titulos: Record<string, string[]> = {};
  for (const t of todos) {
    const l = (titulos[t.categoria] ??= []);
    if (!l.includes(t.titulo)) l.push(t.titulo);
  }

  const catInicial: Categoria = ehCategoria(String(sp.categoria ?? '')) ? (String(sp.categoria) as Categoria) : 'INSTRUMENTO';
  const inicial: DadosItem = item ?? {
    categoria: catInicial,
    codigo: proximos[catInicial],
    titulo: '',
    marca: null,
    modelo: null,
    referencia: null,
    situacao: 'DISPONIVEL',
    condicao: 'BOM',
    defeitos: null,
    responsavelId: null,
    sigla: null,
    estanteId: null,
    usuarios: [],
    acessorios: null,
    observacoes: null,
  };
  const nomeDe = (pid: number | null) => pessoas.find((p) => p.id === pid);
  const resp = item && nomeDe(item.responsavelId);
  const estante = item && estantes.find((s) => s.id === item.estanteId);

  const resumo = item && (
    <section aria-label="Resumo do item" className="card flex flex-col gap-4 p-5">
      <div className="flex flex-wrap items-center gap-2">
        <SeloSituacao v={item.situacao} />
        <SeloCondicao v={item.condicao} />
      </div>
      <dl>
        <Linha rotulo="Categoria">{categoria(item.categoria)?.r}</Linha>
        {item.referencia && <Linha rotulo="Referência">{item.referencia}</Linha>}
        {item.categoria === 'PASTA' ? (
          <>
            {item.sigla && <Linha rotulo="Sigla">{item.sigla}</Linha>}
            <Linha rotulo="Estante">{estante?.codigo ?? 'Sem estante'}</Linha>
            <Linha rotulo="Quem usa">{item.usuarios.map((x) => nomeDe(x)?.nome).filter(Boolean).join(', ') || 'Ninguém'}</Linha>
          </>
        ) : (
          <Linha rotulo="Está com">
            {resp ? resp.nome : 'A banda'}
            {resp?.afastado && <span className="text-gold"> (afastado: pendência de devolução)</span>}
          </Linha>
        )}
        {item.situacaoDesde && <Linha rotulo="Situação desde">{br(item.situacaoDesde)}</Linha>}
        {item.condicao !== 'BOM' && (
          <Linha rotulo={rotuloCondicao(item.condicao)}>
            {item.defeitos}
            {item.condicaoDesde && <span className="block text-sm text-muted">desde {br(item.condicaoDesde)}, {haQuanto(item.condicaoDesde)}</span>}
          </Linha>
        )}
        {item.acessorios && <Linha rotulo="Acessórios">{item.acessorios}</Linha>}
        {item.observacoes && <Linha rotulo="Observações">{item.observacoes}</Linha>}
      </dl>
      {editor && (
        <Link href={`/patrimonio/movimentacoes?item=${item.id}`} className="btn-primary">
          <IconSwap size={18} />
          Registrar movimentação
        </Link>
      )}
    </section>
  );

  return (
    <Pagina>
      <PageHeader
        secao="Patrimônio"
        icone="box"
        titulo={item ? `${item.codigo} · ${descreverItem(item)}` : 'Novo item'}
        tituloCurto={item ? item.codigo : 'Novo item'}
        subtitulo={item ? undefined : `O código já vem com o próximo número livre de cada categoria: ${CATEGORIAS.map((c) => proximos[c.v]).join(', ')}.`}
      />
      <Conteudo>
        <Link href="/patrimonio/itens" className="link text-[15px]">‹ Itens</Link>
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="flex flex-col gap-6">
            {!editor && resumo}
            {editor && (
              <div className="w-full lg:card lg:p-7">
                <ItemForm inicial={inicial} proximos={proximos} pessoas={pessoas} estantes={estantes.filter((s) => s.id !== item?.id)} titulos={titulos} />
              </div>
            )}
            {item && podeExcluir(u) && (
              <form action={excluirItem}>
                <input type="hidden" name="id" value={item.id} />
                <p className="mb-2 text-sm text-muted">Para itens vendidos ou perdidos, prefira a situação Baixado: o código e o histórico continuam. Excluir apaga o item e as movimentações dele de vez.</p>
                <BotaoConfirmar mensagem={`Excluir o item ${item.codigo} e todo o histórico dele? Isso não pode ser desfeito.`} className="cursor-pointer text-sm font-semibold text-warn hover:underline">
                  Excluir item
                </BotaoConfirmar>
              </form>
            )}
          </div>
          {item && (
            <aside className="flex flex-col gap-6 lg:sticky lg:top-6">
              {editor && resumo}
              <section aria-label="Histórico" className="card flex flex-col gap-4 p-5">
                <h2 className="font-display text-xl font-semibold">Histórico</h2>
                <Historico movs={historico} admin={podeExcluir(u)} voltar={`/patrimonio/itens/${item.id}`} />
              </section>
            </aside>
          )}
        </div>
      </Conteudo>
    </Pagina>
  );
}

export default function Page(props: PageProps<'/patrimonio/itens/[id]'>) {
  return (
    <Suspense fallback={<Carregando />}>
      <Detalhe params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
