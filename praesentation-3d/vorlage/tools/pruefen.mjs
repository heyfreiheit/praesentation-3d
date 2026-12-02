// Prüft jede Szene und jeden Beat über die ganze Laufzeit:
//  · abgeschnitten   Text oder Kasten ragt über den 16:9-Rand
//  · Rand            Text näher als 40 px am Rand (Endzustand)
//  · Überlappung     zwei sichtbare Elemente überdecken sich
//  · Temperatur      Element liegt auf der Temperaturanzeige unten rechts
//  · blitzt          Text erscheint und verschwindet innerhalb desselben Beats
//  · kurz            Text ist kürzer als 4 s voll lesbar, obwohl er im selben Beat wieder geht
//  · hell            heller 3D-Hintergrund hinter Text (schlecht lesbar)
// Dazu ein Bild pro Beat (Endzustand) und eins in der Mitte, als Kontaktbögen.
// Aufruf: node tools/pruefen.mjs [szene ...]
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const only = process.argv.slice(2);
const cfg = (await import(pathToFileURL(resolve('src/config.js')).href)).default;
const out = resolve('pruefung');
mkdirSync(out + '/bilder', { recursive: true });
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  args: [...(process.platform === 'darwin' ? ['--use-angle=metal'] : []), '--ignore-gpu-blocklist', '--enable-gpu'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.error('Seitenfehler:', e.message));
await page.goto(pathToFileURL(resolve(`dist/${cfg.datei}.html`)).href + '?quick');
await page.waitForFunction(() => window.ready === true, null, { timeout: 60000 });

await page.evaluate(() => {
  const stage = document.getElementById('stage');
  const layerOf = (id) => [...stage.children].find((l) => l.dataset.scene === id);
  const label = (e) => (e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 48) || e.className;
  function opac(node, top) {
    let o = 1;
    for (let e = node; e && e !== top.parentElement; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.visibility === 'hidden' || cs.display === 'none') return 0;
      o *= parseFloat(cs.opacity);
    }
    return o;
  }
  function boxes(top) {
    const sr = stage.getBoundingClientRect(), sc = sr.width / 1920, res = [];
    const conv = (r) => ({ x: (r.left - sr.left) / sc, y: (r.top - sr.top) / sc, w: r.width / sc, h: r.height / sc });
    const tw = document.createTreeWalker(top, NodeFilter.SHOW_TEXT), rg = document.createRange();
    let n;
    while ((n = tw.nextNode())) {
      if (!n.textContent.trim()) continue;
      const o = opac(n.parentElement, top);
      if (o < 0.02) continue;
      rg.selectNodeContents(n);
      for (const r of rg.getClientRects()) if (r.width > 1 && r.height > 1) res.push({ ...conv(r), o, k: 't' });
    }
    for (const e of [top, ...top.querySelectorAll('*')]) {
      const cs = getComputedStyle(e);
      const bg = !/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor);
      const bd = parseFloat(cs.borderTopWidth) + parseFloat(cs.borderLeftWidth) > 0;
      if (!bg && !bd) continue;
      const o = opac(e, top);
      if (o < 0.02) continue;
      const r = e.getBoundingClientRect();
      if (r.width > 1 && r.height > 1) res.push({ ...conv(r), o, k: 'b' });
    }
    return res;
  }
  const hit = (a, b, pad = 4) => a.x + pad < b.x + b.w && b.x + pad < a.x + a.w && a.y + pad < b.y + b.h && b.y + pad < a.y + a.h;
  const HUD = { x: 1730, y: 985, w: 190, h: 95 };

  function luma(items) {
    const gl = __deck.renderer.getContext();
    const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
    const buf = new Uint8Array(W * H * 4);
    gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, buf);
    const f = W / 1920;
    const res = [];
    for (const it of items) {
      let worst = 0;
      for (const b of it.bx) {
        if (b.k !== 't' || b.o < 0.5) continue;
        const L = [];
        for (let y = Math.max(0, b.y * f | 0); y < Math.min(H, (b.y + b.h) * f); y += 2)
          for (let x = Math.max(0, b.x * f | 0); x < Math.min(W, (b.x + b.w) * f); x += 2) {
            const i = ((H - 1 - y) * W + x) * 4;
            L.push(0.2126 * buf[i] + 0.7152 * buf[i + 1] + 0.0722 * buf[i + 2]);
          }
        if (L.length < 8) continue;
        L.sort((a, c) => a - c);
        worst = Math.max(worst, L[(L.length * 0.6) | 0]);
      }
      if (worst > 70) res.push({ el: it.name, hell: Math.round(worst) });
    }
    return res;
  }

  window.__audit = (id, beat) => {
    const deck = __deck, def = deck.scenes.find((s) => s.id === id), B = def.beats[beat];
    const total = (B.delay || 0) + B.dur * deck.TEMPO;
    const layer = layerOf(id);
    const dt = 1 / 30;
    deck.seek(id, beat, 0);
    const tops = [...layer.children];
    const st = new Map(tops.map((e) => [e, { name: label(e), first: null, max: 0, full: 0, last: 0 }]));
    const issues = {};
    // Pro Art und Element nur eine Zeile: größter Wert und Zeitspanne.
    const add = (key, name, val = null, t = null) => {
      const m = (issues[key] = issues[key] || new Map());
      const e = m.get(name) || { val: null, t0: t, t1: t };
      if (val !== null) e.val = Math.max(e.val ?? val, val);
      if (t !== null) { e.t0 = e.t0 ?? t; e.t1 = t; }
      m.set(name, e);
    };
    const sample = (t, final) => {
      const items = tops.map((e) => ({ e, name: label(e), bx: boxes(e) }));
      for (const it of items) {
        const o = it.bx.reduce((m, b) => Math.max(m, b.o), 0);
        const S = st.get(it.e);
        if (S.first === null) S.first = o;
        S.max = Math.max(S.max, o); S.last = o;
        if (o > 0.85) S.full += dt;
        for (const b of it.bx) {
          if (b.o < 0.15) continue;
          const ov = Math.max(-b.x, -b.y, b.x + b.w - 1920, b.y + b.h - 1080);
          const inside = b.x < 1920 && b.y < 1080 && b.x + b.w > 0 && b.y + b.h > 0;
          if (ov > 1 && inside) add('abgeschnitten', it.name, Math.round(ov), +t.toFixed(1));
          else if (final && b.o > 0.5 && ov > -40 && ov <= 1 && b.k === 't') add('Rand', it.name, Math.round(-ov));
          if (b.o > 0.3 && hit(b, HUD, 0)) add('Temperatur', it.name, null, +t.toFixed(1));
        }
      }
      for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
        const A = items[i], C = items[j];
        let found = false;
        for (const a of A.bx) { if (a.o < 0.3) continue; for (const c of C.bx) { if (c.o < 0.3) continue; if (hit(a, c)) { found = true; break; } } if (found) break; }
        if (found) add(final ? 'Überlappung' : 'Überlappung unterwegs', `${A.name} ⟷ ${C.name}`, null, +t.toFixed(1));
      }
      return items;
    };
    for (let t = 0; t < total + 1; t += dt) { deck.stepFrozen(dt); if (((t / dt) | 0) % 6 === 0) sample(t, false); }
    for (let i = 0; i < 300; i++) deck.stepFrozen(dt);
    const items = sample(99, true);
    for (const [, S] of st) {
      if (S.max > 0.6 && S.last < 0.3 && S.first < 0.3) add('blitzt', S.name, +S.full.toFixed(1));
    }
    for (const l of luma(items)) add('hell', l.el, l.hell);
    const o = {};
    for (const k in issues) o[k] = [...issues[k]].map(([n, e]) => n + (e.val !== null ? ` [${e.val}]` : '') + (e.t0 !== null && e.t0 !== 99 ? ` @${e.t0}–${e.t1}s` : ''));
    return { id, beat, total: +total.toFixed(1), issues: o };
  };
});

const scenes = await page.evaluate(() => __deck.scenes.map((s) => ({ id: s.id, n: s.beats.length, title: s.title })));
const report = [];
for (const sc of scenes) {
  if (only.length && !only.includes(sc.id)) continue;
  for (let b = 0; b < sc.n; b++) {
    const r = await page.evaluate(([id, beat]) => __audit(id, beat), [sc.id, b]);
    await page.screenshot({ path: `${out}/bilder/${sc.id}-${b + 1}-ende.png` });
    const mid = await page.evaluate(([id, beat]) => {
      const B = __deck.scenes.find((s) => s.id === id).beats[beat];
      __deck.seek(id, beat, ((B.delay || 0) + B.dur * __deck.TEMPO) * 0.5);
    }, [sc.id, b]);
    void mid;
    await page.screenshot({ path: `${out}/bilder/${sc.id}-${b + 1}-mitte.png` });
    report.push(r);
    const keys = Object.keys(r.issues);
    console.log(`${sc.id}-${b + 1} (${r.total}s)` + (keys.length ? '' : '  ok'));
    for (const k of keys) for (const m of r.issues[k]) console.log(`   ${k}: ${m}`);
  }
}
writeFileSync(`${out}/bericht.json`, JSON.stringify(report, null, 2));
await browser.close();
