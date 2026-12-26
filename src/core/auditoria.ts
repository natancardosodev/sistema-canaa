import 'server-only';
import { auditoria, db } from '@/db';
import type { Usuario } from '@/core/auth';

type Tx = Pick<typeof db, 'insert'>;

export type Evento = {
  modulo: string;
  acao: 'CRIOU' | 'EDITOU' | 'EXCLUIU';
  entidade: string;
  registroId?: string | number | null;
  descricao: string;
  link?: string | null;
};

/** Grava no log de auditoria. Dentro de uma transação, passe `tx` para o log só valer se a gravação valer. */
export async function auditar(u: Usuario, e: Evento, tx: Tx = db) {
  await tx.insert(auditoria).values({
    usuarioId: u.id,
    usuarioNome: u.nome,
    usuarioEmail: u.email,
    modulo: e.modulo,
    acao: e.acao,
    entidade: e.entidade,
    registroId: e.registroId == null ? null : String(e.registroId),
    descricao: e.descricao.slice(0, 500),
    link: e.link ?? null,
  });
}
