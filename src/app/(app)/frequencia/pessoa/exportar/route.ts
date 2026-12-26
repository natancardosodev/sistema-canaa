import { getUsuario, podeAcessar, podeEditar } from '@/core/auth';
import { registros } from '@/modulos/frequencia/dados';
import { SITUACOES, rotuloTipo } from '@/modulos/frequencia/constantes';
import { br } from '@/lib/datas';
import { lerPeriodo } from '../../periodo';

const cel = (v: string | number | null) => `"${String(v ?? '').replace(/"/g, '""').replace(/^[=+\-@\t\r]/, "'$&")}"`;

/** Histórico de chamadas do período (de uma pessoa, se vier id). Observações só para editores. */
export async function GET(request: Request) {
  const u = await getUsuario();
  if (!u || !podeAcessar(u, 'frequencia')) return new Response('Sem acesso', { status: 403 });
  const sp = Object.fromEntries(new URL(request.url).searchParams);
  const f = lerPeriodo(sp);
  const id = Number(sp.id) || undefined;
  const rs = await registros({ de: f.de, ate: f.ate, tipo: f.tipo, componenteId: id });
  const editor = podeEditar(u, 'frequencia');

  const cab = ['Data', 'Tipo', 'Componente', 'Situação'];
  if (editor) cab.push('Observação');
  const linhas = rs.map((r) => {
    const l: (string | null)[] = [br(r.data), rotuloTipo(r.tipo), r.nome, SITUACOES.find((s) => s.v === r.situacao)!.r];
    if (editor) l.push(r.observacao);
    return l.map(cel).join(';');
  });
  const nome = id && rs[0] ? `frequencia-${rs[0].nome.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-')}` : 'frequencia-canaa';
  return new Response('﻿' + [cab.map(cel).join(';'), ...linhas].join('\r\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${nome}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
