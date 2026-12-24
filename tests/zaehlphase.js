// Prüft die Zählphase im Browser: Nach zwei Pässen lassen sich tote Ketten antippen
// (lebt/tot), die Wertung rechnet sich neu. Das Policy-Netz lernt wie in der Quelle einmal am Spielende.
// Braucht Playwright (npm i playwright) und einen Chromium.  Aufruf: node tests/zaehlphase.js
const http = require('http'), fs = require('fs'), path = require('path');
let chromium;
try { ({ chromium } = require('playwright')); }
catch (e) { console.log('ÜBERSPRUNGEN: Playwright nicht installiert'); process.exit(0); }

const wurzel = path.join(__dirname, '..');
const server = http.createServer((req, res) => {
  const f = path.join(wurzel, req.url === '/' ? 'index.html' : req.url.split('?')[0]);
  fs.readFile(f, (err, d) => { if (err) { res.writeHead(404); res.end(); } else { res.writeHead(200); res.end(d); } });
});

let ok = true;
const pruef = (n, b, z) => { if (!b) ok = false; console.log((b ? 'OK   ' : 'FEHLER ') + n + (z ? '  ' + z : '')); };

(async () => {
  await new Promise(r => server.listen(0, r));
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 480, height: 1100 } })).newPage();
  const fehler = [];
  p.on('pageerror', e => fehler.push(e.message));
  await p.goto('http://localhost:' + server.address().port + '/');
  await p.waitForTimeout(800);
  await p.evaluate(() => { window.__tg = []; if (globalThis.policyNet) { const o = policyNet.trainGame.bind(policyNet); policyNet.trainGame = r => { __tg.push(r); return o(r); }; } });
  // Weißer Ring um eine Ecke, darin Schwarz mit Klumpen-Fünf-Auge (die App hält es für tot)
  await p.evaluate(() => {
    const auge = [[1,1],[2,1],[3,1],[1,2],[2,2]], B = new Uint8Array(361);
    for (let y = 0; y < 19; y++) for (let x = 0; x < 19; x++) {
      if (y <= 5 && x <= 5) B[y*19+x] = auge.some(([a,c]) => a === x && c === y) ? 0 : 1;
      else if ((y === 6 && x <= 6) || (x === 6 && y <= 6)) B[y*19+x] = 2;
    }
    state.board = B; state.currentPlayer = 1;
  });
  await p.click('#btn-pass'); await p.click('#btn-pass');
  const snap = () => p.evaluate(() => ({
    zp: zaehlPhase(), tot: state.deadStones.size, schwarz: [...state.board].filter(v => v === 1).length,
    gefW: state.captures[2], gefS: state.captures[1], stand: state.finalMargin,
    gelernt: globalThis.policyNet ? policyNet._trained : null, lernaufrufe: window.__tg.length, belohnung: window.__tg[0] }));
  const tippe = async (x, y) => {
    await p.evaluate(() => canvas.scrollIntoView()); await p.waitForTimeout(150);
    const g = await p.evaluate(() => { const r = canvas.getBoundingClientRect(); return { x: r.x, y: r.y, k: r.width / canvas.width, M: layout.MARGIN, C: layout.CELL }; });
    await p.mouse.click(g.x + (g.M + x*g.C)*g.k, g.y + (g.M + y*g.C)*g.k); await p.waitForTimeout(150);
    return snap();
  };
  const s0 = await snap();
  pruef('Zählphase nach zwei Pässen, 31 Steine automatisch tot', s0.zp && s0.tot === 31 && s0.gefW === 31, JSON.stringify(s0));
  pruef('Das Netz hat am Spielende genau einmal gelernt', s0.lernaufrufe === 1, 'Aufrufe ' + s0.lernaufrufe);
  const s1 = await tippe(0, 0);
  pruef('Antippen einer toten Kette: lebt wieder, Gefangene zurück', s1.tot === 0 && s1.schwarz === 31 && s1.gefW === 0, s1.stand);
  const s2 = await tippe(0, 0);
  pruef('Erneutes Antippen: wieder tot', s2.tot === 31 && s2.schwarz === 0 && s2.gefW === 31 && s2.stand === s0.stand);
  const s3 = await tippe(6, 3);
  pruef('Lebende weiße Kette antippen: tot, Wertung ändert sich', s3.tot === 44 && s3.gefS === 13 && s3.stand !== s2.stand, s3.stand);
  const s4 = await tippe(12, 12);
  pruef('Leerer Punkt: nichts passiert', s4.tot === 44 && s4.stand === s3.stand);
  await p.click('.scoring-btn[data-scoring="territory"]');
  const s5 = await snap();
  pruef('Wechsel auf Territory rechnet neu', s5.stand !== s3.stand, s5.stand);
  if (s0.gelernt !== null) {
    pruef('Umschalten toter Ketten löst kein weiteres Lernen aus', s5.lernaufrufe === 1, 'Aufrufe ' + s5.lernaufrufe);
    await p.click('#btn-reset');
    await p.waitForTimeout(300);
    const s6 = await snap();
    pruef('Neues Spiel lernt nicht noch einmal', s6.lernaufrufe === 1, 'Aufrufe ' + s6.lernaufrufe);
  }
  pruef('Keine Skriptfehler', fehler.length === 0, fehler.join('; '));
  await b.close(); server.close();
  console.log(ok ? 'ALLE OK' : 'ES GIBT FEHLER');
  process.exit(ok ? 0 : 1);
})();
