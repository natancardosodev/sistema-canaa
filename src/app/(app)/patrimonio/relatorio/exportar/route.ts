import { getUsuario, podeAcessar } from '@/core/auth';
import { dadosRelatorio } from '@/modulos/patrimonio/dados';
import { categoria, precisaConserto, rotuloCondicao, rotuloSituacao } from '@/modulos/patrimonio/constantes';
import { br } from '@/lib/datas';

const cel = (v: string | number | null | undefined) => `"${String(v ?? '').replace(/"/g, '""').replace(/^[=+\-@\t\r]/, "'$&")}"`;

/** Todos os itens do patrimônio, com a coluna "Precisa de conserto" para filtrar na planilha. */
export async function GET() {
  const u = await getUsuario();
  if (!u || !podeAcessar(u, 'patrimonio')) return new Response('Sem acesso', { status: 403 });
  const itens = await dadosRelatorio();
  const cab = ['Código', 'Categoria', 'Item', 'Marca', 'Modelo', 'Referência', 'Situação', 'Situação desde', 'Condição', 'Defeitos', 'Condição desde', 'Precisa de conserto', 'Com quem'];
  const linhas = itens.map((i) =>
    [
      i.codigo,
      categoria(i.categoria)?.r,
      i.titulo,
      i.marca,
      i.modelo,
      i.referencia,
      rotuloSituacao(i.situacao),
      br(i.situacaoDesde),
      rotuloCondicao(i.condicao),
      i.defeitos,
      br(i.condicaoDesde),
      precisaConserto(i) ? 'Sim' : 'Não',
      (i.responsavel ?? 'Banda') + (i.responsavelAfastado ? ' (afastado)' : ''),
    ]
      .map(cel)
      .join(';'),
  );
  return new Response('﻿' + [cab.map(cel).join(';'), ...linhas].join('\r\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="patrimonio-canaa.csv"',
      'Cache-Control': 'no-store',
    },
  });
}
