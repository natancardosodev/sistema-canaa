import { getUsuario, podeAcessar, podeEditar } from '@/core/auth';
import { listarComponentes } from '@/modulos/componentes/dados';
import { rotuloSituacao } from '@/modulos/componentes/constantes';
import { br } from '@/lib/datas';
import { lerFiltros } from '../filtros';

const cel = (v: string | number | null) => `"${String(v ?? '').replace(/"/g, '""').replace(/^[=+\-@\t\r]/, "'$&")}"`;

export async function GET(request: Request) {
  const u = await getUsuario();
  if (!u || !podeAcessar(u, 'componentes')) return new Response('Sem acesso', { status: 403 });
  const pessoais = podeEditar(u, 'componentes');
  const lista = await listarComponentes(lerFiltros(Object.fromEntries(new URL(request.url).searchParams)), pessoais);

  const cab = ['Nome', 'Nome curto', 'Situação', 'Instrumento principal', 'Outros instrumentos', 'Entrada', 'Instrumento da igreja'];
  if (pessoais) cab.push('Nascimento', 'Idade', 'Telefone', 'E-mail');
  const linhas = lista.map((c) => {
    const principal = c.instrumentos.find((i) => i.principal)?.instrumento ?? '';
    const l: (string | number | null)[] = [
      c.nome,
      c.nomeCurto,
      rotuloSituacao(c.situacao),
      principal,
      c.instrumentos.filter((i) => !i.principal).map((i) => i.instrumento).join(' | '),
      c.entrada ? (c.entradaSoAno ? c.entrada.slice(0, 4) : br(c.entrada)) : '',
      c.instrumentoDaIgreja ? 'Sim' : 'Não',
    ];
    if (pessoais) l.push(br(c.nascimento), c.idade, c.telefone, c.email);
    return l.map(cel).join(';');
  });
  return new Response('﻿' + [cab.map(cel).join(';'), ...linhas].join('\r\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="componentes-canaa.csv"',
      'Cache-Control': 'no-store',
    },
  });
}
