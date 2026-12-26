import type { Metadata, Viewport } from 'next';
import { Source_Sans_3, Source_Serif_4 } from 'next/font/google';
import { SCRIPT_TEMA } from '@/components/tema';
import { BotaoInstalar } from '@/components/pwa/BotaoInstalar';
import { AvisoNovaVersao } from '@/components/pwa/AvisoNovaVersao';
import './globals.css';

const texto = Source_Sans_3({ variable: '--font-texto', subsets: ['latin'] });
const titulo = Source_Serif_4({ variable: '--font-titulo', subsets: ['latin'], weight: ['400', '600', '700'] });

export const metadata: Metadata = {
  title: { default: 'Sistema Canaã', template: '%s · Sistema Canaã' },
  description: 'Sistema da ADCR Sede: repertório, frequência e mais.',
  applicationName: 'Sistema Canaã',
  appleWebApp: { capable: true, title: 'Canaã', statusBarStyle: 'default' },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f4f2f2' },
    { media: '(prefers-color-scheme: dark)', color: '#161213' },
  ],
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    // O script de tema muda data-tema antes da hidratação.
    <html lang="pt-BR" className={`${texto.variable} ${titulo.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body className="min-h-dvh font-sans">
        {children}
        <BotaoInstalar />
        <AvisoNovaVersao />
      </body>
    </html>
  );
}
