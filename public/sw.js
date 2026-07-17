// Bump esta versão a cada deploy que altera assets estáticos relevantes —
// isso força a limpeza do cache antigo (ver evento 'activate' abaixo).
const CACHE_NAME = 'estoque-v2';
const OFFLINE_URL = '/offline';
const STATIC_ASSETS = ['/', '/dashboard', '/produtos', '/movimentacoes', OFFLINE_URL];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS).catch(() => {}))
  );
  // Não chama self.skipWaiting() automaticamente — deixa o novo worker em
  // "waiting" até o usuário confirmar a atualização (ver PwaUpdater),
  // evitando trocar a versão do app debaixo dele sem avisar.
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Permite que a página peça para este worker assumir o controle
// imediatamente (disparado pelo botão "Atualizar agora" do PwaUpdater).
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/_next/')) return;

  const isNavegacao = event.request.mode === 'navigate';

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(event.request);
        if (cached) return cached;
        // Sem rede e sem versão em cache: para navegação de página inteira,
        // mostra a tela de offline em vez de um erro genérico do navegador.
        if (isNavegacao) {
          const offline = await caches.match(OFFLINE_URL);
          if (offline) return offline;
        }
        return Response.error();
      })
  );
});
