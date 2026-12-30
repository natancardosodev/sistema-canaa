import { boolean, date, index, integer, pgSchema, primaryKey, serial, text, timestamp } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { usuarios } from '@/db/core';

/** Repertório: músicas e o que a banda tocou em cada culto. */
export const repertorio = pgSchema('repertorio');

export const tipoCulto = repertorio.enum('tipo_culto', ['DOMINGO', 'SANTA_CEIA', 'CONGRESSO', 'OUTRO']);

export const musicas = repertorio.table('musicas', {
  id: serial('id').primaryKey(),
  numero: integer('numero').notNull().unique(),
  nome: text('nome').notNull(),
  ativo: boolean('ativo').notNull().default(true),
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
});

export const apresentacoes = repertorio.table(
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

export const apresentacaoMusicas = repertorio.table(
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

/** Músicas da Harpa Cristã que a banda toca, com o arranjo combinado. */
export const estiloHarpa = repertorio.enum('estilo_harpa', ['JOVEM', 'GERAL', 'CRIANCAS', 'OUTRO']);

export const harpa = repertorio.table('harpa', {
  id: serial('id').primaryKey(),
  /** Número do hino na Harpa Cristã. */
  numero: integer('numero').notNull().unique(),
  nome: text('nome').notNull(),
  /** Quantas vezes a banda toca a música. */
  repeticoes: integer('repeticoes'),
  /** Tom, em cifra (ex.: Bb, Fm). */
  tonalidade: text('tonalidade'),
  estilo: estiloHarpa('estilo'),
  estiloOutro: text('estilo_outro'),
  /** Cantores sugeridos, da lista fixa. */
  cantores: text('cantores').array().notNull().default(sql`'{}'::text[]`),
  /** Outros cantores, em texto livre. */
  cantoresOutros: text('cantores_outros'),
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
  atualizadoEm: timestamp('atualizado_em', { withTimezone: true }).notNull().defaultNow(),
});

export type EstiloHarpa = (typeof estiloHarpa.enumValues)[number];
export type TipoCulto = (typeof tipoCulto.enumValues)[number];
