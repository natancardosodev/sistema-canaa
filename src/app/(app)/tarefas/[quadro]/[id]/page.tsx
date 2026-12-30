import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Carregando } from '@/components/shell/PageHeader';
import { quadroPorSlug } from '@/modulos/tarefas/quadros';
import { Quadro } from '../Quadro';

// O título da aba não mostra o título do card: o link pode ser aberto por quem não tem acesso ao quadro.
export async function generateMetadata({ params }: PageProps<'/tarefas/[quadro]/[id]'>): Promise<Metadata> {
  const q = quadroPorSlug((await params).quadro);
  return { title: q ? `Tarefas · ${q.nome}` : 'Tarefas' };
}

export default function Page(props: PageProps<'/tarefas/[quadro]/[id]'>) {
  return (
    <Suspense fallback={<Carregando />}>
      <Quadro params={props.params} searchParams={props.searchParams} comCard />
    </Suspense>
  );
}
