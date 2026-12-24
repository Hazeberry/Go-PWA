# Go – 囲碁

Go auf dem 19×19-Brett gegen eine KI, als installierbare Progressive Web App.
Nach dem ersten Aufruf läuft das Spiel komplett offline.
https://hazeberry.github.io/Go-PWA/
## Dateien

| Datei | Zweck |
| --- | --- |
| `index.html` | Das Spiel (Brett, KI, Dashboard) |
| `manifest.webmanifest` | Name, Farben und Icons für die Installation |
| `sw.js` | Service Worker: speichert die App für den Offline-Betrieb |
| `icons/` | App-Icons (SVG-Vorlage plus PNGs) |
| `tests/endzaehlung.js` | Prüft die Totstein-Erkennung am Spielende; bekannte Lücken erscheinen als `GRENZE` (`node tests/endzaehlung.js`) |
| `tests/zaehlphase.js` | Prüft im Browser das Antippen toter Ketten in der Zählphase (braucht Playwright; `node tests/zaehlphase.js`) |
| `tests/lizenz.js` | Prüft Lizenzhinweise, Required Notice und Projektkennung (`node tests/lizenz.js`) |

## Spielende und Zählung

Wenn beide Seiten nacheinander passen, beginnt die **Zählphase**. Die App legt die Steine, die sie für tot hält, vom Brett und markiert sie **halb durchsichtig mit rotem Kreuz**. Die Wertung oben rechts (*Area* oder *Territory*, Komi 7,5) rechnet sie bereits heraus.

- **Antippen oder anklicken** einer Kette schaltet sie zwischen „tot“ und „lebt“ um; die Wertung wird sofort neu berechnet. Auch lebende Ketten lassen sich als tot markieren.
- Ein Wechsel zwischen *Area* und *Territory* rechnet die Wertung ebenfalls neu.
- Die SGF-Datei übernimmt das korrigierte Ergebnis.
- *Rückgängig* führt aus der Zählphase zurück ins Spiel.
- Das Policy-Netz lernt wie in der Quelle einmal am Spielende, mit dem automatischen Ergebnis; Korrekturen in der Zählphase ändern daran nichts. Es lernt nur mit und steuert die Züge nicht (`netMaxBlend` 0).

Die automatische Erkennung nutzt den Benson-Beweis für sicher tote Gruppen und eine Gruppenregel für Augenräume.
Mit dem Knopf **Zählvorschau** lässt sich schon während der Partie nachsehen, wie die App zählt, ohne etwas zu ändern (rotes Kreuz: bewiesen tot, oranges Kreuz: geschätzt tot, dazu zwei Stände).

Grenzen: Seki, offenes Ko, die Kaninchen-Sechs, falsche Augen und einzelne tote Steine in fremdem Gebiet erkennt die automatische Markierung nicht sicher. Dafür gibt es das Antippen.

## Herkunft der Engine

Spiel und KI stammen aus [Go-html-Game-MoE](https://github.com/Hazeberry/Go-html-Game-MoE) (Stand `99650f7`, 24. Dezember 2026).
Sie sind dort ausführlich beschrieben: Suche (MCTS-PUCT mit Policy-Netz und Endspiel-Netz), Zählvorschau, Schalter und Messungen.
In einem vorab festgelegten Vergleich gewann diese Engine 305 von 360 Partien gegen die ältere PWA-Fassung (84,7 %, 95-%-Intervall 80,6 bis 88,3 %, je 120 Simulationen pro Zug).
Die `index.html` hier ist diese Datei ohne Kommentare, mit PWA-Kopf (Manifest, Icons, Service Worker), eigener Lizenzfußzeile und eigener Projektkennung.
Die Zählphase mit antippbaren toten Steinen ist aus der älteren PWA-Fassung übernommen; eine eigene Seki-Prüfung hat die Engine nicht.

## Veröffentlichen

Service Worker brauchen HTTPS (oder `localhost`). Am einfachsten über GitHub Pages:
*Settings → Pages → Source: Deploy from a branch → `main` / `(root)`*.
Alle Pfade sind relativ, die App funktioniert also auch unter `https://<user>.github.io/Go-PWA/`.

Lokal testen:

```sh
python3 -m http.server 8000
# dann http://localhost:8000 öffnen
```

## Updates

Nach Änderungen an den App-Dateien `CACHE_VERSION` in `sw.js` erhöhen (aktuell `v12`).
Installierte Apps laden die neue Version im Hintergrund und zeigen sie beim nächsten Start.

## Lizenz

[PolyForm Noncommercial 1.0.0](LICENSE.md)

Projektkennung: `hzb-go-7f3a91c2`. Sie steht im Kopfkommentar, in einem Meta-Tag und als Konstante
`PROJEKT_KENNUNG` in `index.html`, im Kopf von `sw.js`, in der Browser-Konsole beim Start,
im Bug-Report (`kennung`) und in exportierten SGF-Dateien (`AP[Go-PWA:hzb-go-7f3a91c2]`).
`tests/lizenz.js` prüft, dass sie überall gleich ist.
Kopien und Ableitungen lassen sich damit finden, etwa über die
[GitHub-Codesuche](https://github.com/search?q=%22hzb-go-7f3a91c2%22&type=code).
