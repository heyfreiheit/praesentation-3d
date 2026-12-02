# Erprobte Motive

Aus dem ersten Testvortrag (35 Folien zu Warmakquise, daraus 13 Szenen mit 48 Beats). Jedes Motiv stand für genau ein Konzept. Die Bausteine kommen alle aus `lib.js` der Vorlage.

## Menschen als Lichtpunkte

`People` zeichnet tausende weiche Lichtpunkte in einem Aufruf. Farbe über `warm(i, t)` von kalt (Petrol) bis warm (Flame), Größe über `siz[i]`, Sichtbarkeit über `alp[i]`, am Ende `commit()`.

- **Netzwerk in Ringen:** 150 Punkte auf vier Ringen um einen hellen Punkt „Du“, Ringlinien mit `ring()`. Die Ringe erscheinen nacheinander von innen nach außen, links daneben eine feste Legende statt Beschriftungen auf den Ringen.
- **Wachstum über eine Ecke:** Aus jedem der 150 Punkte wachsen 150 kleine (22.500), parallel zählt eine Zahl hoch. Danach glüht ein einzelner Punkt in der Menge (`glowSprite`), und die Kamera fliegt hin.
- **Weg einer Empfehlung:** Linien (`Lines`) und ein wandernder Lichtpunkt vom Bedarf über zwei Personen zurück zu „Du“.
- **Welle durch ein Netzwerk:** Ein Satz erreicht einen Menschen, die Wärme läuft als Welle durch dessen Kontakte (Abstand zum Zentrum bestimmt den Zeitpunkt).

## Skala und Linie

Eine Linie aus 700 kleinen Punkten von kalt nach warm, darauf sechs Menschen mit wachsendem Leuchten und Lichtkegel auf dem Boden. Pro Station ein Beat, die Kamera steht, solange Namen und Zitat zu lesen sind. In der Totalen stehen die Namen abwechselnd über und unter der Linie.

## Kette und Blöcke

Vier Blöcke mit Gliedern dazwischen steigen auf. Hinter dem ersten reißt die Kette, die anderen fallen ins Dunkle (Drehung und Fall als Funktion von `s.k`). Im nächsten Beat kommen sie zurück und glühen (emissive höchstens 0,6). Gut für „ohne A kein B“.

## Zwei-mal-zwei-Feld

20 Begriffe schweben als lose Wolke (versetztes Raster, damit nichts überlappt) und sortieren sich in vier Felder. Steile Kamera von oben, sonst stauchen sich die hinteren Reihen. Danach fährt die Kamera in ein Feld, die anderen Begriffe blenden ganz aus.

## Handy-Chat

Ein Handy als DOM-Element (`.phone` in `style.css`) mit Sprechblasen. Teile einer Nachricht werden Beat für Beat markiert (`.part.on`), rechts daneben die Erklärung. Dann fliegt ein Licht von „Du“ zum Empfänger, die Antwort erscheint mit Tipp-Punkten.

## Namensliste

100 Namen als Kacheln aus einer Canvas-Textur (ein Atlas, eine Geometrie), die aus Quellen in ein 10×10-Raster fliegen und sich dann in zwei Listen sortieren. Hervorhebung einer Kachel: Farbe, leichtes Anheben, weiches Licht dahinter. Nicht stark vergrößern, sonst deckt sie die Nachbarn zu.

## Tore und Wellen

Fünf Bögen (`TorusGeometry` als Halbkreis) stehen für fünf Schritte, Lichtpunkte laufen in fünf Wellen (Wochentage) hindurch, viele bleiben unterwegs stehen. Ein Zähler zeigt, wie viele durchkommen. Die Bodenlinie verschwindet, sobald Text darüber kommt.

## Schwere Gedanken

Drei dunkle Blöcke drücken auf einen Lichtpunkt und lösen sich Beat für Beat in warme Partikel auf. Darunter wechselt jeweils der Gedanke zum Gegenargument. Das Leuchten des Punkts wächst mit, aber nicht so weit, dass es unter die Texte läuft.

## Kalte Weite

Am Ende zieht die Kamera aus dem warmen Netzwerk heraus, bis es ein kleiner Fleck in 26.000 kalten Punkten ist. Text darüber bekommt die Klasse `scrim`.
