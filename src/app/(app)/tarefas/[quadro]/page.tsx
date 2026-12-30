import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Carregando } from '@/components/shell/PageHeader';
import { quadroPorSlug } from '@/modulos/tarefas/quadros';
import { Quadro } from './Quadro';

export async function generateMetadata({ params }: PageProps<'/tarefas/[quadro]'>): Promise<Metadata> {
  const q = quadroPorSlug((await params).quadro);
  return { title: q ? `Tarefas · ${q.nome}` : 'Tarefas' };
}

export default function Page(props: PageProps<'/tarefas/[quadro]'>) {
  return (
    <Suspense fallback={<Carregando />}>
      <Quadro params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
