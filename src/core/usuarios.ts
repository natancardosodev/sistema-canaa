import 'server-only';
import { asc, sql } from 'drizzle-orm';
import { acessos, db, usuarios, type Papel } from '@/db';
import { IDS_MODULOS, type ModuloId } from '@/modulos';
import type { Acessos } from './auth';

export type UsuarioLinha = {
  id: number;
  email: string;
  nome: string | null;
  foto: string | null;
  adminGeral: boolean;
  ultimoAcesso: Date | null;
  acessos: Acessos;
};

/** Usuários com os acessos de cada um. Quem não é admin geral vê só quem usa as funcionalidades que gerencia. */
export async function listarUsuarios(gerencia: ModuloId[], adminGeral: boolean): Promise<UsuarioLinha[]> {
  const linhas = await db
    .select({
      id: usuarios.id,
      email: usuarios.email,
      nome: usuarios.nome,
      foto: usuarios.foto,
      adminGeral: usuarios.adminGeral,
      ultimoAcesso: usuarios.ultimoAcesso,
      lista: sql<{ modulo: string; papel: Papel }[]>`coalesce(json_agg(json_build_object('modulo', ${acessos.modulo}, 'papel', ${acessos.papel})) filter (where ${acessos.modulo} is not null), '[]')`,
    })
    .from(usuarios)
    .leftJoin(acessos, sql`${acessos.usuarioId} = ${usuarios.id}`)
    .groupBy(usuarios.id)
    .orderBy(sql`${usuarios.adminGeral} desc`, sql`${usuarios.ultimoAcesso} is null`, asc(usuarios.email));

  const todos = linhas.map(({ lista, ...u }) => {
    const mapa: Acessos = {};
    for (const a of lista) if ((IDS_MODULOS as string[]).includes(a.modulo)) mapa[a.modulo as ModuloId] = a.papel;
    return { ...u, acessos: mapa };
  });
  if (adminGeral) return todos;
  return todos.filter((u) => !u.adminGeral && gerencia.some((m) => u.acessos[m]));
}
