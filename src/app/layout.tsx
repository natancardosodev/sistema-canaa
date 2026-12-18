import type { Metadata, Viewport } from 'next';
import { Inter, Space_Grotesk } from 'next/font/google';
import './globals.css';

const inter = Inter({ variable: '--font-inter', subsets: ['latin'] });
const grotesk = Space_Grotesk({ variable: '--font-grotesk', subsets: ['latin'], weight: ['500', '600', '700'] });

export const metadata: Metadata = {
  title: { default: 'Repertório Canaã', template: '%s · Repertório Canaã' },
  description: 'Registro das músicas tocadas pela banda nos cultos.',
};

export const viewport: Viewport = { themeColor: '#141a33' };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${grotesk.variable} antialiased`}>
      <body className="min-h-dvh font-sans">{children}</body>
    </html>
  );
}
