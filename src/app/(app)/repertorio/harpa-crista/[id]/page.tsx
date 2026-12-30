import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { exigirModulo, podeExcluir } from '@/core/auth';
import { buscarHino } from '@/modulos/repertorio/dados-harpa';
import { excluirHino } from '@/modulos/repertorio/acoes/harpa';
import { BotaoConfirmar } from '@/components/BotaoConfirmar';
import { Carregando, Conteudo, PageHeader, Pagina } from '@/components/shell/PageHeader';
import { HinoForm } from '../HinoForm';

export const metadata: Metadata = { title: 'Música da Harpa Cristã' };

async function Editar({ params }: { params: PageProps<'/repertorio/harpa-crista/[id]'>['params'] }) {
  const u = await exigirModulo('repertorio', 'EDITOR');
  const { id } = await params;
  const novo = id === 'novo';
  const hino = novo ? null : await buscarHino(Number(id) || 0);
  if (!novo && !hino) notFound();

  return (
    <Pagina>
      <PageHeader
        secao="Repertório"
        icone="book"
        titulo={hino ? `HC ${hino.numero} · ${hino.nome}` : 'Nova música da Harpa'}
        tituloCurto={hino ? `HC ${hino.numero}` : 'Nova música'}
        subtitulo={hino ? 'Música da Harpa Cristã' : 'Número e nome são obrigatórios; o resto pode ficar para depois.'}
      />
      <Conteudo>
        <Link href="/repertorio/harpa-crista" className="link text-[15px]">‹ Músicas da Harpa Cristã</Link>
        <div className="w-full max-w-3xl lg:card lg:p-7">
          <HinoForm inicial={hino} />
        </div>
        {hino && podeExcluir(u) && (
          <form action={excluirHino} className="max-w-3xl">
            <input type="hidden" name="id" value={hino.id} />
            <BotaoConfirmar mensagem={`Excluir HC ${hino.numero} · ${hino.nome}? Isso não pode ser desfeito.`} className="cursor-pointer text-sm font-semibold text-warn hover:underline">
              Excluir música
            </BotaoConfirmar>
          </form>
        )}
      </Conteudo>
    </Pagina>
  );
}

export default function Page(props: PageProps<'/repertorio/harpa-crista/[id]'>) {
  return (
    <Suspense fallback={<Carregando />}>
      <Editar params={props.params} />
    </Suspense>
  );
}
