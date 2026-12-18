export const NAV = [
  { href: '/gestao-musicas', label: 'Gestão de músicas', curto: 'Músicas', icon: 'music' },
  { href: '/cadastro-apresentacoes', label: 'Cadastro de apresentações', curto: 'Cadastro', icon: 'calendar' },
  { href: '/relatorio-geral', label: 'Relatório geral', curto: 'Relatório', icon: 'chart' },
] as const;

export function iniciais(nome: string | null, email: string) {
  const base = (nome || email.split('@')[0]).replace(/[^\p{L}\s]/gu, ' ').trim();
  const partes = base.split(/\s+/).filter(Boolean);
  return ((partes[0]?.[0] ?? '') + (partes.length > 1 ? partes[partes.length - 1][0] : partes[0]?.[1] ?? '')).toUpperCase() || '?';
}
