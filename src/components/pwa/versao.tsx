'use client';

import { useSyncExternalStore } from 'react';
import { atual } from '@/gerado/versao-atual.json';

/** Versão que este navegador está rodando (a do build que gerou a página). */
export const VERSAO_ATUAL = atual;

const CHAVE = 'canaa-versao-vista';
const EVENTO = 'canaa-versao-vista';

function assinar(aviso: () => void) {
  window.addEventListener(EVENTO, aviso);
  window.addEventListener('storage', aviso);
  return () => {
    window.removeEventListener(EVENTO, aviso);
    window.removeEventListener('storage', aviso);
  };
}

/** Há versão nova que a pessoa ainda não abriu em Atualizações? */
export function useTemNovidade() {
  return useSyncExternalStore(assinar, () => localStorage.getItem(CHAVE) !== VERSAO_ATUAL, () => false);
}

export function marcarVersaoVista() {
  if (localStorage.getItem(CHAVE) === VERSAO_ATUAL) return;
  localStorage.setItem(CHAVE, VERSAO_ATUAL);
  window.dispatchEvent(new Event(EVENTO));
}

/** Apaga o que o navegador guardou do sistema (caches e service worker) e recarrega do servidor. */
export async function limparCacheEAtualizar() {
  try {
    if ('caches' in window) await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
    if ('serviceWorker' in navigator) await Promise.all((await navigator.serviceWorker.getRegistrations()).map((r) => r.unregister()));
    sessionStorage.setItem('canaa-atualizado', '1');
  } finally {
    // Sem o service worker, a recarga vem direto do servidor; o BotaoInstalar registra de novo.
    window.location.reload();
  }
}

/** Selo "Nova" ao lado do link de Atualizações. */
export function SeloNovidade({ ponto = false }: { ponto?: boolean }) {
  const nova = useTemNovidade();
  if (!nova) return null;
  return ponto ? (
    <span aria-label="Há atualizações novas" className="absolute top-2 right-[calc(50%-18px)] size-2.5 rounded-full bg-gold ring-2 ring-surface" />
  ) : (
    <span className="ml-auto rounded-full bg-gold px-2 py-0.5 text-xs font-semibold text-white">Nova</span>
  );
}
