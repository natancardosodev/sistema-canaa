import { date, index, integer, pgSchema, primaryKey, serial, text, timestamp, type AnyPgColumn } from 'drizzle-orm/pg-core';
import { componentes } from '@/modulos/componentes/schema';
import { usuarios } from '@/db/core';

/** Patrimônio: instrumentos, estantes, pastas, ferramentas e equipamentos da banda. */
export const esquemaPatrimonio = pgSchema('patrimonio');

export const categoriaItem = esquemaPatrimonio.enum('categoria', ['INSTRUMENTO', 'ESTANTE', 'PASTA', 'FERRAMENTA', 'EQUIPAMENTO']);
/** Onde o item está. */
export const situacaoItem = esquemaPatrimonio.enum('situacao', ['EM_USO', 'DISPONIVEL', 'EM_CONSERTO', 'AGUARDANDO_DEVOLUCAO', 'BAIXADO']);
/** Em que estado o item está, separado da situação: um sax pode estar em uso e precisar de conserto. */
export const condicaoItem = esquemaPatrimonio.enum('condicao', ['BOM', 'PRECISA_CONSERTO', 'SEM_CONDICOES']);
export const acaoMovimentacao = esquemaPatrimonio.enum('acao', [
  'PRIMEIRO_RECEBIMENTO',
  'SUBSTITUICAO_TEMP_DEFEITO',
  'SUBSTITUICAO_TEMP_CONSERTO',
  'ENTREGA_CONSERTO',
  'RETORNO_CONSERTO',
  'SUBSTITUICAO_PERMANENTE',
  'DEVOLUCAO_PERMANENTE',
]);

export const itens = esquemaPatrimonio.table(
  'itens',
  {
    id: serial('id').primaryKey(),
    /** Etiqueta física: letra da categoria + número (I0014, E032, P001). Nunca muda nem é reaproveitado. */
    codigo: text('codigo').notNull().unique(),
    categoria: categoriaItem('categoria').notNull(),
    titulo: text('titulo').notNull(),
    marca: text('marca'),
    modelo: text('modelo'),
    /** Referência ou número de série. */
    referencia: text('referencia'),
    situacao: situacaoItem('situacao').notNull().default('DISPONIVEL'),
    situacaoDesde: date('situacao_desde', { mode: 'string' }),
    condicao: condicaoItem('condicao').notNull().default('BOM'),
    condicaoDesde: date('condicao_desde', { mode: 'string' }),
    defeitos: text('defeitos'),
    /** Quem está com o item. Vazio: a própria banda. */
    responsavelId: integer('responsavel_id').references(() => componentes.id, { onDelete: 'set null' }),
    /** Pasta: sigla do naipe (1FLTA, 2CLA…), que pode se repetir, e a estante onde fica. */
    sigla: text('sigla'),
    estanteId: integer('estante_id').references((): AnyPgColumn => itens.id, { onDelete: 'set null' }),
    acessorios: text('acessorios'),
    observacoes: text('observacoes'),
    criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
    atualizadoEm: timestamp('atualizado_em', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('itens_categoria_idx').on(t.categoria), index('itens_responsavel_idx').on(t.responsavelId)],
);

/** Componentes que usam uma pasta (podem ser vários). */
export const pastaComponentes = esquemaPatrimonio.table(
  'pasta_componentes',
  {
    itemId: integer('item_id')
      .notNull()
      .references(() => itens.id, { onDelete: 'cascade' }),
    componenteId: integer('componente_id')
      .notNull()
      .references(() => componentes.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.itemId, t.componenteId] })],
);

export const movimentacoes = esquemaPatrimonio.table(
  'movimentacoes',
  {
    id: serial('id').primaryKey(),
    itemId: integer('item_id')
      .notNull()
      .references(() => itens.id, { onDelete: 'cascade' }),
    acao: acaoMovimentacao('acao').notNull(),
    data: date('data', { mode: 'string' }).notNull(),
    /** Componente que recebe ou entrega. */
    componenteId: integer('componente_id').references(() => componentes.id, { onDelete: 'set null' }),
    /** Quem da coordenação registrou: o usuário logado. O nome fica guardado caso o usuário seja removido. */
    registradoPor: integer('registrado_por').references(() => usuarios.id, { onDelete: 'set null' }),
    registradoNome: text('registrado_nome'),
    observacoes: text('observacoes'),
    criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('movimentacoes_item_idx').on(t.itemId, t.data), index('movimentacoes_data_idx').on(t.data)],
);

export type Categoria = (typeof categoriaItem.enumValues)[number];
export type SituacaoItem = (typeof situacaoItem.enumValues)[number];
export type CondicaoItem = (typeof condicaoItem.enumValues)[number];
export type AcaoMovimentacao = (typeof acaoMovimentacao.enumValues)[number];
