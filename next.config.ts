import type { NextConfig } from 'next';
import { withSentryConfig } from '@sentry/nextjs/config';

const isDev = process.env.NODE_ENV === 'development';

// CSP sem nonce: o Partial Prerendering (cacheComponents) não é compatível com nonces,
// então scripts inline do Next precisam de 'unsafe-inline'. As demais diretivas bloqueiam
// carregamento de terceiros, iframes, <object>, troca de <base> e envio de formulários para fora.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.googleusercontent.com https://i.ytimg.com",
  "font-src 'self'",
  "connect-src 'self'",
  // blob: é o worker que a gravação de sessão da Sentry usa para compactar os dados.
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ['upgrade-insecure-requests']),
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  async redirects() {
    // Endereços antigos (antes de o Repertório virar uma funcionalidade do Sistema Canaã).
    return ['gestao-musicas', 'cadastro-apresentacoes', 'relatorio-geral'].map((r) => ({
      source: `/${r}/:path*`,
      destination: `/repertorio/${r}/:path*`,
      permanent: true,
    }));
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      { source: '/api/:path*', headers: [{ key: 'Cache-Control', value: 'no-store' }] },
      // O service worker precisa ser conferido a cada visita para as atualizações chegarem.
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' }] },
    ];
  },
};

export default withSentryConfig(nextConfig, {
  org: 'nc-projects',
  project: 'sistema-canaa',
  // Envia os source maps no build (erros legíveis em produção) quando SENTRY_AUTH_TOKEN existe.
  authToken: process.env.SENTRY_AUTH_TOKEN,
  widenClientFileUpload: true,
  silent: !process.env.CI,
});
