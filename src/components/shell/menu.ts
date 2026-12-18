import 'server-only';
import { papelNo, podeAcessar, type Usuario } from '@/core/auth';
import { MODULOS, type IconeId, type Rota } from '@/modulos';

export type ItemModulo = {
  id: string;
  nome: string;
  icone: IconeId;
  emBreve: boolean;
  rotas: { href: string; rotulo: string; curto: string; icone: IconeId }[];
};

export type DadosMenu = {
  modulos: ItemModulo[];
  /** Pode abrir Usuários e acessos. */
  gestor: boolean;
  usuario: { nome: string | null; email: string; foto: string | null; papel: string } | null;
};

function rotuloPapel(u: Usuario) {
  if (u.adminGeral) return 'Admin geral';
  const meus = MODULOS.filter((m) => papelNo(u, m.id));
  if (meus.length === 1) return `${meus[0].nome} · ${papelNo(u, meus[0].id) === 'ADMIN' ? 'Admin' : 'Membro'}`;
  return `${meus.length} funcionalidades`;
}

/** O que cada pessoa vê no menu: funcionalidades liberadas (todas as rotas) e as páginas públicas das outras. */
export function montarMenu(u: Usuario | null): DadosMenu {
  const modulos: ItemModulo[] = [];
  for (const m of MODULOS) {
    const rotas = m.rotas as readonly Rota[];
    const liberado = u ? podeAcessar(u, m.id) : false;
    const visiveis = liberado ? rotas : rotas.filter((r) => r.publica);
    const emBreve = 'emBreve' in m && m.emBreve === true;
    if (emBreve ? !u : !visiveis.length) continue;
    modulos.push({
      id: m.id,
      nome: m.nome,
      icone: m.icone,
      emBreve,
      rotas: visiveis.map(({ href, rotulo, curto, icone }) => ({ href, rotulo, curto, icone })),
    });
  }
  return {
    modulos,
    gestor: !!u && MODULOS.some((m) => papelNo(u, m.id) === 'ADMIN'),
    usuario: u ? { nome: u.nome, email: u.email, foto: u.foto, papel: rotuloPapel(u) } : null,
  };
}
