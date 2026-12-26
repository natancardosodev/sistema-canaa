'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';

type PromptInstalacao = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };

const CHAVE = 'canaa-instalar-dispensado';
const TRINTA_DIAS = 30 * 24 * 60 * 60 * 1000;

function jaInstalado() {
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}
function dispensadoRecente() {
  const t = Number(localStorage.getItem(CHAVE));
  return !!t && Date.now() - t < TRINTA_DIAS;
}
/** iPhone/iPad no Safari: não há botão de instalar do navegador, só o "Adicionar à Tela de Início". */
function ehIos() {
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
}

const nada = () => () => {};
/** Mostrar a dica do iPhone (decidido só no navegador). */
const useDicaIos = () => useSyncExternalStore(nada, () => ehIos() && !jaInstalado() && !dispensadoRecente(), () => false);

/** Registra o service worker e mostra o botão flutuante "Instalar app" quando dá para instalar. */
export function BotaoInstalar() {
  const [prompt, setPrompt] = useState<PromptInstalacao | null>(null);
  const [fechado, setFechado] = useState(false);
  const [ajudaIos, setAjudaIos] = useState(false);
  const ios = useDicaIos();

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      if (process.env.NODE_ENV === 'production') {
        navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).catch(() => {});
      } else {
        // Em desenvolvimento os arquivos mudam sem trocar de nome: o cache do service worker serviria código velho.
        navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister()));
        caches?.keys().then((ks) => ks.forEach((k) => caches.delete(k)));
      }
    }
    const aoPoder = (e: Event) => {
      e.preventDefault();
      if (!jaInstalado() && !dispensadoRecente()) setPrompt(e as PromptInstalacao);
    };
    const aoInstalar = () => setPrompt(null);
    window.addEventListener('beforeinstallprompt', aoPoder);
    window.addEventListener('appinstalled', aoInstalar);
    return () => {
      window.removeEventListener('beforeinstallprompt', aoPoder);
      window.removeEventListener('appinstalled', aoInstalar);
    };
  }, []);

  if (fechado || (!prompt && !ios)) return null;

  function dispensar() {
    localStorage.setItem(CHAVE, String(Date.now()));
    setFechado(true);
  }
  async function instalar() {
    if (prompt) {
      await prompt.prompt();
      const { outcome } = await prompt.userChoice;
      setPrompt(null);
      if (outcome === 'dismissed') dispensar();
    } else {
      setAjudaIos((v) => !v);
    }
  }

  return (
    <div className="fixed right-4 bottom-[calc(84px+env(safe-area-inset-bottom))] z-40 flex max-w-[calc(100vw-2rem)] flex-col items-end gap-2 lg:right-6 lg:bottom-6">
      {ajudaIos && (
        <div role="dialog" aria-label="Como instalar no iPhone" className="w-72 rounded-xl border border-line bg-surface p-4 text-[15px] shadow-pop">
          <p className="font-semibold">Instalar no iPhone</p>
          <ol className="mt-2 flex list-decimal flex-col gap-1.5 pl-5 text-ink-2">
            <li>
              Toque em <strong>Compartilhar</strong>{' '}
              <svg aria-label="(ícone de quadrado com seta para cima)" className="inline size-4 align-[-2px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3v12M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
              </svg>{' '}
              na barra do Safari.
            </li>
            <li>Escolha <strong>Adicionar à Tela de Início</strong>.</li>
            <li>Toque em <strong>Adicionar</strong>.</li>
          </ol>
        </div>
      )}
      <div className="flex items-center gap-1 rounded-full bg-brand p-1 pl-1 text-white shadow-pop">
        <button type="button" onClick={instalar} aria-expanded={ios ? ajudaIos : undefined} className="flex h-11 cursor-pointer items-center gap-2 rounded-full px-4 text-[15px] font-semibold hover:bg-white/10">
          <svg aria-hidden="true" className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
          </svg>
          Instalar app
        </button>
        <button type="button" onClick={dispensar} aria-label="Agora não" className="flex size-9 cursor-pointer items-center justify-center rounded-full text-white/80 hover:bg-white/10 hover:text-white">
          <svg aria-hidden="true" className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
    </div>
  );
}
