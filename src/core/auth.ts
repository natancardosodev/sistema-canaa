import 'server-only';
import { eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { acessos, db, usuarios, type Papel } from '@/db';
import { IDS_MODULOS, type ModuloId } from '@/modulos';
import { getSession } from './session';

export type Acessos = Partial<Record<ModuloId, Papel>>;

export type Usuario = {
  id: number;
  email: string;
  nome: string | null;
  foto: string | null;
  adminGeral: boolean;
  acessos: Acessos;
};

/** Usuário logado, ou null. Confere no banco a cada pedido: acesso removido deixa de valer na hora. */
export const getUsuario = cache(async (): Promise<Usuario | null> => {
  const { userId } = await getSession();
  if (!userId) return null;
  const linhas = await db
    .select({
      id: usuarios.id,
      email: usuarios.email,
      nome: usuarios.nome,
      foto: usuarios.foto,
      adminGeral: usuarios.adminGeral,
      modulo: acessos.modulo,
      papel: acessos.papel,
    })
    .from(usuarios)
    .leftJoin(acessos, eq(acessos.usuarioId, usuarios.id))
    .where(eq(usuarios.id, userId));
  if (!linhas.length) return null;
  const { id, email, nome, foto, adminGeral } = linhas[0];
  const mapa: Acessos = {};
  for (const l of linhas) {
    if (l.modulo && l.papel && (IDS_MODULOS as string[]).includes(l.modulo)) mapa[l.modulo as ModuloId] = l.papel;
  }
  return { id, email, nome, foto, adminGeral, acessos: mapa };
});

/** Nível efetivo numa funcionalidade: ADMIN para o admin geral, EDITOR, LEITOR ou null (sem acesso). */
export type Nivel = 'ADMIN' | Papel;
const PESO: Record<Nivel, number> = { LEITOR: 1, EDITOR: 2, ADMIN: 3 };

export function papelNo(u: Usuario, modulo: ModuloId): Nivel | null {
  if (u.adminGeral) return 'ADMIN';
  return u.acessos[modulo] ?? null;
}

/** Tem ao menos o nível pedido na funcionalidade. */
export function temNivel(u: Usuario | null, modulo: ModuloId, minimo: Nivel = 'LEITOR') {
  const n = u ? papelNo(u, modulo) : null;
  return !!n && PESO[n] >= PESO[minimo];
}

export function podeAcessar(u: Usuario, modulo: ModuloId) {
  return papelNo(u, modulo) !== null;
}

/** Ver, adicionar e editar (inclusive dados pessoais): editor ou admin geral. */
export const podeEditar = (u: Usuario | null, modulo: ModuloId) => temNivel(u, modulo, 'EDITOR');
/** Excluir: só o admin geral. */
export const podeExcluir = (u: Usuario | null) => !!u?.adminGeral;

export const ROTULO_NIVEL: Record<Nivel, string> = { ADMIN: 'Admin geral', EDITOR: 'Editor', LEITOR: 'Leitor' };

export async function exigirUsuario(): Promise<Usuario> {
  const u = await getUsuario();
  if (!u) redirect('/login');
  return u;
}

/** Exige o nível na funcionalidade (por padrão, só ter acesso). Sem ele, volta para o Início. */
export async function exigirModulo(modulo: ModuloId, minimo: Nivel = 'LEITOR'): Promise<Usuario> {
  const u = await exigirUsuario();
  if (!temNivel(u, modulo, minimo)) redirect('/?sem-acesso=' + modulo);
  return u;
}

/** Exige ser admin geral: único que gerencia acessos. */
export async function exigirAdminGeral(): Promise<Usuario> {
  const u = await exigirUsuario();
  if (!u.adminGeral) redirect('/');
  return u;
}

/** Registra o login de um e-mail cadastrado. Retorna null quando o e-mail não está cadastrado. */
export async function entrarComEmail(email: string, nome?: string | null, foto?: string | null) {
  const [u] = await db
    .update(usuarios)
    .set({ nome: nome ?? undefined, foto: foto ?? undefined, ultimoAcesso: new Date() })
    .where(eq(usuarios.email, email.trim().toLowerCase()))
    .returning({ id: usuarios.id });
  if (!u) return null;
  const session = await getSession();
  session.userId = u.id;
  await session.save();
  return u;
}
