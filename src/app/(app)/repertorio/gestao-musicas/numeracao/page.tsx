import type { Metadata } from 'next';
import { Suspense } from 'react';
import { asc } from 'drizzle-orm';
import { exigirModulo } from '@/core/auth';
import { db, musicas } from '@/db';
import { Carregando, Conteudo, PageHeader, Pagina } from '@/components/shell/PageHeader';
import { EditorNumeracao } from './EditorNumeracao';

export const metadata: Metadata = { title: 'Reorganizar a numeração' };

async function Numeracao() {
  await exigirModulo('repertorio', 'EDITOR');
  const lista = await db.select({ id: musicas.id, numero: musicas.numero, nome: musicas.nome, ativo: musicas.ativo }).from(musicas).orderBy(asc(musicas.numero));
  return (
    <Pagina>
      <PageHeader
        secao="Repertório"
        icone="music"
        titulo="Reorganizar a numeração"
        subtitulo="Digite o novo número ou use as setas. As outras músicas sobem ou descem sozinhas para abrir espaço."
      />
      <Conteudo className="max-w-2xl">
        <EditorNumeracao musicas={lista} />
      </Conteudo>
    </Pagina>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<Carregando />}>
      <Numeracao />
    </Suspense>
  );
}
