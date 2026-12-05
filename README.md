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
| `tests/lizenz.js` | Prüft Lizenzhinweise, Required Notice und Projektkennung (`node tests/lizenz.js`) |

## Spielende und Zählung

Wenn beide Seiten nacheinander passen, endet die Partie. Die App entfernt dann die Steine, die sie für tot hält, und zeigt den Endstand (*Area* oder *Territory*, Komi 7,5).
Die Erkennung nutzt den Benson-Beweis für sicher tote Gruppen und eine Gruppenregel für Augenräume.

Mit dem Knopf **Zählvorschau** lässt sich jederzeit nachsehen, wie die App die Stellung zählt, ohne etwas zu ändern:

- Rotes Kreuz: nach Benson bewiesen tot.
- Oranges Kreuz: von der Gruppenregel als tot geschätzt, nicht bewiesen.
- Zwei Stände: nur Bewiesenes und mit Schätzung. Der Abstand zeigt die Unsicherheit.

Grenzen: Seki und offenes Ko erkennt die Zählung nicht sicher.
Tote Steine lassen sich nach Spielende nicht von Hand umschalten.
Wer sichergehen will, schlägt tote Steine vor dem zweiten Pass selbst.

## Herkunft der Engine

Spiel und KI stammen aus [Go-html-Game-MoE](https://github.com/Hazeberry/Go-html-Game-MoE) (Stand `913d504`, 5. Dezember 2026).
Sie sind dort ausführlich beschrieben: Suche (MCTS-PUCT mit Policy-Netz und Endspiel-Netz), Zählvorschau, Schalter und Messungen.
In einem vorab festgelegten Vergleich gewann diese Engine 305 von 360 Partien gegen die ältere PWA-Fassung (84,7 %, 95-%-Intervall 80,6 bis 88,3 %, je 120 Simulationen pro Zug).
Die `index.html` hier ist diese Datei ohne Kommentare, mit PWA-Kopf (Manifest, Icons, Service Worker), eigener Lizenzfußzeile und eigener Projektkennung.
Die ältere Fassung hatte eine Zählphase mit antippbaren toten Steinen und eine Seki-Prüfung; beides gibt es in der neuen Fassung nicht.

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

Nach Änderungen an den App-Dateien `CACHE_VERSION` in `sw.js` erhöhen (aktuell `v10`).
Installierte Apps laden die neue Version im Hintergrund und zeigen sie beim nächsten Start.

## Lizenz

[PolyForm Noncommercial 1.0.0](LICENSE.md)

Projektkennung: `hzb-go-7f3a91c2`. Sie steht im Kopfkommentar, in einem Meta-Tag und als Konstante
`PROJEKT_KENNUNG` in `index.html`, im Kopf von `sw.js`, in der Browser-Konsole beim Start,
im Bug-Report (`kennung`) und in exportierten SGF-Dateien (`AP[Go-PWA:hzb-go-7f3a91c2]`).
`tests/lizenz.js` prüft, dass sie überall gleich ist.
Kopien und Ableitungen lassen sich damit finden, etwa über die
[GitHub-Codesuche](https://github.com/search?q=%22hzb-go-7f3a91c2%22&type=code).
