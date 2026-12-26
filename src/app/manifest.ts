import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Sistema Canaã',
    short_name: 'Canaã',
    description: 'Repertório, componentes e mais da Banda Canaã (ADCR Sede).',
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    lang: 'pt-BR',
    background_color: '#f2f4f1',
    theme_color: '#2b3a9f',
    icons: [
      { src: '/icone-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icone-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Registrar culto', url: '/repertorio/cadastro-apresentacoes' },
      { name: 'Componentes', url: '/componentes/cadastro' },
    ],
  };
}
