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
| `tests/zaehlphase.js` | Prüft im Browser die Zählphase, das Lernen des Policy-Netzes und die Brettauflösung (braucht Playwright; `node tests/zaehlphase.js`) |
| `tests/aufgabe.js` | Prüft an einer echten Partie, dass die KI nicht aufgibt, wenn sie vorn liegt (`node tests/aufgabe.js`) |
| `tests/offline.js` | Prüft im Browser Updates und Offline-Start (braucht Playwright; `node tests/offline.js`) |
| `tests/lizenz.js` | Prüft Lizenzhinweise, Required Notice und Projektkennung (`node tests/lizenz.js`) |

## Spielende und Zählung

Wenn beide Seiten nacheinander passen, beginnt die **Zählphase**. Die App legt die Steine, die sie für tot hält, vom Brett und markiert sie **halb durchsichtig mit rotem Kreuz**. Die Wertung oben rechts (*Area* oder *Territory*, Komi 7,5) rechnet sie bereits heraus.

- **Antippen oder anklicken** einer Kette schaltet sie zwischen „tot“ und „lebt“ um; die Wertung wird sofort neu berechnet. Auch lebende Ketten lassen sich als tot markieren.
- Ein Wechsel zwischen *Area* und *Territory* rechnet die Wertung ebenfalls neu.
- Die SGF-Datei übernimmt das korrigierte Ergebnis.
- *Rückgängig* führt aus der Zählphase zurück ins Spiel.
- Das Policy-Netz lernt einmal am Spielende. Ändert eine Korrektur den Sieger, lernt es die Partie mit dem richtigen Ergebnis neu. Es lernt nur mit und steuert die Züge nicht (`netMaxBlend` 0).

Die automatische Erkennung nutzt den Benson-Beweis für sicher tote Gruppen und eine Gruppenregel für Augenräume.
Mit dem Knopf **Zählvorschau** lässt sich schon während der Partie nachsehen, wie die App zählt, ohne etwas zu ändern (rotes Kreuz: bewiesen tot, oranges Kreuz: geschätzt tot, dazu zwei Stände).

Grenzen: Seki, offenes Ko, die Kaninchen-Sechs, falsche Augen und einzelne tote Steine in fremdem Gebiet erkennt die automatische Markierung nicht sicher. Dafür gibt es das Antippen.

## Herkunft der Engine

Spiel und KI stammen aus [Go-html-Game-MoE](https://github.com/Hazeberry/Go-html-Game-MoE) (Stand `99650f7`, 24. Dezember 2026).
Sie sind dort ausführlich beschrieben: Suche (MCTS-PUCT mit Policy-Netz und Endspiel-Netz), Zählvorschau, Schalter und Messungen. Verweise auf `docs/…` in den Dashboard-Hinweisen meinen Dateien in jenem Repository.
Die `index.html` hier ist diese Datei ohne Kommentare, mit PWA-Kopf (Manifest, Icons, Service Worker), eigener Lizenzfußzeile und eigener Projektkennung.

Ein früherer Stand dieser Engine (29. Oktober 2026) wurde dort gegen die ältere PWA-Fassung gemessen, beide Seiten ohne Aufgabe: 305 von 360 Partien gewonnen bei 120 Simulationen je Zug (84,7 %, 95-%-Intervall 80,6 bis 88,3 %) und 86 von 120 bei 1,8 Sekunden je Zug wie im Browser (71,7 %, 62,7 bis 79,5 %). Der heutige Stand ist nicht eigens gegen sie gemessen.

### Abweichungen von der Quelle

- **Zählphase** mit antippbaren toten Steinen, aus der älteren PWA-Fassung.
- **Aufgabe:** Die KI gibt nur auf, wenn sie auch auf der Einflusskarte zurückliegt: Gebiet inklusive offener Rahmen, mit Komi, ohne beweisbar tote Steine (*Aufgabe-Flächenprobe*, `resignAreaMargin` 0; in der Quelle −1 = aus).
  Grund: Q hängt stark an den Gefangenen. In einer Partie vom 13. Oktober 2026 gab die KI nach Zug 117 auf (Q −0,98, Gefangene 6:23), obwohl sie auf der Einflusskarte 255:83 vorn lag. Der Schalter `resignVorschau` der Quelle fängt diesen Fall nicht ab, weil er offene Rahmen nicht zählt.
  Nachgerechnet an 2.137 archivierten Selbstspiel-Aufgaben der Quelle: 176 statt 251 falsche Aufgaben. Eine berechtigte Aufgabe kommt dafür im Mittel 8 Halbzüge später (Median 0, in 4 % der Fälle mehr als 60).
- **Policy-Netz:** lernt nach einer Korrektur in der Zählphase neu (siehe oben).
- **Darstellung:** Das Brett wird in der Auflösung des Bildschirms gezeichnet, und die Seite hält Abstand zu Kamera-Aussparung und Gestenleiste.

Aus der älteren PWA-Fassung nicht übernommen: Seki-Prüfung am Spielende, Ko im taktischen Leser, gestufte Pass-Schwellen und die Spielphase nach freien Feldern. Hier gilt die Engine so, wie sie in der Quelle gemessen wird.

Nach einem Engine-Wechsel alle Tests laufen lassen. Sie prüfen, dass diese Abweichungen noch da sind.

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
