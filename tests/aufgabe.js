// Prüft, wann die KI aufgibt. Anlass: In der Partie vom 13.10.2026 gab sie nach Zug 117 auf, obwohl sie auf der
// Einflusskarte 255:83 vorn lag. Q hängt stark an den Gefangenen (dort 23:6 gegen die KI).
// Beim Engine-Wechsel im Dezember 2026 ging die Prüfung dagegen unbemerkt verloren.  Aufruf: node tests/aufgabe.js
const vm = require('vm'), fs = require('fs'), path = require('path');
const html = fs.readFileSync(process.argv[2] || path.join(__dirname, '..', 'index.html'), 'utf8');
const block = id => html.match(new RegExp(`<script id="${id}">([\\s\\S]*?)</script>`))[1];
const ctx = { console: { log() {}, warn() {}, error() {} }, performance, Buffer, atob };
vm.createContext(ctx);
vm.runInContext(block('shared-go-logic') + '\n' + block('worker-ai')
  + '\n;globalThis.E = { getAIMove, removeDeadGroups, floodFill, computeZobrist, PARAMS,'
  + ' aufgabeEinfluss: typeof aufgabeEinfluss === "function" ? aufgabeEinfluss : null };', ctx);
const E = ctx.E;
// Feste Suchgröße statt Zeitbudget, und jede einzelne hoffnungslose Suche darf zur Aufgabe führen (strenger als im Spiel)
Object.assign(E.PARAMS, { mctsFixedSims: 200, resignStreak: 1 });

let ok = true;
const pruef = (n, b, z) => { if (!b) ok = false; console.log((b ? 'OK   ' : 'FEHLER ') + n + (z ? '  ' + z : '')); };
const kiZug = (brett, gefangen, zug, ko, letzter, verlauf) =>
  E.getAIMove(brett.slice(), 2, new Set(verlauf), { ...gefangen }, zug, 'hard', 1, ko, letzter, { gegnerPasste: false, wertung: 'area', komi: 7.5 });

const PARTIE = 'qdpcocodqcqbpbpdrbobqancnaqeoapjnbqpoclpmcndmdobnefqoeikreboqfcgpeebocjepkokpiplqkoiqjqiojnjripjqhojqlqmpmompnpoqnrmrlolrnonsmkbqgohqingogmfnfmglfkflglhmekglekdkeldlckckajahaibialaichchbjbgcgdhdhehcfdlbfcmapgkaofjclajdiekaidfbfagbsgga';
const zuege = PARTIE.match(/../g).map(p => (p.charCodeAt(1) - 97) * 19 + p.charCodeAt(0) - 97);

let brett = new Uint8Array(361), gefangen = { 1: 0, 2: 0 }, verlauf = [E.computeZobrist(brett)], stellungen = [];
zuege.forEach((i, k) => {
  const farbe = k % 2 ? 2 : 1, n = brett.slice(); n[i] = farbe;
  const geschlagen = E.removeDeadGroups(n, 3 - farbe, i); gefangen[farbe] += geschlagen;
  const f = E.floodFill(n, i), ko = geschlagen === 1 && f.group.length === 1 && f.liberties.length === 1 ? f.liberties[0] : null;
  brett = n; verlauf.push(E.computeZobrist(n));
  stellungen.push([brett, { ...gefangen }, k + 1, ko, i, verlauf.slice()]);
});
pruef('Partie nachgespielt: 117 Züge, Gefangene 23:6', zuege.length === 117 && gefangen[1] === 23 && gefangen[2] === 6, JSON.stringify(gefangen));
const g = E.aufgabeEinfluss ? E.aufgabeEinfluss(brett, 2) : null;
pruef('Flächenprobe vorhanden, Einflusskarte: KI 255, Gegner 83', g && g.eigen === 255 && g.fremd === 83, g ? `${g.eigen}:${g.fremd}` : 'fehlt in dieser index.html');

const am = n => kiZug(...stellungen[n - 1]);
for (const n of [109, 113, 117]) { const r = am(n); pruef(`KI spielt nach Zug ${n} weiter`, r.type === 'stone', r.info); }
E.PARAMS.resignAreaMargin = -1;
{ const r = am(117); pruef('Gegenprobe: ohne Flächenprobe gäbe sie dort auf', r.type === 'resign', r.info); }
E.PARAMS.resignAreaMargin = 0;

// Klar verlorene Stellung für Weiß (O): Hier muss die KI weiterhin aufgeben
const VERLOREN = `
..X..X....XXXOO..O.
XX.XXXX.X.XXOO.OO.O
OXXOOX.X..XXOOOO.O.
OOOOOX.XX..XXXXO.O.
..OO.OX..X.X..XXOOO
....OOXX.X.X..X.XXX
.....OOX..X....XX..
......OXXXXXXXXX.X.
......OOOOOOXOXOX.X
..O.OOOOO.O.OOOOXX.
...OOXXXO..OOOOXXXX
OOOXXX.XO..O.OOX.XO
OXX.X..XOO.O.OXXXOO
XX..X..XXO.O.OXOOOO
.XXX....XO.OOOXXXO.
....XXX.XOOOXXOOO.O
..X.OOOX.XXXXXOO.O.
...XXOXX.X...XXO.O.
.....X....XXXXOOO.O`.trim().split('\n').join('');
const verloren = Uint8Array.from(VERLOREN, c => '.XO'.indexOf(c));
{ const r = kiZug(verloren, { 1: 28, 2: 18 }, 271, null, 214, [E.computeZobrist(verloren)]);
  pruef('In klar verlorener Stellung gibt sie auf', r.type === 'resign', r.info); }

console.log(ok ? 'ALLE OK' : 'ES GIBT FEHLER');
process.exit(ok ? 0 : 1);
