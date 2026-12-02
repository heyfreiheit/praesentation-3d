---
name: praesentation-3d
description: Baut aus Folien, Sprechernotizen, einem Skript oder einem Vortragsthema eine animierte Three.js-Präsentation nach dem Vorbild von thelastboringslide.com. Szenen statt Folien, ein Bild aus der echten Welt pro Konzept, Klick für Klick animiert und rückwärts abspielbar, Sprechernotizen, Übersicht, eine einzige HTML-Datei, die offline läuft. Inklusive Prüfskript gegen Überlappungen, abgeschnittenen Text und zu kurz stehenden Text. Verwenden, wenn jemand eine „3D-Präsentation“, „Präsentation wie thelastboringslide“, eine „animierte Präsentation mit Three.js“, einen Vortrag „als 3D-Erlebnis“ oder einen Vortrag „mit Szenen statt Folien“ haben will, oder eine bestehende Folienpräsentation in so etwas verwandeln möchte. Nicht für normale Foliensätze, PowerPoint oder Google Slides.
---

# 3D-Präsentation nach dem Vorbild thelastboringslide.com

Aus Inhalten (Folien, Notizen, Skript, Thema) wird eine Präsentation, die aus 3D-Szenen besteht. Jede Szene macht ein Konzept mit einem Bild aus der echten Welt erlebbar, jeder Klick verändert sichtbar etwas, und alles läuft auch rückwärts sauber. Das Design ist frei, die Bauweise steht.

Lies vor dem ersten Schritt [references/vorbild.md](references/vorbild.md) (wie das Vorbild gebaut ist und erzählt). Für erprobte Motive (Netzwerk aus Lichtpunkten, Kette, Raster, Handy-Chat, Namensliste, Skala) steht in [references/motive.md](references/motive.md), wie sie gebaut werden.

## Ablauf

### 1. Quelle einlesen

Alle Folien und Sprechernotizen vollständig lesen, bei einem Artefakt mit dem Artifact-Tool (`action: read`). Inhalte und Notizen werden übernommen, nicht neu erfunden. Was nicht in der Quelle steht, kommt nicht in die Präsentation, schon gar keine Zahlen oder Ergebnisse.

### 2. Leitidee und versteckte Ebene finden

Eine Leitidee, die alle Szenen verbindet, als physische Metapher (Beispiel aus dem ersten Testvortrag über Warmakquise: Temperatur, Menschen sind Lichtpunkte, die Welt wird von kalt zu warm). Dazu eine versteckte Erzählebene als Zahl unten rechts, die pro Beat einen Wert hat und mitläuft (Vorbild: Seitenzahl wächst exponentiell bis ∞; Testvortrag: 4 ° bis 37 °, am Ende −12 ° als Vorschau auf das nächste Thema Kaltakquise). Wer keine will, schaltet sie in `src/config.js` aus.

### 3. Storyboard

Tabelle in `KONZEPT.md` im Projektordner: pro Szene Titel, Bild aus der echten Welt, die Beats in Stichworten, Wert der versteckten Ebene, Übergang (`fade`, `heat`, `push`).

- 10 bis 15 Szenen, 2 bis 5 Beats pro Szene. Kapiteltrenner und Agenda-Folien verschwinden in Beats oder Notizen.
- Pro Beat genau eine Sprechernotiz, aus der Quelle übernommen.
- Einstieg mit einem Mustersprung, Ende als Kreis zum Anfang.
- Fragen ans Publikum (Umfrage, Chat) bekommen einen eigenen Beat.

Storyboard dem Nutzer kurz zeigen, bevor gebaut wird. Bei klarer Quelle reicht ein kurzes „So würde ich es aufteilen“, dann weiterbauen.

### 4. Projekt anlegen

```bash
cp -R "<Skill-Ordner>/vorlage" "<Projektordner>"
cd "<Projektordner>" && npm install
```

`<Skill-Ordner>` ist der Ordner, in dem diese SKILL.md liegt (meist `~/.claude/skills/praesentation-3d` oder `~/.codex/skills/praesentation-3d`). Den Projektordner nennt der Nutzer, sonst ein neuer Ordner `<Vortrag>-3D` neben der Quelle. Dann:

- `src/config.js`: Dateiname, Titel, Format und Farbe der versteckten Ebene.
- Farben in `src/style.css` (`:root`) und `src/lib.js` (`C`) gemeinsam anpassen. Gibt es Markenregeln oder ein Designsystem des Nutzers, gelten die. Schriften in `build.mjs` (per `@fontsource`). Keine KI-Design-Klischees: keine lila Verläufe, kein Glassmorphism, keine Emoji-Icons, keine generischen Kartenraster.
- Die zwei Beispielszenen in `src/scenes/` zeigen das Muster und werden ersetzt. Reihenfolge in `src/scenes/index.js`.

Engine (`engine.js`, `transitions.js`, `ui.js`, `lib.js`) nicht anfassen, außer es fehlt wirklich etwas. Dann die Verbesserung auch in die Vorlage im Skill-Ordner zurückspielen.

### 5. Szenen bauen

Eine Datei pro Szene:

```js
export default {
  id: 'kette', title: 'Gewerbe ist kein Business', enterWith: 'heat',
  hud: [6, 6, 5, 8],                        // versteckte Ebene, ein Wert pro Beat
  beats: [{ dur: 2.5, hold: 6, delay: 0.6 }, { dur: 3, hold: 4 }],  // dur in Sekunden, hold fürs Autoplay
  notes: ['Notiz zu Beat 1', 'Notiz zu Beat 2'],
  create({ el, pin }) {
    // Szene, Kamera, Objekte und DOM-Texte einmal anlegen
    return { scene, camera, update(s) { /* alles aus s.k(beat, von, bis, easing) */ } };
  },
};
```

Bauregeln, alle aus dem ersten Testvortrag und dem Feedback dazu:

- **Alles ist eine Funktion von `s.k(beat, von, bis, easing)`.** Keine Physik, kein Zustand, der sich merkt, was vorher war. Nur so läuft „zurück“ rückwärts. `s.time` nur fürs Atmen und Schweben, nie für Inhalt.
- **Text bleibt stehen, bis geklickt wird.** Was in einem Beat erscheint, geht frühestens zu Beginn des nächsten (`* (1 - s.k(nächster, 0, 0.8))`). Nie im selben Beat ein- und wieder ausblenden. Zeigen und wieder wegnehmen braucht zwei Beats.
- **Kamera steht, solange Text da ist.** Lesbarer Text darf nicht an Punkten hängen, die bei einer Kamerafahrt aus dem Bild laufen. Lieber den Beat teilen: eine Station pro Klick.
- **Erst raus, dann rein.** Beim Textwechsel in einer Szene alten Text in 0,6 bis 1 s ausblenden, neuen danach einblenden. Langsame Ausblendungen an einer Kamerafahrt erzeugen Geistertext.
- **Textzonen freihalten.** Überschrift oben links (`left: 150px; top: 110px`), Liste links, 3D-Schwerpunkt rechts. Dafür Kameraziel nach links versetzen, dann steht das Motiv rechts.
- **Text als DOM auf der 1920×1080-Bühne**, eingeblendet mit `show(el, a)`, an 3D-Punkte geheftet mit `pin(el, punkt, cam, { ox, oy })`. Ankerklassen: `pinned c` (unter dem Punkt zentriert), `ab` (darüber), `r` (links daneben), `l` (rechts daneben), `cc` (mittig). Angeheftete Texte blenden am Bildrand von selbst aus.
- **Beschriftungen nicht auf Licht.** Unter oder neben das Leuchten, nicht hinein. Zitate dorthin, wo Platz ist, nicht auf Nachbarn oder Überschrift.
- **Viele Beschriftungen in einer Totale** abwechselnd über und unter die Linie, Unterzeilen dort weglassen.
- **Text über unruhigem 3D** (Sterne, Punktwolken) bekommt die Klasse `scrim` als zweites Argument von `el()`.
- **3D-Objekte ganz ins Bild.** Ringe, Wolken, Raster nicht am Rand anschneiden, Kamera lieber etwas weiter weg. Ein Raster aus 100 Kacheln braucht mehr Abstand, als man denkt. Für ein Feld von oben eine steile Kamera, sonst stauchen sich die hinteren Reihen.
- **Licht sparsam.** Leuchtfarbe (emissive) höchstens 0,6, Glühen (`glowSprite`) eher kleiner als gedacht. Punktgrößen pro Einstellung anpassen.
- **Zahlen nur hochzählen, wenn das Zählen die Aussage ist** (150 → 22.500).
- **Keine KI-Klischees.** Schreibmaschineneffekt nur, wenn wirklich etwas getippt wird. Keine erfundenen Ergebnisse, Beispiele als Beispiele kennzeichnen.
- **Wechselnden Text ins innere Element schreiben**, nie per `innerHTML` auf den äußeren `el()`-Rahmen, sonst ist die Schriftklasse weg (`rahmen.firstElementChild.innerHTML = …`).

Hilfen in `lib.js`: `camera`, `camPath(cam, stationen, [k1, k2 …], s.time)`, `People` (Lichtpunkte mit `set`, `warm`, `color`, `siz`, `alp`, `commit`), `Lines`, `glowSprite`, `ring`, `floor`, `heat(t)` (kalt bis warm), `rng(seed)`, `E` (Easings), `V3`.

Tempo: `TEMPO` in `engine.js` streckt alle Beats (Standard 1,5), `TRANS_TEMPO` die Übergänge (1,3). Die Zeiten in den Szenen bleiben dabei gleich. Ohne Streckung war die erste Testfassung zu schnell, Texte standen zu kurz.

### 6. Prüfen

Erst die Maschine, dann das Auge. Nach jeder Änderung `node build.mjs`.

1. `node tools/pruefen.mjs` (oder einzelne Szenen: `node tools/pruefen.mjs start beispiel`). Spielt jeden Beat über seine ganze Laufzeit im installierten Google Chrome bei 1280×720 und meldet `abgeschnitten`, `Rand`, `Überlappung` (Endzustand), `Überlappung unterwegs` (während Bewegung, bei fliegenden Elementen oft in Ordnung), `Temperatur` (Element auf der Zahl unten rechts), `blitzt` (Text erscheint und verschwindet im selben Beat) und `hell` (helles 3D hinter Text). Ziel: keine Meldungen außer bewusst gewollten. Bericht und Bilder liegen in `pruefung/`.
2. `python3 tools/kontakt.py ende` und `python3 tools/kontakt.py mitte` erzeugen Kontaktbögen aller Beats. Ansehen. 3D, das über den Rand ragt oder unter Text liegt, findet nur das Auge.
3. `node tools/flackern.mjs` (oder einzelne Szenen) rendert pro Beat 16 Bilder hintereinander und zählt Pixel, die hart hin und her springen. Die Kontaktbögen zeigen Standbilder, Flackern sieht man dort nie. Mehr als 50 Pixel in einem Beat ist echtes Flackern, meist Z-Fighting (siehe Fallstricke). Ein paar einzelne Pixel an Kanten sind normales Kantenflimmern.
4. `node tools/formate.mjs` testet 16:10, 4:3 und ultrabreit (das Bild bleibt 16:9 mit Rändern) und klickt mit echten Tasten in Echtzeit durch.
5. Notizen (`N`), Übersicht (`O`), Sprecherfenster (`P`) einmal öffnen.

Im Browser von Hand: `__deck.seek('szene', beat, sekunde)`, `__deck.seekTrans('szene', 0.5)`, danach `__deck.stepFrozen(1/60)`.

### 7. Ausliefern

`node build.mjs` erzeugt `dist/<datei>.html` (eine Datei, rund 1 MB, läuft offline und vom USB-Stick) und `dist/artifact.html`. Gibt es in der Umgebung ein Artifact-Tool (Claude-Apps), die Artefakt-Fassung damit veröffentlichen (`file_path` auf `dist/artifact.html`, bei Updates dieselbe `url`) und den Link geben. Sonst die Datei aus `dist/` übergeben. Im Artefakt öffnet `P` kein zweites Fenster, dort kommen die Notizen unten; aus der lokalen Datei klappt das zweite Fenster.

Präsentieren: Datei im Browser öffnen, `F` Vollbild, `→`/Leertaste/Klick weiter, `←` zurück (läuft rückwärts), `N` Notizen, `P` Sprecherfenster, `O` Übersicht, `A` Autoplay, `B` Schwarzbild. Die Adresse merkt sich die Stelle (`#kette-3`).

Zum Schluss sagen, was geprüft ist und was nicht, und nach Feedback fragen. Typische Runde: Tempo, Überlappungen, einzelne Bilder.

## Fallstricke

- Ist das Browserfenster beim Laden versteckt, pausiert `requestAnimationFrame`. Das Aufwärmen wartet deshalb höchstens 60 ms pro Szene, das Prüfskript nutzt `stepFrozen`.
- Manche eingebauten Browser öffnen keine `file://`-Pfade, schon gar nicht mit Umlauten. Fürs Prüfen das Playwright-Skript nehmen.
- Sprechblasen, die mit einem Objekt fliegen, an dessen Flugweg heften und am Ziel stehen lassen.
- **Z-Fighting:** Zwei Flächen fast auf derselben Höhe (ein Boden ein paar Zentimeter über dem Meer, ein Ufer, eine Scheibe auf dem Boden) flackern, sobald die Kamera weiter weg ist. Die Grafikkarte kann die Tiefe nicht mehr unterscheiden und entscheidet bei jeder kleinen Kamerabewegung neu, welche Fläche vorne ist. Weil die Kamera immer leicht atmet (`camPath` mit `drift`), flimmert dann die halbe Bildfläche. Lösung: Die untere, große Fläche (Meer, Grundboden) im Material mit `polygonOffset: true, polygonOffsetFactor: 4, polygonOffsetUnits: 16` nach hinten schieben, dann gewinnt jede Fläche darüber. Höher legen allein reicht auf Distanz oft nicht. Prüfen mit `node tools/flackern.mjs`.
- `playwright-core` nutzt das installierte Google Chrome, kein eigener Browser-Download nötig. Liegt Chrome woanders, den Pfad in der Umgebungsvariable `CHROME_PATH` angeben.
