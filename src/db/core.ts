import { boolean, index, integer, pgSchema, primaryKey, serial, text, timestamp } from 'drizzle-orm/pg-core';

/** Núcleo do sistema: quem pode entrar e o que cada pessoa acessa. */
export const core = pgSchema('core');

/** Nível numa funcionalidade. Editor vê, adiciona e edita; Leitor só vê, sem dados pessoais. Excluir é do admin geral. */
export const papel = core.enum('papel', ['EDITOR', 'LEITOR']);

export const usuarios = core.table('usuarios', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  nome: text('nome'),
  foto: text('foto'),
  /** Admin geral: pode tudo em todas as funcionalidades, inclusive excluir e gerenciar acessos. */
  adminGeral: boolean('admin_geral').notNull().default(false),
  ultimoAcesso: timestamp('ultimo_acesso', { withTimezone: true }),
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
});

/** Acesso de um usuário a uma funcionalidade (id do módulo em src/modulos). */
export const acessos = core.table(
  'acessos',
  {
    usuarioId: integer('usuario_id')
      .notNull()
      .references(() => usuarios.id, { onDelete: 'cascade' }),
    modulo: text('modulo').notNull(),
    papel: papel('papel').notNull().default('LEITOR'),
    criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.usuarioId, t.modulo] }), index('acessos_modulo_idx').on(t.modulo)],
);

export type Papel = (typeof papel.enumValues)[number];
