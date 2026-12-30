/** Página para onde voltar depois do login: só caminhos deste site (nada de //outro-site ou /\outro-site). */
export function voltaSegura(v: unknown): string | null {
  if (typeof v !== 'string' || !v.startsWith('/') || v.startsWith('//') || v.startsWith('/\\')) return null;
  if (v.startsWith('/api/') || v.startsWith('/login')) return null;
  return v;
}
