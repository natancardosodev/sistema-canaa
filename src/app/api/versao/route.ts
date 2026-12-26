import { atual } from '@/gerado/versao-atual.json';

/** Versão publicada agora. As páginas abertas comparam com a delas para avisar que há versão nova. */
export function GET() {
  return Response.json({ versao: atual });
}
