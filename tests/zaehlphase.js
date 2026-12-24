// Prüft die Zählphase im Browser: Nach zwei Pässen lassen sich tote Ketten antippen
// (lebt/tot), die Wertung rechnet sich neu. Das Policy-Netz lernt am Spielende und lernt neu, wenn eine
// Korrektur den Sieger ändert. Läuft mit Pixeldichte 3 wie auf dem Handy und prüft auch die Brettauflösung.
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
  const p = await (await b.newContext({ viewport: { width: 480, height: 1100 }, deviceScaleFactor: 3 })).newPage();
  const fehler = [];
  p.on('pageerror', e => fehler.push(e.message));
  await p.goto('http://localhost:' + server.address().port + '/');
  await p.waitForTimeout(800);
  await p.evaluate(() => { window.__tg = []; if (globalThis.policyNet) { const o = policyNet.trainGame.bind(policyNet); policyNet.trainGame = r => { __tg.push(r); return o(r); }; } });
  const schaerfe = await p.evaluate(() => ({ bild: canvas.width, css: canvas.getBoundingClientRect().width }));
  pruef('Brett ist in Bildschirmauflösung gezeichnet', schaerfe.bild === Math.round(schaerfe.css * 3), `${schaerfe.bild} Bildpunkte auf ${schaerfe.css} px`);
  // Zwei gesammelte KI-Züge (KI = Weiß), damit das Netz am Spielende etwas zu lernen hat
  await p.evaluate(() => { for (let i = 0; i < 2; i++) policyNet._gameBuffer.push({ inp: new Float32Array(policyNet.IN).fill(0.01),
    probs: new Float32Array(361).fill(1/361), hidden: new Float32Array(policyNet.HID).fill(0.1), moveIdx: 100 + i }); });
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
    sgf: (buildSGF().match(/RE\[([^\]]*)\]/) || [])[1], text: document.getElementById('message').textContent,
    lernaufrufe: window.__tg.join(), partien: policyNet.gamesPlayed, siege: policyNet.wins }));
  const tippe = async (x, y) => {
    await p.evaluate(() => canvas.scrollIntoView()); await p.waitForTimeout(150);
    const g = await p.evaluate(() => { const r = canvas.getBoundingClientRect(); return { x: r.x, y: r.y, k: r.width / layout.S, M: layout.MARGIN, C: layout.CELL }; });
    await p.mouse.click(g.x + (g.M + x*g.C)*g.k, g.y + (g.M + y*g.C)*g.k); await p.waitForTimeout(150);
    return snap();
  };
  const s0 = await snap();
  pruef('Zählphase nach zwei Pässen, 31 Steine automatisch tot', s0.zp && s0.tot === 31 && s0.gefW === 31, JSON.stringify(s0));
  pruef('Hinweis aufs Antippen steht da', /antippen/.test(s0.text), s0.text);
  pruef('Das Netz hat am Spielende einmal gelernt: KI (Weiß) gewinnt', s0.lernaufrufe === '1' && s0.partien === 1 && s0.siege === 1);
  const s1 = await tippe(0, 0);
  pruef('Antippen einer toten Kette: lebt wieder, Gefangene zurück', s1.tot === 0 && s1.schwarz === 31 && s1.gefW === 0, s1.stand);
  const s2 = await tippe(0, 0);
  pruef('Erneutes Antippen: wieder tot', s2.tot === 31 && s2.schwarz === 0 && s2.gefW === 31 && s2.stand === s0.stand);
  const s3 = await tippe(6, 3);
  pruef('Lebende weiße Kette antippen: tot, Wertung ändert sich', s3.tot === 44 && s3.gefS === 13 && s3.stand !== s2.stand, s3.stand);
  const s4 = await tippe(12, 12);
  pruef('Leerer Punkt: nichts passiert', s4.tot === 44 && s4.stand === s3.stand);
  pruef('Sieger unverändert: kein weiteres Lernen', s4.lernaufrufe === '1');
  const s5 = await tippe(0, 0);
  pruef('Schwarz lebt, Weiß tot: Schwarz gewinnt, auch in der SGF-Datei', s5.stand === 'Schwarz +353.5' && s5.sgf === 'B+353.5', s5.sgf);
  pruef('Sieger geändert: neu gelernt, die Partie zählt trotzdem einmal', s5.lernaufrufe === '1,-1' && s5.partien === 1 && s5.siege === 0, 'Belohnungen ' + s5.lernaufrufe);
  await p.click('.scoring-btn[data-scoring="territory"]');
  const s6 = await snap();
  pruef('Wechsel auf Territory rechnet neu', s6.stand !== s5.stand, s6.stand);
  await p.click('#btn-undo');
  const s7 = await snap();
  pruef('Rückgängig führt zurück ins Spiel, alle Steine stehen wieder', !s7.zp && s7.tot === 0 && s7.schwarz === 31 && s7.gefS === 0 && s7.gefW === 0);
  await p.click('#btn-reset'); await p.waitForTimeout(300);
  const s8 = await snap();
  pruef('Neues Spiel lernt nicht noch einmal', s8.lernaufrufe === '1,-1' && s8.partien === 1, 'Belohnungen ' + s8.lernaufrufe);
  pruef('Keine Skriptfehler', fehler.length === 0, fehler.join('; '));
  await b.close(); server.close();
  console.log(ok ? 'ALLE OK' : 'ES GIBT FEHLER');
  process.exit(ok ? 0 : 1);
})();
