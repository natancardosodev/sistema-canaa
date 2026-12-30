// Registro das funcionalidades do Sistema Canaã.
// O menu, a tela inicial, as permissões e a proteção das rotas leem daqui.
// Para criar uma funcionalidade: crie src/modulos/<id>/ (schema, dados, ações), as rotas em
// src/app/(app)/<id>/, e registre-a abaixo.

export type IconeId = 'music' | 'calendar' | 'chart' | 'check' | 'users' | 'grid' | 'cake' | 'image' | 'box' | 'swap' | 'book' | 'board';

export type Rota = {
  href: string;
  rotulo: string;
  /** Nome curto, para as abas do celular. */
  curto: string;
  icone: IconeId;
  /** Abre sem login. */
  publica?: boolean;
  /** Nível mínimo para ver a rota no menu (padrão: Leitor). */
  nivel?: 'EDITOR';
};

export type Modulo = {
  id: string;
  nome: string;
  descricao: string;
  icone: IconeId;
  rotas: Rota[];
  /** Aparece no menu como "em breve" e ainda não tem rotas. */
  emBreve?: boolean;
  /** Funcionalidades com acesso próprio que aparecem juntas no menu (os quadros de Tarefas). */
  grupo?: { id: string; nome: string };
  /** Caminho das rotas, quando não é /<id> (ex.: /tarefas/secretaria). */
  base?: string;
};

const TAREFAS = { id: 'tarefas', nome: 'Tarefas' };

export const MODULOS = [
  {
    id: 'repertorio',
    nome: 'Repertório',
    descricao: 'Músicas tocadas nos cultos',
    icone: 'music',
    rotas: [
      { href: '/repertorio/gestao-musicas', rotulo: 'Gestão de músicas', curto: 'Músicas', icone: 'music' },
      { href: '/repertorio/harpa-crista', rotulo: 'Músicas da Harpa Cristã', curto: 'Harpa', icone: 'book' },
      { href: '/repertorio/cadastro-apresentacoes', rotulo: 'Registrar culto', curto: 'Registrar', icone: 'calendar', nivel: 'EDITOR' },
      { href: '/repertorio/relatorio-geral', rotulo: 'Relatório geral', curto: 'Relatório', icone: 'chart', publica: true },
    ],
  },
  {
    id: 'componentes',
    nome: 'Componentes',
    descricao: 'Quem faz parte da banda',
    icone: 'users',
    rotas: [
      { href: '/componentes/cadastro', rotulo: 'Cadastro', curto: 'Cadastro', icone: 'users' },
      { href: '/componentes/relatorio', rotulo: 'Relatório', curto: 'Relatório', icone: 'chart' },
    ],
  },
  {
    id: 'aniversarios',
    nome: 'Aniversários',
    descricao: 'Aniversariantes da banda e cartaz de parabéns',
    icone: 'cake',
    rotas: [
      { href: '/aniversarios/lista', rotulo: 'Aniversariantes', curto: 'Lista', icone: 'cake' },
      { href: '/aniversarios/cartaz', rotulo: 'Gerar cartaz', curto: 'Cartaz', icone: 'image' },
    ],
  },
  {
    id: 'frequencia',
    nome: 'Frequência',
    descricao: 'Presença nos cultos e atividades',
    icone: 'check',
    rotas: [
      { href: '/frequencia/chamada', rotulo: 'Registrar presença', curto: 'Chamada', icone: 'check', nivel: 'EDITOR' },
      { href: '/frequencia/relatorio', rotulo: 'Relatório geral', curto: 'Relatório', icone: 'chart' },
      { href: '/frequencia/pessoa', rotulo: 'Por pessoa', curto: 'Pessoa', icone: 'users' },
      { href: '/frequencia/mes', rotulo: 'Por mês', curto: 'Mês', icone: 'calendar' },
    ],
  },
  {
    id: 'patrimonio',
    nome: 'Patrimônio',
    descricao: 'Instrumentos, estantes, pastas e equipamentos da banda',
    icone: 'box',
    rotas: [
      { href: '/patrimonio/itens', rotulo: 'Itens', curto: 'Itens', icone: 'box' },
      { href: '/patrimonio/movimentacoes', rotulo: 'Movimentações', curto: 'Movimentar', icone: 'swap' },
      { href: '/patrimonio/relatorio', rotulo: 'Relatório', curto: 'Relatório', icone: 'chart' },
    ],
  },
  {
    id: 'tarefas-secretaria',
    nome: 'Tarefas da Secretaria',
    descricao: 'Quadro de tarefas da Secretaria',
    icone: 'board',
    grupo: TAREFAS,
    base: '/tarefas/secretaria',
    rotas: [{ href: '/tarefas/secretaria', rotulo: 'Secretaria', curto: 'Secretaria', icone: 'board' }],
  },
  {
    id: 'tarefas-arquivistas',
    nome: 'Tarefas dos Arquivistas',
    descricao: 'Quadro de tarefas dos Arquivistas',
    icone: 'board',
    grupo: TAREFAS,
    base: '/tarefas/arquivistas',
    rotas: [{ href: '/tarefas/arquivistas', rotulo: 'Arquivistas', curto: 'Arquivistas', icone: 'board' }],
  },
  {
    id: 'tarefas-maestros',
    nome: 'Tarefas dos Maestros',
    descricao: 'Quadro de tarefas dos Maestros',
    icone: 'board',
    grupo: TAREFAS,
    base: '/tarefas/maestros',
    rotas: [{ href: '/tarefas/maestros', rotulo: 'Maestros', curto: 'Maestros', icone: 'board' }],
  },
] as const satisfies readonly Modulo[];

export type ModuloId = (typeof MODULOS)[number]['id'];
export const IDS_MODULOS = MODULOS.map((m) => m.id) as ModuloId[];

export function buscarModulo(id: string): Modulo | undefined {
  return MODULOS.find((m) => m.id === id);
}

/** Funcionalidade dona de um caminho (/repertorio/... → repertorio). */
export function moduloDoCaminho(caminho: string): Modulo | undefined {
  return MODULOS.find((m) => {
    const base = 'base' in m ? m.base : `/${m.id}`;
    return caminho === base || caminho.startsWith(`${base}/`);
  });
}

/** Caminhos que exigem login: tudo dentro de um módulo, menos as rotas públicas. */
export function rotaPublica(caminho: string) {
  return MODULOS.some((m) => (m.rotas as readonly Rota[]).some((r) => r.publica && (caminho === r.href || caminho.startsWith(r.href + '/'))));
}
