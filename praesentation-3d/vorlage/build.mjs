// Baut alles zu einer einzigen HTML-Datei: dist/<datei>.html (Name und Titel aus src/config.js).
// Schriften als Base64, CSS und JS eingebettet. Läuft offline und vom USB-Stick.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const cfg = (await import(pathToFileURL(resolve('src/config.js')).href)).default;
const OUT = `dist/${cfg.datei}.html`;
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');

// Schriften: hier tauschen, wenn das Design andere braucht (npm i @fontsource/<schrift>).

const fonts = [
  ['Manrope', 400, 'node_modules/@fontsource/manrope/files/manrope-latin-400-normal.woff2'],
  ['Manrope', 600, 'node_modules/@fontsource/manrope/files/manrope-latin-600-normal.woff2'],
  ['Manrope', 800, 'node_modules/@fontsource/manrope/files/manrope-latin-800-normal.woff2'],
  ['JetBrains Mono', 400, 'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2'],
  ['JetBrains Mono', 500, 'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2'],
];
const fontCss = fonts.map(([f, w, p]) =>
  `@font-face{font-family:"${f}";font-weight:${w};font-style:normal;font-display:block;src:url(data:font/woff2;base64,${readFileSync(p).toString('base64')}) format("woff2")}`).join('\n');

const res = await build({
  entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', write: false,
  target: ['es2020'], legalComments: 'inline',
});
const js = res.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const css = readFileSync('src/style.css', 'utf8');
const html = readFileSync('src/index.html', 'utf8')
  .replace('/*TITLE*/', () => esc(cfg.titel))
  .replace('/*FONTS*/', () => fontCss)
  .replace('/*CSS*/', () => css)
  .replace('/*JS*/', () => js);
mkdirSync('dist', { recursive: true });
writeFileSync(OUT, html);
console.log(OUT, (html.length / 1024).toFixed(0) + ' KB');

// Fassung fürs Artefakt: ohne eigenes Gerüst (das Artefakt legt doctype, head und body selbst an).
const art = html
  .replace(/^<!doctype html>\s*<html[^>]*>\s*<head>\s*/i, '')
  .replace(/<meta charset="utf-8">\s*<meta name="viewport"[^>]*>\s*/i, '')
  .replace(/<\/head>\s*<body>\s*/i, '')
  .replace(/\s*<\/body>\s*<\/html>\s*$/i, '\n');
writeFileSync('dist/artifact.html', art);
console.log('dist/artifact.html', (art.length / 1024).toFixed(0) + ' KB');
