import {
  boolean,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const tipoCulto = pgEnum('tipo_culto', ['DOMINGO', 'SANTA_CEIA', 'CONGRESSO', 'OUTRO']);
export const papel = pgEnum('papel', ['ADMIN', 'MEMBRO']);

export const usuarios = pgTable('usuarios', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  nome: text('nome'),
  foto: text('foto'),
  papel: papel('papel').notNull().default('MEMBRO'),
  ultimoAcesso: timestamp('ultimo_acesso', { withTimezone: true }),
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
});

export const musicas = pgTable('musicas', {
  id: serial('id').primaryKey(),
  numero: integer('numero').notNull().unique(),
  nome: text('nome').notNull(),
  ativo: boolean('ativo').notNull().default(true),
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
});

export const apresentacoes = pgTable(
  'apresentacoes',
  {
    id: serial('id').primaryKey(),
    data: date('data', { mode: 'string' }).notNull(),
    tipoCulto: tipoCulto('tipo_culto').notNull(),
    tipoCultoOutro: text('tipo_culto_outro'),
    linkLive: text('link_live'),
    observacoes: text('observacoes'),
    criadoPor: integer('criado_por').references(() => usuarios.id, { onDelete: 'set null' }),
    criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
    atualizadoEm: timestamp('atualizado_em', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('apresentacoes_data_idx').on(t.data)],
);

export const apresentacaoMusicas = pgTable(
  'apresentacao_musicas',
  {
    apresentacaoId: integer('apresentacao_id')
      .notNull()
      .references(() => apresentacoes.id, { onDelete: 'cascade' }),
    musicaId: integer('musica_id')
      .notNull()
      .references(() => musicas.id, { onDelete: 'restrict' }),
    ordem: integer('ordem').notNull(),
  },
  (t) => [primaryKey({ columns: [t.apresentacaoId, t.musicaId] }), index('am_musica_idx').on(t.musicaId)],
);

export type TipoCulto = (typeof tipoCulto.enumValues)[number];
export type Papel = (typeof papel.enumValues)[number];
