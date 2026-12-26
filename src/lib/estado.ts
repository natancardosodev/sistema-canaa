export type Estado = { ok?: boolean; erro?: string; erros?: Record<string, string>; msg?: string; versao?: number; /** Data (AAAA-MM-DD) do que acabou de ser salvo. */ data?: string };
export const ESTADO_INICIAL: Estado = {};
