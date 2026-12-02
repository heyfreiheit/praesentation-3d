// Sucht Flackern: rendert pro Beat 16 aufeinanderfolgende Bilder (1/60 s) und zählt Pixel,
// die von Bild zu Bild hart hin und her springen (typisch für Z-Fighting oder Flimmern).
// Häufigste Ursache: zwei Flächen liegen fast auf derselben Höhe (Boden knapp über Wasser).
// Aufruf: node tools/flackern.mjs [szene ...]
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const only = process.argv.slice(2);
const cfg = (await import(pathToFileURL(resolve('src/config.js')).href)).default;
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  args: [...(process.platform === 'darwin' ? ['--use-angle=metal'] : []), '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(resolve(`dist/${cfg.datei}.html`)).href + '?quick');
await page.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
await page.addStyleTag({ content: '#stage,#ui{display:none!important}' });
let found = 0;
const scenes = await page.evaluate(() => __deck.scenes.map((s) => ({ id: s.id, n: s.beats.length })));
for (const sc of scenes) {
  if (only.length && !only.includes(sc.id)) continue;
  for (let b = 0; b < sc.n; b++) {
    await page.evaluate(([id, b]) => __deck.seek(id, b, 99), [sc.id, b]);
    const res = await page.evaluate(async () => {
      const c = document.getElementById('gl');
      const W = 240, H = 135, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const g = cv.getContext('2d', { willReadFrequently: true });
      const frames = [];
      for (let i = 0; i < 16; i++) {
        __deck.stepFrozen(1 / 60);
        g.drawImage(c, 0, 0, W, H);
        const d = g.getImageData(0, 0, W, H).data, L = new Float32Array(W * H);
        for (let p = 0; p < W * H; p++) L[p] = 0.3 * d[p * 4] + 0.59 * d[p * 4 + 1] + 0.11 * d[p * 4 + 2];
        frames.push(L);
      }
      // Pixel, die mindestens 3-mal um > 18 Helligkeitsstufen hin und her springen
      let bad = 0; const mask = new Uint8Array(W * H);
      for (let p = 0; p < W * H; p++) {
        let flips = 0, last = 0;
        for (let i = 1; i < frames.length; i++) {
          const dlt = frames[i][p] - frames[i - 1][p];
          if (Math.abs(dlt) > 18) { const sg = Math.sign(dlt); if (last && sg !== last) flips++; last = sg; }
        }
        if (flips >= 2) { bad++; mask[p] = 1; }
      }
      // Wo liegen sie? Zeilenbereich in Prozent
      let y0 = 1e9, y1 = -1;
      for (let p = 0; p < W * H; p++) if (mask[p]) { const y = Math.floor(p / W); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      return { bad, rows: bad ? [Math.round(y0 / H * 100), Math.round(y1 / H * 100)] : null };
    });
    if (res.bad > 50) found++;
    console.log(`${sc.id}-${b + 1}`.padEnd(12), res.bad ? `FLACKERT: ${res.bad} Pixel, Höhe ${res.rows[0]}–${res.rows[1]} %` : 'ruhig');
  }
}
await browser.close();
if (found) console.log(`\n${found} Beat(s) flackern deutlich (über 50 Pixel). Meist Z-Fighting: Flächen weiter auseinander legen oder der unteren polygonOffset geben (siehe SKILL.md, Fallstricke).`);
else console.log('\nKein deutliches Flackern. Einzelne Pixel an Kanten sind normales Kantenflimmern.');
