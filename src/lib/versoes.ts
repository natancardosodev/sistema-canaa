import 'server-only';
import dados from '@/gerado/versoes.json';

/** Uma versão do sistema = um commit (gerado por scripts/gerar-versoes.mjs). */
export type Versao = { versao: string; hash: string; data: string; titulo: string; itens: string[] };

export const VERSOES: Versao[] = dados.versoes;
