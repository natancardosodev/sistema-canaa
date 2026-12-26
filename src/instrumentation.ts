import * as Sentry from '@sentry/nextjs';

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    await import('./sentry.server.config');
  }
}

// Erros de Server Components, ações, rotas e do proxy.
export const onRequestError = Sentry.captureRequestError;
