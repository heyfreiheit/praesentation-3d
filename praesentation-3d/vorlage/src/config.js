// Alles, was pro Vortrag anders ist und nicht in eine Szene gehört.
export default {
  // Dateiname in dist/ und Seitentitel
  datei: 'praesentation',
  titel: 'Präsentation',

  // Versteckte Erzählebene unten rechts: eine Zahl pro Beat (Feld `hud` in jeder Szene).
  // Im ersten Testvortrag war das eine Temperatur von 4 ° bis 37 °, im Vorbild eine Seitenzahl,
  // die exponentiell wächst. Wer keine will: hud.aus = true.
  hud: {
    aus: false,
    format: (v) => (v < 0 ? '−' + Math.abs(v) : String(v)) + ' °',
    farbe: (v) => {
      const w = Math.max(0, Math.min(1, (v + 12) / 49));
      return `color-mix(in oklab, #4FB3C2 ${Math.round((1 - w) * 100)}%, #F0491F)`;
    },
  },

  hinweis: '→ weiter · N Notizen · O Übersicht · ? Hilfe',
};
