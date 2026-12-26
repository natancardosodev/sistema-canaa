import { index, integer, pgSchema, primaryKey, serial, text, timestamp, date, unique } from 'drizzle-orm/pg-core';
import { usuarios } from '@/db/core';
import { componentes } from '@/modulos/componentes/schema';

/** Frequência: encontros (ensaio, culto ou evento) e a chamada de cada um. */
export const esquemaFrequencia = pgSchema('frequencia');

export const tipoEncontro = esquemaFrequencia.enum('tipo_encontro', ['ENSAIO', 'CULTO', 'EVENTO']);
export const situacaoPresenca = esquemaFrequencia.enum('situacao_presenca', ['PRESENTE', 'FALTOU', 'JUSTIFICOU']);

export const encontros = esquemaFrequencia.table(
  'encontros',
  {
    id: serial('id').primaryKey(),
    data: date('data', { mode: 'string' }).notNull(),
    tipo: tipoEncontro('tipo').notNull(),
    descricao: text('descricao'),
    criadoPor: integer('criado_por').references(() => usuarios.id, { onDelete: 'set null' }),
    criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
    atualizadoEm: timestamp('atualizado_em', { withTimezone: true }).notNull().defaultNow(),
  },
  // Um encontro por data e tipo: registrar de novo abre o existente.
  (t) => [unique('encontros_data_tipo_uq').on(t.data, t.tipo), index('encontros_data_idx').on(t.data)],
);

export const presencas = esquemaFrequencia.table(
  'presencas',
  {
    encontroId: integer('encontro_id')
      .notNull()
      .references(() => encontros.id, { onDelete: 'cascade' }),
    componenteId: integer('componente_id')
      .notNull()
      .references(() => componentes.id, { onDelete: 'cascade' }),
    situacao: situacaoPresenca('situacao').notNull(),
    observacao: text('observacao'),
  },
  (t) => [primaryKey({ columns: [t.encontroId, t.componenteId] }), index('presencas_componente_idx').on(t.componenteId)],
);
