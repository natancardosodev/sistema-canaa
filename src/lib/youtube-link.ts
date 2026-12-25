/** Hosts aceitos para o link da live: youtube.com e subdomínios, e youtu.be. */
export function ehLinkYoutube(texto: string) {
  const t = texto.trim();
  if (!t) return false;
  try {
    const u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    const h = u.hostname.toLowerCase();
    return h === 'youtu.be' || h === 'youtube.com' || h.endsWith('.youtube.com');
  } catch {
    return false;
  }
}

/** Garante https:// no link salvo. */
export function normalizarLink(texto: string) {
  const t = texto.trim();
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
}
