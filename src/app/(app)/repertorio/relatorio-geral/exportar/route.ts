import { pesquisarHistorico } from '@/modulos/repertorio/dados';
import { rotuloCulto } from '@/modulos/repertorio/cultos';
import { lerFiltros } from '../filtros';

const cel = (v: string) => `"${v.replace(/"/g, '""').replace(/^[=+\-@\t\r]/, "'$&")}"`;

export async function GET(request: Request) {
  const sp = Object.fromEntries(new URL(request.url).searchParams);
  const { historico } = lerFiltros(sp);
  const { linhas } = await pesquisarHistorico(historico, 5000);
  const csv = [
    ['Data', 'Tipo do culto', 'Músicas', 'Link da live', 'Observações'].map(cel).join(';'),
    ...linhas.map((a) =>
      [a.data, rotuloCulto(a.tipoCulto, a.tipoCultoOutro), a.musicas.map((m) => m.nome).join(' | '), a.linkLive ?? '', a.observacoes ?? '']
        .map(cel)
        .join(';'),
    ),
  ].join('\r\n');
  return new Response('﻿' + csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="repertorio-canaa.csv"',
      'Cache-Control': 'no-store',
    },
  });
}
