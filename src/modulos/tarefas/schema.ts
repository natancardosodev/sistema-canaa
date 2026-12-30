import { boolean, doublePrecision, index, integer, pgSchema, serial, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { usuarios } from '@/db/core';
import { componentes } from '@/modulos/componentes/schema';

/** Tarefas: quadros kanban da Secretaria, dos Arquivistas e dos Maestros. Cada quadro tem acesso próprio. */
export const esquemaTarefas = pgSchema('tarefas');

export const quadroTarefas = esquemaTarefas.enum('quadro', ['SECRETARIA', 'ARQUIVISTAS', 'MAESTROS']);
export const colunaTarefas = esquemaTarefas.enum('coluna', ['A_FAZER', 'FAZENDO', 'ANALISE', 'CONCLUIDO']);
export const prioridadeTarefas = esquemaTarefas.enum('prioridade', ['BAIXA', 'MEDIA', 'ALTA']);
export const tipoAtualizacao = esquemaTarefas.enum('tipo_atualizacao', ['MENSAGEM', 'EVENTO']);

export const cards = esquemaTarefas.table(
  'cards',
  {
    id: serial('id').primaryKey(),
    quadro: quadroTarefas('quadro').notNull(),
    coluna: colunaTarefas('coluna').notNull().default('A_FAZER'),
    /** Posição dentro da coluna (menor em cima). Fracionária, para encaixar um card entre dois sem renumerar. */
    ordem: doublePrecision('ordem').notNull().default(0),
    titulo: text('titulo').notNull(),
    descricao: text('descricao'),
    prioridade: prioridadeTarefas('prioridade').notNull().default('MEDIA'),
    criadoPor: integer('criado_por').references(() => usuarios.id, { onDelete: 'set null' }),
    criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
    atualizadoEm: timestamp('atualizado_em', { withTimezone: true }).notNull().defaultNow(),
    /** Quando entrou em Concluído (a coluna mostra só os últimos 30 dias). */
    concluidoEm: timestamp('concluido_em', { withTimezone: true }),
    /** Última atualização escrita por alguém (para "Paradas"); começa na criação. */
    ultimaMensagemEm: timestamp('ultima_mensagem_em', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('cards_quadro_coluna_idx').on(t.quadro, t.coluna, t.ordem)],
);

/** Responsável: um usuário do sistema ou um componente da banda (exatamente um dos dois). */
export const responsaveis = esquemaTarefas.table(
  'responsaveis',
  {
    id: serial('id').primaryKey(),
    cardId: integer('card_id').notNull().references(() => cards.id, { onDelete: 'cascade' }),
    usuarioId: integer('usuario_id').references(() => usuarios.id, { onDelete: 'cascade' }),
    componenteId: integer('componente_id').references(() => componentes.id, { onDelete: 'cascade' }),
  },
  (t) => [
    uniqueIndex('resp_usuario_uq').on(t.cardId, t.usuarioId).where(sql`${t.usuarioId} is not null`),
    uniqueIndex('resp_componente_uq').on(t.cardId, t.componenteId).where(sql`${t.componenteId} is not null`),
    index('resp_usuario_idx').on(t.usuarioId),
  ],
);

export const checklist = esquemaTarefas.table(
  'checklist',
  {
    id: serial('id').primaryKey(),
    cardId: integer('card_id').notNull().references(() => cards.id, { onDelete: 'cascade' }),
    texto: text('texto').notNull(),
    feito: boolean('feito').notNull().default(false),
    ordem: integer('ordem').notNull().default(0),
  },
  (t) => [index('checklist_card_idx').on(t.cardId)],
);

/** Atualizações do card: o que as pessoas escrevem (MENSAGEM) e as mudanças registradas sozinhas (EVENTO). */
export const atualizacoes = esquemaTarefas.table(
  'atualizacoes',
  {
    id: serial('id').primaryKey(),
    cardId: integer('card_id').notNull().references(() => cards.id, { onDelete: 'cascade' }),
    tipo: tipoAtualizacao('tipo').notNull().default('MENSAGEM'),
    texto: text('texto').notNull(),
    autorId: integer('autor_id').references(() => usuarios.id, { onDelete: 'set null' }),
    /** Nome no momento em que escreveu (continua aparecendo se o usuário for removido). */
    autorNome: text('autor_nome').notNull(),
    criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
    editadoEm: timestamp('editado_em', { withTimezone: true }),
  },
  (t) => [index('atualizacoes_card_idx').on(t.cardId, t.criadoEm)],
);

export type Quadro = (typeof quadroTarefas.enumValues)[number];
export type Coluna = (typeof colunaTarefas.enumValues)[number];
export type Prioridade = (typeof prioridadeTarefas.enumValues)[number];
