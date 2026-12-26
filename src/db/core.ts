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

export const acaoAuditoria = core.enum('acao_auditoria', ['CRIOU', 'EDITOU', 'EXCLUIU']);

/**
 * Log de auditoria: quem fez o quê e quando. Guarda nome e e-mail do momento, para o registro continuar
 * legível mesmo se o usuário for removido depois.
 */
export const auditoria = core.table(
  'auditoria',
  {
    id: serial('id').primaryKey(),
    quando: timestamp('quando', { withTimezone: true }).notNull().defaultNow(),
    usuarioId: integer('usuario_id').references(() => usuarios.id, { onDelete: 'set null' }),
    usuarioNome: text('usuario_nome'),
    usuarioEmail: text('usuario_email').notNull(),
    /** Funcionalidade (id em src/modulos) ou "admin". */
    modulo: text('modulo').notNull(),
    acao: acaoAuditoria('acao').notNull(),
    /** O que foi mexido, em palavras: Música, Culto, Componente, Chamada, Acesso… */
    entidade: text('entidade').notNull(),
    registroId: text('registro_id'),
    descricao: text('descricao').notNull(),
    /** Onde ver o registro, quando ele ainda existe. */
    link: text('link'),
  },
  (t) => [index('auditoria_quando_idx').on(t.quando), index('auditoria_modulo_idx').on(t.modulo), index('auditoria_usuario_idx').on(t.usuarioId)],
);
