// Prüft andere Fensterformate (16:9-Bild mit Rändern) und das echte Abspielen mit Tasten.
// Aufruf: node tools/formate.mjs
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const dir = resolve('.');
const cfg = (await import(pathToFileURL(resolve('src/config.js')).href)).default;
const FILE = pathToFileURL(resolve(dir, `dist/${cfg.datei}.html`)).href;
const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }), args: [...(process.platform === 'darwin' ? ['--use-angle=metal'] : []), '--ignore-gpu-blocklist'] });
for (const [w, h] of [[1440, 900], [1024, 768], [1600, 600]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto(FILE + '?quick');
  await page.waitForFunction(() => window.ready === true);
  // Letzter Beat der zweiten Szene (oder der ersten, wenn es nur eine gibt)
  await page.evaluate(() => { const s = __deck.scenes[Math.min(1, __deck.scenes.length - 1)]; __deck.seek(s.id, s.beats.length - 1, 99); });
  const box = await page.evaluate(() => { const r = document.getElementById('viewport').getBoundingClientRect(); const h = (document.querySelector('.hud') || document.getElementById('viewport')).getBoundingClientRect(); return { box: [r.x, r.y, r.width, r.height].map(Math.round), hud: [h.right, h.bottom].map(Math.round) }; });
  console.log(w + 'x' + h, JSON.stringify(box));
  await page.screenshot({ path: `${dir}/pruefung/format-${w}x${h}.png` });
  await page.close();
}
// Echtzeit: Tasten drücken, Uhr laufen lassen
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto(FILE);
await page.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
const log = [];
for (let i = 0; i < 4; i++) {
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(2500);
  log.push(await page.evaluate(() => { const i = __deck.info(); const r = __deck.R[i.index]; return `${i.scene}-${i.beat + 1} p=${r.s.p.map((x) => x.toFixed(2)).join(',')}`; }));
}
await page.screenshot({ path: `${dir}/pruefung/echtzeit.png` });
console.log(log.join('\n'));
await browser.close();
