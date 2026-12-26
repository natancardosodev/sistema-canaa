import type { LinhaRelatorio } from './dados';
import { CATEGORIAS, SITUACOES, precisaConserto } from './constantes';

/** Agrupamentos do relatório, a partir da lista completa de itens. */
export function montarRelatorio(todos: LinhaRelatorio[]) {
  const ativos = todos.filter((i) => i.situacao !== 'BAIXADO');
  const contar = <K extends string>(lista: LinhaRelatorio[], chave: (i: LinhaRelatorio) => K) => {
    const m = new Map<K, number>();
    for (const i of lista) m.set(chave(i), (m.get(chave(i)) ?? 0) + 1);
    return m;
  };
  const porCategoria = contar(ativos, (i) => i.categoria);
  const porSituacao = contar(todos, (i) => i.situacao);
  const porInstrumento = [...contar(ativos.filter((i) => i.categoria === 'INSTRUMENTO'), (i) => i.titulo.trim())].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR'));

  const desde = (d: string | null) => d ?? '9999-12-31';
  const conserto = ativos.filter(precisaConserto).sort((a, b) => desde(a.condicaoDesde).localeCompare(desde(b.condicaoDesde)) || a.codigo.localeCompare(b.codigo));
  const emConserto = ativos
    .filter((i) => i.situacao === 'EM_CONSERTO')
    .map((i) => ({ ...i, desdeConserto: i.entrega?.data ?? i.situacaoDesde }))
    .sort((a, b) => desde(a.desdeConserto).localeCompare(desde(b.desdeConserto)));
  const pendencias = ativos.filter((i) => i.responsavelAfastado || i.situacao === 'AGUARDANDO_DEVOLUCAO');

  return {
    total: ativos.length,
    baixados: todos.length - ativos.length,
    porCategoria: CATEGORIAS.map((c) => ({ rotulo: c.plural, valor: porCategoria.get(c.v) ?? 0 })).filter((x) => x.valor),
    porSituacao: SITUACOES.map((s) => ({ v: s.v, rotulo: s.r, valor: porSituacao.get(s.v) ?? 0 })).filter((x) => x.valor),
    porInstrumento: porInstrumento.map(([rotulo, valor]) => ({ rotulo, valor })),
    conserto,
    emConserto,
    pendencias,
  };
}
