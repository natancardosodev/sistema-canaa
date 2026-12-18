import 'server-only';
import { headers } from 'next/headers';

// Limite de tentativas em memória (o app roda em uma única instância no Render).
// Janela deslizante simples por chave (IP + ação).
const baldes = new Map<string, number[]>();

export async function ipDoCliente() {
  const h = await headers();
  return h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || 'desconhecido';
}

export async function dentroDoLimite(acao: string, max: number, janelaMs: number) {
  const chave = `${acao}:${await ipDoCliente()}`;
  const agora = Date.now();
  const lista = (baldes.get(chave) ?? []).filter((t) => agora - t < janelaMs);
  if (lista.length >= max) {
    baldes.set(chave, lista);
    return false;
  }
  lista.push(agora);
  baldes.set(chave, lista);
  if (baldes.size > 10_000) {
    for (const [k, v] of baldes) if (!v.some((t) => agora - t < janelaMs)) baldes.delete(k);
  }
  return true;
}

export const muitasTentativas = () =>
  new Response('Muitas tentativas. Aguarde alguns minutos e tente de novo.', {
    status: 429,
    headers: { 'Retry-After': '300', 'Content-Type': 'text/plain; charset=utf-8' },
  });
