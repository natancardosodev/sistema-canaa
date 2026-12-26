'use client';

import * as Sentry from '@sentry/nextjs';
import { useEffect } from 'react';

// Último recurso quando até o layout falha: registra o erro na Sentry e oferece recarregar.
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="pt-BR">
      <body style={{ fontFamily: 'system-ui, sans-serif', padding: '3rem 1.5rem', textAlign: 'center' }}>
        <h1 style={{ fontSize: '1.25rem' }}>Algo deu errado</h1>
        <p>O erro foi registrado. Recarregue a página para tentar de novo.</p>
        <button type="button" onClick={() => location.reload()} style={{ marginTop: '1rem', padding: '0.5rem 1rem' }}>
          Recarregar
        </button>
      </body>
    </html>
  );
}
