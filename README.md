# Last Call

Ein Browser-Roguelite im Stil eines Neon-Arcade-Spiels von 1987. Vier Bars mit verzweigten Routen, 11 Gegnertypen und 18 Drinks und Karten. Three.js rendert die Arenen. Pixelgrafiken, Trefferpartikel, Synthesizer-Sound und Bloom geben jeder Bar ihren eigenen Look.

## Start

Node.js 20.19 oder 22.12 und neuer wird benötigt.

```sh
npm ci
npm run dev
```

Öffne die Adresse, die Vite ausgibt. Die Arena benötigt WebGL 2.0. Den Sound schaltest du im Spiel ein. Für ein Produktionspaket verwende `npm run build`. Die Dateien in `dist/` lassen sich über einen statischen Webserver ausliefern.
Für eine einzelne HTML-Datei zum direkten Öffnen im Browser verwende `npm run build:offline`. Die Datei liegt unter `dist/last-call.html`.

## Steuerung

| Aktion | Eingabe |
| --- | --- |
| Bewegen | WASD oder Pfeiltasten |
| Leichter Schlag | J oder Linksklick |
| Schwerer Schlag | K oder Rechtsklick |
| Ausweichen | L oder Umschalt |
| Block | Leertaste |
| Pause | Esc |

Auf Geräten mit Touchscreen stehen Bewegung und Kampfaktionen direkt unter der Arena.

Der Leuchtring unter einem Gegner kündigt seinen Angriff an. Kurze Jabs unterbrechen das Ausholen. Harte Treffer brechen seine Deckung. Ein Block kurz vor dem Treffer öffnet den Gegner für einen Konter. Achte bei harten Schlägen und Rollen auf deine Ausdauer.

Wähle nach einem freien Raum den nächsten Weg. Nach dem ersten und dritten Raum jeder Bar sowie am Tresen wählst du einen Drink oder eine Karte für dein Deck. Der erste Knockout jedes Raums und jeder Boss lassen ein Item fallen. Der Bestwert wird im Browser gespeichert.
