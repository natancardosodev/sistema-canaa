import * as Sentry from '@sentry/nextjs';

// Monitoramento de erros no navegador (Sentry). Sem o DSN, nada é enviado.
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.NODE_ENV,
  // Os eventos passam pelo próprio servidor (/monitoring): a CSP só permite conexões com 'self'
  // e bloqueadores de anúncio não os descartam.
  tunnel: true,
  // Todos os rastros em desenvolvimento, 10% em produção.
  tracesSampleRate: process.env.NODE_ENV === 'development' ? 1.0 : 0.1,
  integrations: [
    // A gravação da sessão esconde todo texto, campo e imagem (padrão da Sentry): há dados
    // pessoais dos componentes nas telas.
    Sentry.replayIntegration({ maskAllText: true, maskAllInputs: true, blockAllMedia: true }),
  ],
  replaysSessionSampleRate: 0,
  replaysOnErrorSampleRate: 1.0,
  // Os formulários têm dados pessoais dos componentes: não envia corpos de requisição,
  // cookies nem dados de quem está usando.
  dataCollection: { userInfo: false, cookies: false, httpBodies: [] },
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
