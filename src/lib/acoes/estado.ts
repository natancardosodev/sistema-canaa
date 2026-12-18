export type Estado = { ok?: boolean; erro?: string; erros?: Record<string, string>; msg?: string; versao?: number };
export const ESTADO_INICIAL: Estado = {};
