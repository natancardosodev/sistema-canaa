'use client';

import { useEffect, useState } from 'react';
import { IconRefresh } from '@/components/icons';
import { limparCacheEAtualizar, marcarVersaoVista } from '@/components/pwa/versao';

/** Botão de limpar cache e atualizar; ao abrir a tela, marca a versão como vista. */
export function AcoesAtualizacao() {
  const [limpando, setLimpando] = useState(false);
  const [acabouDeAtualizar, setAcabouDeAtualizar] = useState(false);

  useEffect(() => {
    marcarVersaoVista();
    // Avisa uma vez, depois da recarga feita pelo botão.
    if (sessionStorage.getItem('canaa-atualizado') === '1') {
      sessionStorage.removeItem('canaa-atualizado');
      // eslint-disable-next-line react-hooks/set-state-in-effect -- o aviso depende do sessionStorage, que só existe no navegador
      setAcabouDeAtualizar(true);
    }
  }, []);

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={limpando}
        onClick={() => {
          setLimpando(true);
          limparCacheEAtualizar();
        }}
        className="btn-primary inline-flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-70"
      >
        <IconRefresh size={18} className={limpando ? 'animate-spin motion-reduce:animate-none' : ''} />
        {limpando ? 'Atualizando...' : 'Limpar cache e atualizar'}
      </button>
      {acabouDeAtualizar && (
        <p role="status" className="text-sm font-medium text-ok">✓ Cache limpo. O sistema foi recarregado do servidor.</p>
      )}
    </div>
  );
}
