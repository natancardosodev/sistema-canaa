import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { exigirModulo, podeAcessar, podeExcluir } from '@/core/auth';
import { itensDoComponente } from '@/modulos/patrimonio/dados';
import { descreverItem, rotuloSituacao } from '@/modulos/patrimonio/constantes';
import { buscarComponente } from '@/modulos/componentes/dados';
import { excluirComponente } from '@/modulos/componentes/acoes/componentes';
import { hojeISO } from '@/lib/datas';
import { BotaoConfirmar } from '@/components/BotaoConfirmar';
import { Carregando, Conteudo, PageHeader, Pagina } from '@/components/shell/PageHeader';
import { ComponenteForm } from '../ComponenteForm';

export const metadata: Metadata = { title: 'Componente' };

async function Editar({ params }: { params: PageProps<'/componentes/cadastro/[id]'>['params'] }) {
  const u = await exigirModulo('componentes', 'EDITOR');
  const { id } = await params;
  const novo = id === 'novo';
  const comp = novo ? null : await buscarComponente(Number(id) || 0);
  if (!novo && !comp) notFound();
  const itens = comp && podeAcessar(u, 'patrimonio') ? await itensDoComponente(comp.id) : [];

  return (
    <Pagina>
      <PageHeader secao="Componentes" icone="users" titulo={comp ? comp.nomeCurto || comp.nome : 'Novo componente'} subtitulo={comp ? comp.nome : 'Os campos seguem a ficha de cadastro da banda.'} />
      <Conteudo>
        <Link href="/componentes/cadastro" className="link text-[15px]">‹ Componentes</Link>
        <div className="w-full max-w-3xl lg:card lg:p-7">
          <ComponenteForm inicial={comp} hoje={hojeISO()} />
        </div>
        {itens.length > 0 && (
          <section aria-label="Itens do patrimônio" className="card max-w-3xl p-5">
            <h2 className="mb-2 font-display text-xl font-semibold">Itens do patrimônio com {comp?.nomeCurto || comp?.nome.split(' ')[0]}</h2>
            <ul className="flex flex-col">
              {itens.map((i) => (
                <li key={i.id} className="border-t border-line-soft first:border-0">
                  <Link href={`/patrimonio/itens/${i.id}`} className="flex items-baseline gap-3 py-2.5 hover:underline">
                    <span className="font-mono font-semibold">{i.codigo}</span>
                    <span className="flex-1">{descreverItem(i)}</span>
                    <span className="text-sm text-muted">{rotuloSituacao(i.situacao)}{i.condicao !== 'BOM' ? ' · com defeito' : ''}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {comp && podeExcluir(u) && (
          <form action={excluirComponente} className="max-w-3xl">
            <input type="hidden" name="id" value={comp.id} />
            <p className="mb-2 text-sm text-muted">Para quem saiu da banda, prefira a situação Afastado: o histórico continua. Excluir apaga o cadastro de vez.</p>
            <BotaoConfirmar mensagem={`Excluir o cadastro de ${comp.nome}? Isso não pode ser desfeito.`} className="cursor-pointer text-sm font-semibold text-warn hover:underline">
              Excluir cadastro
            </BotaoConfirmar>
          </form>
        )}
      </Conteudo>
    </Pagina>
  );
}

export default function Page(props: PageProps<'/componentes/cadastro/[id]'>) {
  return (
    <Suspense fallback={<Carregando />}>
      <Editar params={props.params} />
    </Suspense>
  );
}
