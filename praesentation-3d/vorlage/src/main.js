import { createDeck } from './engine.js';
import { transitions } from './transitions.js';
import { mountUI } from './ui.js';
import scenes from './scenes/index.js';
import cfg from './config.js';

(async () => {
  const qs = new URLSearchParams(location.search);
  const ui = document.getElementById('ui');
  const load = document.createElement('div');
  load.className = 'load';
  load.innerHTML = '<span>Präsentation wird vorbereitet</span><div><i></i></div>';
  ui.append(load);
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  let deck;
  try {
    deck = await createDeck({
      canvas: document.getElementById('gl'),
      stage: document.getElementById('stage'),
      scenes, transitions,
      onProgress: (p) => (load.querySelector('i').style.width = Math.round(p * 100) + '%'),
    });
  } catch (e) {
    console.error(e);
    load.innerHTML = '<span>Diese Präsentation braucht WebGL 2. Bitte in einem aktuellen Chrome, Safari, Edge oder Firefox öffnen.</span>';
    return;
  }
  window.__deck = deck;
  const m = /^#([a-z0-9]+)(?:-(\d+))?$/.exec(location.hash || '');
  const start = m && scenes.some((s) => s.id === m[1]) ? m[1] : scenes[0].id;
  await deck.start(start, m && m[2] ? +m[2] - 1 : 0, { warmup: !qs.has('quick') });
  load.remove();
  mountUI(deck, scenes, cfg);
  const hint = document.createElement('div');
  hint.className = 'hint';
  hint.textContent = cfg.hinweis;
  ui.append(hint);
  setTimeout(() => (hint.style.opacity = 0), 5000);
  window.ready = true;
})();
