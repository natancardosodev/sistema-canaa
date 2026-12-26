// Gera o favicon e os ícones do app (PWA e iPhone) a partir de public/logotipo-canaa.jpg.
// Uso: node scripts/gerar-icones.mjs   (rode de novo se o logotipo mudar)
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';

const ORIGEM = 'public/logotipo-canaa.jpg';
const logo = (n) => sharp(ORIGEM).resize(n, n, { kernel: 'lanczos3' }).png({ compressionLevel: 9 });

// Ícones comuns: o próprio logotipo.
await logo(192).toFile('public/icone-192.png');
await logo(512).toFile('public/icone-512.png');
// O iPhone arredonda os cantos sozinho: vai quadrado.
await logo(180).toFile('src/app/apple-icon.png');

// Maskable: o Android recorta o ícone (círculo, gota…). O desenho branco é refeito menor, sobre o mesmo
// degradê do fundo, para caber na área segura sem ser cortado.
const N = 512;
const ESCALA = 0.8;
const { data, info } = await sharp(ORIGEM).resize(Math.round(N * ESCALA)).raw().toBuffer({ resolveWithObject: true });
// Fundo vermelho tem verde perto de 0 e o desenho é quase branco: o canal verde serve de máscara.
const branco = Buffer.alloc(info.width * info.height * 4);
for (let i = 0; i < info.width * info.height; i++) {
  branco.set([255, 255, 255, data[i * 3 + 1]], i * 4);
}
const fundo = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${N}" height="${N}"><defs><linearGradient id="g" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#b00000"/><stop offset="1" stop-color="#600000"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`,
);
const desloc = Math.round((N - info.width) / 2);
await sharp(fundo)
  .composite([{ input: branco, raw: { width: info.width, height: info.height, channels: 4 }, left: desloc, top: desloc }])
  .png({ compressionLevel: 9 })
  .toFile('public/icone-maskable.png');

// favicon.ico com 16, 32 e 48 px (entradas PNG dentro do .ico).
const tamanhos = [16, 32, 48];
// O .ico precisa de PNG com transparência (RGBA), mesmo sem partes transparentes.
const pngs = await Promise.all(tamanhos.map((n) => sharp(ORIGEM).resize(n, n, { kernel: 'lanczos3' }).ensureAlpha().png().toBuffer()));
const cab = Buffer.alloc(6 + 16 * pngs.length);
cab.writeUInt16LE(0, 0);
cab.writeUInt16LE(1, 2);
cab.writeUInt16LE(pngs.length, 4);
let pos = cab.length;
pngs.forEach((p, i) => {
  const o = 6 + 16 * i;
  cab.writeUInt8(tamanhos[i], o);
  cab.writeUInt8(tamanhos[i], o + 1);
  cab.writeUInt16LE(1, o + 4);
  cab.writeUInt16LE(32, o + 6);
  cab.writeUInt32LE(p.length, o + 8);
  cab.writeUInt32LE(pos, o + 12);
  pos += p.length;
});
writeFileSync('src/app/favicon.ico', Buffer.concat([cab, ...pngs]));
console.log('✓ Ícones gerados');
