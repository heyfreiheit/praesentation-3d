# Das Vorbild: thelastboringslide.com

Analyse vom 02.12.2026. So ist die Präsentation technisch gebaut und erzählt. Das genaue Design wird nicht übernommen, nur die Bauweise.

## Technik

Die ganze Präsentation ist eine einzige HTML-Datei von rund 5 MB. Drin stecken Three.js r187, alle Schriften und Bilder als Base64 (`window.__FONTS`, `window.__ASSETS`) und eine eigene kleine Präsentations-Engine. Kein Framework, kein Server, läuft offline.

Die Engine denkt nicht in Folien, sondern in **Szenen mit Beats**:

- Eine Szene ist ein Objekt `{ id, title, enterWith, hud, beats, notes, create(ctx) }`. `create` baut die 3D-Welt und gibt `{ init, enter, exit, update(s), render(target, s), resize, pointer }` zurück.
- Jeder Beat ist ein Klick und hat `{ dur, delay, hold, page }`. `dur` ist die Länge der Animation, `hold` die Wartezeit im Autoplay.
- Zu jedem Beat gehört genau eine Sprechernotiz. Ein Klick, ein Gedanke, ein Satz.
- Der Zustand einer Szene ist ein Array `s.p[]` mit einem Fortschritt von 0 bis 1 pro Beat. Aktive Beats laufen in `dur` Sekunden auf 1, frühere Beats werden dreimal so schnell fertig, spätere laufen 2,4-mal so schnell zurück auf 0. Dadurch ist alles **umkehrbar**: Pfeil zurück spult die Animation rückwärts, statt hart zu springen.
- Die Szenen zeichnen nur als Funktion dieses Zustands. Hilfsfunktion `s.k(beat, von, bis, easing)` liefert den Fortschritt eines Teilstücks innerhalb eines Beats in Sekunden. Keine Physik-Simulation, alles parametrisch.
- Jede Szene rendert in ein eigenes Render-Target. Übergänge sind Shader, die zwei Targets mischen (`fade`, `portal-in`, `fold`, `wash`, `slam`, `tear` …). Bei „verlinkten“ Übergängen bekommen beide Szenen den Übergangsfortschritt als `enter`/`exit` und können ihre Kamera darauf abstimmen.
- Vor dem Start läuft ein **Aufwärmen** mit Ladebalken: Jede Szene wird in jedem Beat einmal unsichtbar gerendert, damit alle Shader kompiliert sind und nichts ruckelt. Szenen weit weg vom aktuellen Punkt werden „geparkt“, um Grafikspeicher zu sparen.
- Die Auflösung passt sich der Bildrate an (Stufen 1 / 0,84 / 0,7 / 0,58).
- Bedienung: Pfeiltasten, Leertaste, Klick, Wischen. `N` Notizen, `P` Notizen im zweiten Fenster mit Uhr, `O` Übersicht aller Szenen, `A` spielt von selbst, `F` Vollbild, `.` Schwarzbild, `M` Ton. Die Adresse merkt sich die Position (`#tower-3`).
- Es gibt einen Testmodus (`deck.test.seek(szene, beat, zeit)`), mit dem jeder Beat deterministisch gerendert und als Bild geprüft werden kann. Daraus entstehen auch die Vorschaubilder der Übersicht.
- Ton wird live erzeugt (Synthese im Code), kein einziges Audiofile.

## Dramaturgie

- **Ein Konzept, eine Szene, ein Bild aus der echten Welt.** Ankern ist ein Boot an einer Kette bei steigendem Meer. Exponentielles Wachstum sind 30 Dominosteine, jeder 1,5-mal so groß. Intelligenz ist ein Lichtkegel in der Nacht. Fehlausrichtung ist ein Grad Abweichung, verfolgt bis zum Mond.
- **Der Mustersprung am Anfang.** Die erste Folie ist absichtlich eine langweilige PowerPoint mit Arial und Agenda. Dann zerbricht sie und die Welt übernimmt. Der Titel der Präsentation ist der Witz.
- **2 bis 4 Beats pro Szene**, jeder mit einer sichtbaren Veränderung. Meistens: Ausgangslage zeigen, Größenordnung verschieben, Pointe.
- **Maßstab erlebbar machen statt Zahlen nennen.** Die Kamera fährt mit, bis die Linie die Folie verlässt.
- **Die Präsentation spielt selbst mit.** Notiz zum dritten Beat: „Nichts anfassen. Lass die Präsentation arbeiten.“
- **Versteckte Erzählebene.** Die Seitenzahl unten rechts folgt der Fibonacci-Folge, wächst exponentiell bis „∞“ und springt am Ende auf „1“ zurück.
- **Kreis am Ende.** Die letzte Szene geht die ganze Kurve wieder runter: „Das ist heute.“
- **Ehrlichkeit in den Notizen.** Quellen, Fehlerbalken und „das ist meine Spekulation“ stehen bei den Beats.
- **Übergänge erzählen mit.** Jede Szene hat ihren eigenen Übergang, passend zum Bild.

