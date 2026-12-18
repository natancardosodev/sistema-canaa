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

/** Papel efetivo da pessoa numa funcionalidade (admin geral é admin em todas). */
export function papelNo(u: Usuario, modulo: ModuloId): Papel | null {
  if (u.adminGeral) return 'ADMIN';
  return u.acessos[modulo] ?? null;
}

export function podeAcessar(u: Usuario, modulo: ModuloId) {
  return papelNo(u, modulo) !== null;
}

/** Funcionalidades cujos usuários a pessoa pode gerenciar. */
export function modulosGerenciaveis(u: Usuario): ModuloId[] {
  return IDS_MODULOS.filter((m) => papelNo(u, m) === 'ADMIN');
}

export async function exigirUsuario(): Promise<Usuario> {
  const u = await getUsuario();
  if (!u) redirect('/login');
  return u;
}

/** Exige acesso à funcionalidade; sem acesso, volta para o Início. */
export async function exigirModulo(modulo: ModuloId, papel?: Papel): Promise<Usuario> {
  const u = await exigirUsuario();
  const p = papelNo(u, modulo);
  if (!p || (papel === 'ADMIN' && p !== 'ADMIN')) redirect('/?sem-acesso=' + modulo);
  return u;
}

/** Exige poder gerenciar usuários de ao menos uma funcionalidade. */
export async function exigirGestor(): Promise<Usuario & { gerencia: ModuloId[] }> {
  const u = await exigirUsuario();
  const gerencia = modulosGerenciaveis(u);
  if (!gerencia.length) redirect('/');
  return { ...u, gerencia };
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
