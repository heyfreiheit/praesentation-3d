# Präsentation in 3D

Ein Skill für Claude Code (läuft auch mit Codex).

Mit diesem Skill machst du aus deinen Folien eine Präsentation, bei der niemand mehr aufs Handy schaut. Statt Folien gibt es 3D-Szenen. Jedes Konzept bekommt ein Bild aus der echten Welt: Menschen werden zu Lichtpunkten, eine Kette reißt, ein Netzwerk wächst auf 22.500 Kontakte. Jeder Klick verändert sichtbar etwas, und wenn du zurückklickst, läuft die Animation sauber rückwärts.

Die Idee stammt von thelastboringslide.com. Die Seite hat mich so umgehauen, dass ich mir genau angeschaut habe, wie sie gebaut ist und wie sie erzählt. Daraus ist eine eigene kleine Engine geworden, plus ein Ablauf, mit dem Claude aus deinen Inhalten so eine Präsentation baut. Das Design übernimmt der Skill nicht, das machst du passend zu deiner Marke.

Getestet habe ich das an einem echten Vortrag über Warmakquise: 35 Folien wurden zu 13 Szenen mit 48 Klicks. Die erste Fassung war zu schnell, Texte haben sich überlappt und standen nur kurz. Genau dafür gibt es jetzt ein Prüfskript, das jeden Klick automatisch durchspielt und meldet, wo etwas überlappt, abgeschnitten ist oder zu schnell wieder verschwindet.

## Was am Ende rauskommt

- eine einzige HTML-Datei (rund 1 MB), die offline läuft, auch vom USB-Stick
- Sprechernotizen zu jedem Klick, auf Wunsch im zweiten Fenster mit Uhr
- eine Übersicht aller Szenen, Autoplay, Schwarzbild, Vollbild
- eine versteckte Zahl unten rechts, die die Geschichte mitläuft (bei mir die Temperatur von 4 ° auf 37 °)
- immer 16:9, in jedem Fenster, ohne dass etwas abgeschnitten wird

## Installation

1. Repo holen und den Skill-Ordner in deine Skills kopieren:
   ```bash
   git clone https://github.com/heyfreiheit/praesentation-3d.git
   cp -R praesentation-3d/praesentation-3d ~/.claude/skills/
   ```
   Ohne Git: oben auf „Code“ und „Download ZIP“, entpacken und den inneren Ordner `praesentation-3d` nach `~/.claude/skills/` legen. Für Codex kommt er nach `~/.codex/skills/`.
2. Claude Code in einem leeren Ordner starten und zum Beispiel sagen: „Mach mir aus diesen Folien eine 3D-Präsentation wie thelastboringslide.com.“ Deine Folien gibst du als Datei, Text oder Link mit, am besten mit Sprechernotizen.

## Was du brauchst

- Node.js 20 oder neuer
- Google Chrome (für das Prüfskript, die Präsentation selbst läuft in jedem aktuellen Browser)
- Python 3 für die Kontaktbögen der Prüfung

## So läuft es ab

Claude liest deine Folien und sucht eine Leitidee, die alle Szenen verbindet. Dann bekommst du ein kurzes Storyboard: welche Szene, welches Bild, welche Klicks. Danach legt Claude das Projekt aus der Vorlage an, baut Szene für Szene und prüft am Ende alles automatisch und mit dem Auge. Die Inhalte und deine Notizen werden übernommen, erfunden wird nichts.

Präsentieren: Datei im Browser öffnen, `F` für Vollbild, Pfeil rechts oder Klick für weiter, `N` für Notizen, `P` für das Sprecherfenster, `O` für die Übersicht.

## Dateien

Alles liegt im Ordner `praesentation-3d/`:

- `SKILL.md`: der Ablauf für Claude, vom Storyboard bis zur fertigen Datei, mit allen Bauregeln
- `references/vorbild.md`: wie thelastboringslide.com technisch gebaut ist und wie es erzählt
- `references/motive.md`: erprobte Bilder wie Netzwerk, Kette, Raster, Handy-Chat und Namensliste
- `vorlage/`: die Engine, zwei Beispielszenen, das Build-Skript und die Prüfwerkzeuge

## Lizenz

MIT, siehe `LICENSE`. Three.js steht unter MIT, die Schriften Manrope und JetBrains Mono unter der SIL Open Font License, beide werden beim Installieren aus npm geladen. thelastboringslide.com ist nur das Vorbild, von dort ist kein Code und kein Design übernommen.
