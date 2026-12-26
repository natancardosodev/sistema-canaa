import type { Metadata } from 'next';
import { Suspense } from 'react';
import { exigirModulo } from '@/core/auth';
import { componentesParaCartaz } from '@/modulos/aniversarios/dados';
import { Carregando, Conteudo, PageHeader, Pagina } from '@/components/shell/PageHeader';
import { EditorCartaz } from './EditorCartaz';

export const metadata: Metadata = { title: 'Gerar cartaz' };

async function Cartaz({ searchParams }: { searchParams: PageProps<'/aniversarios/cartaz'>['searchParams'] }) {
  await exigirModulo('aniversarios');
  const [componentes, sp] = await Promise.all([componentesParaCartaz(), searchParams]);
  const id = Number(Array.isArray(sp.id) ? sp.id[0] : sp.id);
  const inicial = componentes.find((c) => c.id === id) ?? null;

  return (
    <Pagina>
      <PageHeader
        secao="Aniversários"
        icone="cake"
        titulo="Gerar cartaz de aniversário"
        tituloCurto="Gerar cartaz"
        subtitulo="Escolha o aniversariante, o modelo e a foto. O cartaz sai em 1080 × 1920, no tamanho dos stories."
      />
      <Conteudo>
        <EditorCartaz key={inicial?.id ?? 'novo'} componentes={componentes} inicial={inicial} />
      </Conteudo>
    </Pagina>
  );
}

export default function Page({ searchParams }: PageProps<'/aniversarios/cartaz'>) {
  return (
    <Suspense fallback={<Carregando />}>
      <Cartaz searchParams={searchParams} />
    </Suspense>
  );
}
