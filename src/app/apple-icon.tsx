import { iconeApp } from '@/lib/icone-app';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

// O iPhone arredonda os cantos sozinho: o ícone vai quadrado.
export default function AppleIcon() {
  return iconeApp(180, { cantos: false });
}
