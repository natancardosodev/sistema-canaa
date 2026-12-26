// Service worker do Sistema Canaã.
// Guarda só arquivos estáticos (JS, CSS, fontes, ícones) e a página "Sem conexão".
// Páginas com dados nunca são guardadas: sempre vêm da rede.
const VERSAO = 'canaa-v2';
const OFFLINE = '/offline';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.add(new Request(OFFLINE, { cache: 'reload' }))));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n !== VERSAO).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

const estatico = (url) =>
  url.origin === self.location.origin &&
  (url.pathname.startsWith('/_next/static/') || /^\/icone-.*\.png$/.test(url.pathname) || /^\/apple-icon(\.png)?$/.test(url.pathname));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match(OFFLINE)));
    return;
  }
  if (estatico(url)) {
    e.respondWith(
      caches.match(req).then(
        (salvo) =>
          salvo ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copia = res.clone();
              caches.open(VERSAO).then((c) => c.put(req, copia));
            }
            return res;
          }),
      ),
    );
  }
});
