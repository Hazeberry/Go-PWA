/* Go – 囲碁
   Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-PWA)
   SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
   https://polyformproject.org/licenses/noncommercial/1.0.0
   Kennung: hzb-go-7f3a91c2 */

/* Service Worker für Go – 囲碁.
   App-Dateien werden beim Installieren vorgeladen; danach kommt alles
   sofort aus dem Cache und wird im Hintergrund aktualisiert
   (stale-while-revalidate). Neue Versionen greifen beim nächsten Start.
   Bei Änderungen an den App-Dateien CACHE_VERSION erhöhen. */
const CACHE_VERSION = 'v12';
const APP_CACHE = `go-app-${CACHE_VERSION}`;

const APP_FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
];

/* Adressen der App-Dateien; './' und 'index.html' sind dieselbe Seite */
const START = new URL('./', self.location).href;
const APP_SEITE = new URL('index.html', START).href;
const APP_URLS = new Set(APP_FILES.map(f => new URL(f, START).href));

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(APP_CACHE)
      /* 'reload' geht am HTTP-Cache vorbei: GitHub Pages erlaubt Browsern, Dateien
         zehn Minuten lang wiederzuverwenden, sonst käme die alte Fassung in den neuen Cache */
      .then(cache => cache.addAll(APP_FILES.map(f => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k.startsWith('go-') && k !== APP_CACHE).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  /* Nur App-Dateien (auch mit ?query). Alles andere lädt der Browser selbst, z. B. LICENSE.md:
     sonst landete ein solcher Seitenaufruf im Cache der App und erschiene beim nächsten Start */
  const adresse = new URL(req.url);
  const url = adresse.origin + adresse.pathname;
  if (!APP_URLS.has(url)) return;

  const key = url === START ? APP_SEITE : url;
  event.respondWith(caches.open(APP_CACHE).then(cache =>
    cache.match(key).then(cached => {
      const network = fetch(key, { cache: 'no-cache' })
        .then(response => {
          if (response.ok) cache.put(key, response.clone());
          return response;
        })
        .catch(() => cached || Response.error());
      if (cached) {
        event.waitUntil(network);
        return cached;
      }
      return network;
    })
  ));
});
