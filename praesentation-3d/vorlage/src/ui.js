// Bedienung: Tasten, Klick, Wischen, Notizen, Sprecherfenster, Übersicht, Temperatur.

export function mountUI(deck, scenes, cfg = {}) {
  const H = cfg.hud || {};
  const ui = document.getElementById('ui');
  const mk = (cls, html = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; ui.append(d); return d; };
  let notes = null, over = null, help = null, win = null, startedAt = 0;

  const clock = () => {
    if (!startedAt) return '0:00';
    const s = Math.floor((performance.now() - startedAt) / 1000);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  };
  const toast = (t) => { const d = mk('toast', t); setTimeout(() => (d.style.opacity = 0), 1300); setTimeout(() => d.remove(), 1800); };

  // ---------- Versteckte Erzählebene (Zahl unten rechts) ----------
  const hud = mk('hud');
  let shown = null;
  function hudLoop(now) {
    requestAnimationFrame(hudLoop);
    const target = deck.hud();
    if (shown === null) shown = target;
    shown += (target - shown) * 0.045;
    if (Math.abs(target - shown) < 0.05) shown = target;
    const v = Math.round(shown);
    const txt = H.format ? H.format(v) : String(v);
    if (hud.textContent !== txt) hud.textContent = txt;
    if (H.farbe) hud.style.color = H.farbe(shown);
  }
  if (H.aus) hud.remove(); else requestAnimationFrame(hudLoop);

  // ---------- Notizen ----------
  function meta() {
    const i = deck.info();
    return `${clock()} · Szene ${i.index + 1}/${i.total} · Beat ${i.beat + 1}/${i.beats}`;
  }
  function refresh() {
    const i = deck.info();
    if (notes) {
      notes.querySelector('.n-title').textContent = i.title;
      notes.querySelector('p').textContent = i.notes;
      notes.querySelector('.n-next').textContent = i.next ? 'Danach: ' + i.next : '';
      notes.querySelector('.meta').textContent = meta();
    }
    if (win && !win.closed) {
      const d = win.document;
      d.getElementById('s').textContent = i.title;
      d.getElementById('n').textContent = i.notes;
      d.getElementById('x').textContent = i.next ? 'Danach: ' + i.next : '';
      d.getElementById('m').textContent = meta();
    }
  }
  const toggleNotes = () => {
    if (notes) { notes.remove(); notes = null; return; }
    notes = mk('notes', '<div class="n-title"></div><p></p><div class="n-next"></div><div class="meta"></div>');
    refresh();
  };
  const presenter = () => {
    try {
      win = open('', 'sprechernotizen', 'width=1000,height=680');
      if (!win) throw 0;
      win.document.title = 'Sprechernotizen';
      win.document.body.innerHTML = `<style>
        body{margin:0;background:#0C0C0D;color:#FAF8F5;font:30px/1.5 system-ui,-apple-system,sans-serif;padding:44px;display:grid;gap:22px;align-content:start}
        #s{font-size:20px;letter-spacing:.12em;text-transform:uppercase;color:#F0491F;font-family:ui-monospace,Menlo,monospace}
        #n{white-space:pre-line;max-width:60ch}
        #x{color:#7A8089;font-size:22px}
        #m{color:#B4B1AB;font-size:22px;font-variant-numeric:tabular-nums;font-family:ui-monospace,Menlo,monospace}
        button{font:inherit;font-size:20px;padding:10px 20px;margin-right:10px;background:#1D1D20;color:#FAF8F5;border:1px solid #333;border-radius:8px;cursor:pointer}
      </style><div id="s"></div><div id="n"></div><div id="x"></div><div id="m"></div>
      <div><button id="b">← Zurück</button><button id="f">Weiter →</button></div>`;
      win.document.onkeydown = key;
      win.document.getElementById('b').onclick = () => deck.back();
      win.document.getElementById('f').onclick = () => deck.advance();
      refresh();
    } catch { if (!notes) toggleNotes(); }
  };

  // ---------- Übersicht ----------
  const overview = () => {
    if (over) { over.remove(); over = null; return; }
    over = mk('over');
    const now = deck.info().index;
    scenes.forEach((s, i) => {
      const b = document.createElement('button');
      b.innerHTML = `<div class="th"></div><span><b>${String(i + 1).padStart(2, '0')}</b> ${s.title}</span>`;
      const th = deck.thumbs[s.id];
      if (th) b.querySelector('.th').style.backgroundImage = `url(${th})`;
      b.setAttribute('aria-current', i === now);
      b.onclick = () => { overview(); deck.jump(s.id); };
      over.append(b);
    });
    over.querySelector('[aria-current=true]')?.focus();
  };
  const toggleHelp = () => {
    if (help) { help.remove(); help = null; return; }
    help = mk('help', [
      ['Weiter', '→  Leertaste  Klick'], ['Zurück', '←'], ['Vollbild', 'F'], ['Läuft von selbst', 'A'],
      ['Notizen', 'N'], ['Notizen im zweiten Fenster', 'P'], ['Alle Szenen', 'O'], ['Schwarzbild', 'B oder .'], ['Anfang / Ende', 'Pos1 / Ende'],
    ].map(([a, b]) => `<b>${a}</b><span>${b}</span>`).join(''));
  };

  // ---------- Tasten ----------
  function key(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (over && !['Escape', 'o', 'O'].includes(k)) return;
    if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(k)) { e.preventDefault(); if (!e.repeat) deck.advance(); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); if (!e.repeat) deck.back(); }
    else if (k === 'Home') deck.jump(0);
    else if (k === 'End') deck.jump(scenes.length - 1);
    else if (k === 'f' || k === 'F') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {});
    else if (k === 'a' || k === 'A') { deck.setAuto(!deck.auto); toast(deck.auto ? 'Läuft von selbst' : 'Manuell'); }
    else if (k === 'n' || k === 'N') toggleNotes();
    else if (k === 'p' || k === 'P') presenter();
    else if (k === 'o' || k === 'O') overview();
    else if (k === '?' || k === 'h' || k === 'H') toggleHelp();
    else if (k === '.' || k === 'b' || k === 'B') deck.toggleBlack();
    else if (k === 'Escape') { if (over) overview(); if (help) toggleHelp(); }
  }
  addEventListener('keydown', key);

  // ---------- Klick und Wischen ----------
  const cv = document.getElementById('gl');
  let x0 = 0, y0 = 0, t0 = 0;
  // Auf dem ganzen Fenster, auch auf den Rändern neben dem 16:9-Bild. Klicks in Notizen und Übersicht zählen nicht.
  const target = document;
  const inUI = (e) => e.target && e.target.closest && e.target.closest('#ui > *');
  target.addEventListener('pointerdown', (e) => { x0 = e.clientX; y0 = e.clientY; t0 = performance.now(); });
  target.addEventListener('pointerup', (e) => {
    if (inUI(e)) return;
    const dx = e.clientX - x0, dy = e.clientY - y0;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { dx < 0 ? deck.advance() : deck.back(); return; }
    if (Math.abs(dx) < 12 && Math.abs(dy) < 12 && performance.now() - t0 < 600 && e.button === 0) deck.advance();
  });
  target.addEventListener('contextmenu', (e) => { if (inUI(e)) return; e.preventDefault(); deck.back(); });

  // Mauszeiger ausblenden, wenn er ruht.
  let idle;
  const wake = () => { document.body.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => document.body.classList.add('idle'), 2200); };
  addEventListener('pointermove', wake); wake();

  // Adresse merkt sich die Position: #szene-beat
  deck.on('move', (i) => {
    if (!startedAt) startedAt = performance.now();
    refresh();
    try { history.replaceState(null, '', '#' + i.scene + (i.beat ? '-' + (i.beat + 1) : '')); } catch {}
  });
  setInterval(refresh, 1000);
  addEventListener('hashchange', () => {
    const m = /^#([a-z0-9]+)(?:-(\d+))?$/.exec(location.hash);
    if (!m) return;
    const i = deck.info();
    if (m[1] !== i.scene || (m[2] ? +m[2] - 1 : 0) !== i.beat) deck.jump(m[1], m[2] ? +m[2] - 1 : 0);
  });
  void cv;
}
