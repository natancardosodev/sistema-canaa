import { boolean, date, integer, pgSchema, primaryKey, serial, text, timestamp } from 'drizzle-orm/pg-core';

/** Componentes: quem faz parte da banda. Frequência, Aniversários e Patrimônio partem daqui. */
export const esquemaComponentes = pgSchema('componentes');

export const situacaoComponente = esquemaComponentes.enum('situacao', ['INTEGRANTE', 'ALUNO', 'MAESTRO', 'AFASTADO']);

export const componentes = esquemaComponentes.table('componentes', {
  id: serial('id').primaryKey(),
  nome: text('nome').notNull(),
  /** Como a pessoa é chamada: aparece na chamada, nos cartazes e nos relatórios. */
  nomeCurto: text('nome_curto'),
  nascimento: date('nascimento', { mode: 'string' }),
  situacao: situacaoComponente('situacao').notNull().default('INTEGRANTE'),
  /** Data de entrada na banda. Com entradaSoAno, só o ano é conhecido (guardado como 1º de janeiro). */
  entrada: date('entrada', { mode: 'string' }),
  entradaSoAno: boolean('entrada_so_ano').notNull().default(false),
  camisa: text('camisa'),
  // Dados pessoais: só editores e admin geral veem.
  telefone1: text('telefone1'),
  telefone2: text('telefone2'),
  email: text('email'),
  cpf: text('cpf'),
  rg: text('rg'),
  endereco: text('endereco'),
  complemento: text('complemento'),
  bairro: text('bairro'),
  responsavelNome: text('responsavel_nome'),
  responsavelTelefone: text('responsavel_telefone'),
  responsavelCpf: text('responsavel_cpf'),
  /** O instrumento principal pertence à igreja. Até o Patrimônio existir, a descrição fica em texto. */
  instrumentoDaIgreja: boolean('instrumento_da_igreja').notNull().default(false),
  instrumentoDescricao: text('instrumento_descricao'),
  observacoes: text('observacoes'),
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
  atualizadoEm: timestamp('atualizado_em', { withTimezone: true }).notNull().defaultNow(),
});

export const componenteInstrumentos = esquemaComponentes.table(
  'componente_instrumentos',
  {
    componenteId: integer('componente_id')
      .notNull()
      .references(() => componentes.id, { onDelete: 'cascade' }),
    instrumento: text('instrumento').notNull(),
    principal: boolean('principal').notNull().default(false),
    /** Quando começou a tocar este instrumento na banda. */
    desde: date('desde', { mode: 'string' }),
  },
  (t) => [primaryKey({ columns: [t.componenteId, t.instrumento] })],
);

export type SituacaoComponente = (typeof situacaoComponente.enumValues)[number];
