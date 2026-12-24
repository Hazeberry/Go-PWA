// Prüft den Service Worker im Browser: Eine neue Version erscheint beim zweiten Start, Seiten neben der App
// (z. B. LICENSE.md) stören den App-Start nicht, und ohne Netz startet die App trotzdem.
// Der Testserver erlaubt wie GitHub Pages zehn Minuten Wiederverwendung (Cache-Control: max-age=600).
// Braucht Playwright (npm i playwright) und einen Chromium.  Aufruf: node tests/offline.js
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); }
catch (e) { console.log('ÜBERSPRUNGEN: Playwright nicht installiert'); process.exit(0); }

const wurzel = path.join(__dirname, '..');
const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json', '.md': 'text/plain; charset=utf-8' };
let fassung = 'A';   // steckt in index.html und als Cache-Version in sw.js
const server = http.createServer((req, res) => {
  const u = req.url.split('?')[0].replace(/^\/Go-PWA\//, '') || 'index.html';
  fs.readFile(path.join(wurzel, u), (err, d) => {
    if (err) { res.writeHead(404); return res.end(); }
    if (u === 'index.html') d = d.toString().replace('</head>', `<meta name="fassung" content="${fassung}"></head>`);
    if (u === 'sw.js') d = d.toString().replace(/const CACHE_VERSION = '[^']+'/, `const CACHE_VERSION = '${fassung}'`);
    res.writeHead(200, { 'content-type': TYP[path.extname(u)] || 'application/octet-stream', 'cache-control': 'max-age=600' });
    res.end(d);
  });
});

let ok = true;
const pruef = (n, b, z) => { if (!b) ok = false; console.log((b ? 'OK   ' : 'FEHLER ') + n + (z ? '  ' + z : '')); };

(async () => {
  await new Promise(r => server.listen(0, r));
  const app = `http://localhost:${server.address().port}/Go-PWA/`;
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'go-pwa-test-'));
  const c = await chromium.launchPersistentContext(profil, { headless: true });
  const oeffne = async (url, cache) => {
    const p = await c.newPage();
    await p.goto(url);
    const s = await p.evaluate(() => ({ brett: !!document.getElementById('board'),
      fassung: (document.querySelector('meta[name=fassung]') || {}).content, text: document.body.innerText.slice(0, 40) }));
    // Warten, bis genau der erwartete Cache übrig ist (neuer Service Worker aktiv)
    if (cache) await p.waitForFunction(async n => (await caches.keys()).join() === n, cache, { timeout: 15000 });
    await p.close();
    return s;
  };
  await oeffne(app, 'go-app-A');
  pruef('Zweiter Start zeigt die App', (await oeffne(app)).fassung === 'A');
  fassung = 'B';
  const erster = await oeffne(app, 'go-app-B'), zweiter = await oeffne(app);
  pruef('Neue Version erscheint beim zweiten Start', zweiter.fassung === 'B', `erster ${erster.fassung}, zweiter ${zweiter.fassung}`);
  const lizenz = await oeffne(app + 'LICENSE.md');
  pruef('LICENSE.md öffnet die Lizenz', !lizenz.brett && /PolyForm/.test(lizenz.text));
  pruef('Danach startet weiterhin die App', (await oeffne(app)).brett);
  await new Promise(r => { server.close(r); server.closeAllConnections(); });
  pruef('Ohne Netz startet die App', (await oeffne(app)).brett);
  pruef('Ohne Netz auch mit Zusatz in der Adresse', (await oeffne(app + '?start=1')).brett);
  await c.close();
  fs.rmSync(profil, { recursive: true, force: true });
  console.log(ok ? 'ALLE OK' : 'ES GIBT FEHLER');
  process.exit(ok ? 0 : 1);
})().catch(e => { console.log('FEHLER ' + e.message); process.exit(1); });
