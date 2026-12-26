import * as Sentry from '@sentry/nextjs';

// Monitoramento de erros no servidor (Sentry). Sem o DSN, nada é enviado.
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.NODE_ENV,
  // Todos os rastros em desenvolvimento, 10% em produção.
  tracesSampleRate: process.env.NODE_ENV === 'development' ? 1.0 : 0.1,
  // Recebe os eventos do navegador (tunnel: true) e repassa para a Sentry.
  integrations: [Sentry.serveTunnelIntegration()],
  // Os formulários têm dados pessoais dos componentes: não envia corpos de requisição,
  // cookies nem dados de quem está usando.
  dataCollection: { userInfo: false, cookies: false, httpBodies: [] },
});
