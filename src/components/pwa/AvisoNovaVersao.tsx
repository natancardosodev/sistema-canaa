'use client';

import { useEffect, useState } from 'react';
import { IconRefresh } from '@/components/icons';
import { VERSAO_ATUAL, limparCacheEAtualizar } from './versao';

const QUINZE_MIN = 15 * 60 * 1000;

/** Com o sistema aberto (ou instalado), confere se saiu versão nova e oferece atualizar. */
export function AvisoNovaVersao() {
  const [nova, setNova] = useState<string | null>(null);
  const [fechado, setFechado] = useState(false);

  useEffect(() => {
    let ultima = 0;
    async function conferir() {
      if (document.visibilityState !== 'visible' || Date.now() - ultima < 60_000) return;
      ultima = Date.now();
      try {
        const r = await fetch('/api/versao', { cache: 'no-store' });
        if (!r.ok) return;
        const { versao } = (await r.json()) as { versao: string };
        if (versao && versao !== VERSAO_ATUAL) setNova(versao);
      } catch {
        // Sem conexão: tenta na próxima.
      }
    }
    conferir();
    const t = setInterval(conferir, QUINZE_MIN);
    document.addEventListener('visibilitychange', conferir);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', conferir);
    };
  }, []);

  if (!nova || fechado) return null;
  return (
    <div role="status" className="fixed inset-x-3 top-3 z-50 flex items-center gap-3 rounded-xl border border-line bg-surface p-3 pl-4 shadow-pop lg:inset-x-auto lg:right-6 lg:w-[400px]">
      <div className="min-w-0 flex-1 text-[15px] leading-snug">
        <strong className="font-semibold">Versão {nova} disponível.</strong> <span className="text-muted">Atualize para ver as novidades.</span>
      </div>
      <button type="button" onClick={() => limparCacheEAtualizar()} className="btn-primary inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap">
        <IconRefresh size={16} />Atualizar
      </button>
      <button type="button" onClick={() => setFechado(true)} aria-label="Depois" className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-subtle">
        ✕
      </button>
    </div>
  );
}
