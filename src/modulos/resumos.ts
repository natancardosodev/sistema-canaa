import 'server-only';
import type { ModuloId } from '@/modulos';
import { resumoRepertorio } from './repertorio/resumo';

export type ItemResumo = { valor: string; rotulo: string };

/** Números de cada funcionalidade para o cartão dela no Início. */
export const RESUMOS: Partial<Record<ModuloId, () => Promise<ItemResumo[]>>> = {
  repertorio: resumoRepertorio,
};
