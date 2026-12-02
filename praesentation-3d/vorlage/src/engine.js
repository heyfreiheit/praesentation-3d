// Präsentations-Engine: Szenen mit Beats, umkehrbare Animation, Übergänge als Shader.
// Prinzip nach thelastboringslide.com: Jede Szene zeichnet nur als Funktion von s.p[] (0..1 pro Beat).
import * as THREE from 'three';
import { clamp, E, el, pin, PX } from './lib.js';

const STAGE_W = 1920, STAGE_H = 1080;
// Tempo: Jeder Beat läuft TEMPO-mal so lang wie in der Szene notiert, Übergänge TRANS_TEMPO-mal.
// Die Zeiten in den Szenen (s.k) bleiben dabei gleich, nur die Uhr läuft langsamer.
export const TEMPO = 1.5, TRANS_TEMPO = 1.3;

export async function createDeck({ canvas, stage, scenes, transitions, onProgress }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor('#0C0C0D', 1);

  // ---------- Ansicht ----------
  const view = {
    w: 1, h: 1, aspect: 16 / 9, scale: 1, ox: 0, oy: 0, px: 1, q: 1,
    // NDC -> Bühnenkoordinaten (1920x1080)
    toStageX: (x) => (((x + 1) / 2) * view.w - view.ox) / view.scale,
    toStageY: (y) => (((1 - y) / 2) * view.h - view.oy) / view.scale,
  };
  const rtOpts = { type: THREE.HalfFloatType, samples: 4, depthBuffer: true };
  const rtA = new THREE.WebGLRenderTarget(4, 4, rtOpts);
  const rtB = new THREE.WebGLRenderTarget(4, 4, rtOpts);

  // ---------- Zusammensetzen (Übergänge) ----------
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadGeo = new THREE.BufferGeometry();
  quadGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const quad = new THREE.Mesh(quadGeo);
  quad.frustumCulled = false;
  const quadScene = new THREE.Scene();
  quadScene.add(quad);
  const vert = `varying vec2 vUv; void main(){ vUv = position.xy*.5+.5; gl_Position = vec4(position.xy,0.,1.); }`;
  const passes = {};
  function pass(name) {
    if (passes[name]) return passes[name];
    const T = transitions[name] || transitions.fade;
    const m = new THREE.ShaderMaterial({
      uniforms: { tA: { value: null }, tB: { value: null }, p: { value: 0 }, uAspect: { value: 1 }, uTime: { value: 0 }, uBlack: { value: 0 } },
      vertexShader: vert,
      fragmentShader: `
        uniform sampler2D tA, tB; uniform float p, uAspect, uTime, uBlack; varying vec2 vUv;
        ${T.glsl}
        void main(){
          vec3 c = trans(vUv);
          vec2 q = vUv - .5; q.x *= uAspect;
          c *= mix(1., .82, smoothstep(.45, 1.05, length(q)));
          gl_FragColor = vec4(c * (1. - uBlack), 1.);
          #include <colorspace_fragment>
        }`,
      depthTest: false, depthWrite: false,
    });
    passes[name] = { m, T };
    return passes[name];
  }

  // ---------- Szenen ----------
  const ctxBase = { THREE, renderer, view, stage };
  class Inst {
    constructor(def, i) {
      this.def = def; this.i = i; this.ready = false;
      const n = def.beats.length;
      this.layer = el(stage, '', 'layer');
      this.layer.dataset.scene = def.id;
      this.layer.style.display = 'none';
      const self = this;
      this.s = {
        t: 0, dt: 0, time: 0, beat: 0, n, dir: 1, enter: 1, exit: 0,
        p: new Array(n).fill(0), since: new Array(n).fill(0),
        dur: def.beats.map((b) => b.dur),
        at: (i) => self.s.p[i] * def.beats[i].dur,
        k: (i, a, b, ease = E.io3) => ease(clamp((self.s.p[i] * def.beats[i].dur - a) / Math.max(1e-4, b - a))),
      };
    }
    init() {
      if (this.ready) return;
      const ctx = {
        ...ctxBase, layer: this.layer,
        el: (html, cls, style, parent) => el(parent || this.layer, html, cls, style),
        pin: (d, p, cam, o) => pin(d, p, cam, view, o),
      };
      this.inst = this.def.create(ctx);
      this.ready = true;
      this.resize();
    }
    resize() {
      const c = this.inst && this.inst.camera;
      if (c && c.isPerspectiveCamera) { c.aspect = view.aspect; c.updateProjectionMatrix(); }
      if (this.inst && this.inst.resize) this.inst.resize(view);
    }
    reset(beat = 0, full = false) {
      const s = this.s;
      s.t = 0; s.beat = beat; s.enter = 1; s.exit = 0; s.dir = 1;
      for (let i = 0; i < s.n; i++) {
        const done = i < beat || (full && i === beat);
        s.p[i] = done ? 1 : 0; s.since[i] = done ? 60 : 0;
      }
    }
    step(dt) {
      const s = this.s, B = this.def.beats;
      s.dt = dt; s.t += dt; s.time = clock;
      for (let i = 0; i < s.n; i++) {
        if (i <= s.beat) {
          s.since[i] += dt;
          if (s.since[i] >= (B[i].delay || 0)) s.p[i] = Math.min(1, s.p[i] + (dt / (B[i].dur * TEMPO)) * (i < s.beat ? 3 : 1));
        } else {
          s.since[i] = 0;
          s.p[i] = Math.max(0, s.p[i] - (dt / (B[i].dur * TEMPO)) * 2.4);
        }
      }
      this.inst.update(s);
    }
    render(rt) {
      renderer.setRenderTarget(rt);
      renderer.clear();
      renderer.render(this.inst.scene, this.inst.camera);
    }
  }
  const R = scenes.map((d, i) => new Inst(d, i));

  // ---------- Zustand ----------
  let cur = -1, trans = null, clock = 0, last = 0, auto = false, black = 0, blackT = 0, queued = 0, frozen = false;
  const listeners = {};
  const emit = (e) => (listeners[e] || []).forEach((f) => f(deck.info()));

  function showLayers() {
    R.forEach((r, i) => {
      const vis = i === cur || (trans && (i === trans.from || i === trans.to));
      r.layer.style.display = vis ? 'block' : 'none';
      if (!trans && i === cur) { r.layer.style.opacity = 1; r.layer.style.transform = ''; }
    });
  }

  function finish() {
    if (!trans) return;
    const { from, to } = trans;
    R[from].s.exit = 0; R[to].s.enter = 1;
    cur = to; trans = null;
    showLayers();
    emit('move');
    if (queued) { queued = 0; deck.advance(); }
  }

  const deck = {
    R, scenes, view, renderer, TEMPO,
    get cur() { return cur; }, get auto() { return auto; },
    on(e, f) { (listeners[e] = listeners[e] || []).push(f); return deck; },
    info() {
      const r = R[trans ? trans.to : cur];
      if (!r) return { index: 0, beat: 0, scene: '', title: '', notes: '', next: '' };
      const b = r.s.beat, d = r.def;
      let next = '';
      if (b < d.beats.length - 1) next = (d.notes[b + 1] || '').split('\n')[0];
      else if (scenes[r.i + 1]) next = 'Nächste Szene: ' + scenes[r.i + 1].title;
      return { index: r.i, beat: b, beats: d.beats.length, scene: d.id, title: d.title, notes: d.notes[b] || '', next, total: scenes.length };
    },
    hud() {
      const r = R[trans ? trans.to : cur];
      if (!r) return 0;
      const t = r.def.hud ?? r.def.temp ?? 0;
      return Array.isArray(t) ? t[Math.min(r.s.beat, t.length - 1)] : t;
    },
    advance() {
      if (trans) { trans.speed = 3.5; queued = 1; return; }
      const r = R[cur];
      if (r.s.beat < r.s.n - 1) { r.s.beat++; r.s.dir = 1; emit('move'); }
      else if (cur < R.length - 1) deck.go(cur + 1);
    },
    back() {
      if (trans) { trans.speed = 3.5; return; }
      const r = R[cur];
      r.s.dir = -1;
      if (r.s.beat > 0) { r.s.beat--; emit('move'); }
      else if (cur > 0) deck.go(cur - 1, { reverse: true, beat: R[cur - 1].s.n - 1 });
    },
    go(idx, { reverse = false, beat = 0, with: withName } = {}) {
      if (idx === cur || idx < 0 || idx >= R.length) return;
      const r = R[idx];
      r.init();
      r.reset(beat, reverse);
      if (r.inst.enter) r.inst.enter(r.s);
      const name = withName || (reverse ? scenes[cur].enterWith : scenes[idx].enterWith) || 'fade';
      const P = pass(name);
      if (cur < 0) { cur = idx; showLayers(); emit('move'); return; }
      trans = { from: cur, to: idx, name, P, t: 0, p: 0, dur: P.T.dur * TRANS_TEMPO * (reverse ? 0.6 : 1), speed: 1, reverse };
      showLayers();
      emit('move');
    },
    jump(id, beat = 0) {
      const idx = typeof id === 'number' ? id : scenes.findIndex((s) => s.id === id);
      if (idx < 0) return;
      if (trans) finish();
      if (idx === cur) {
        const r = R[cur];
        r.reset(beat, true);
        if (r.inst.enter) r.inst.enter(r.s);
        emit('move');
        return;
      }
      deck.go(idx, { beat, reverse: true, with: 'fade' });
    },
    setAuto(v) { auto = v; emit('auto'); },
    toggleBlack() { black = black ? 0 : 1; },
    resize,
    // Testmodus: deterministisch einen Beat zu einer Zeit rendern.
    seek(id, beat = 0, t = 99) {
      frozen = true;
      const idx = typeof id === 'number' ? id : scenes.findIndex((s) => s.id === id);
      const r = R[idx];
      r.init(); trans = null; cur = idx; showLayers();
      r.reset(0);
      if (r.inst.enter) r.inst.enter(r.s);
      const dt = 1 / 60;
      for (let b = 0; b <= beat; b++) {
        r.s.beat = b;
        const B = r.def.beats[b];
        const T = b < beat ? (B.delay || 0) + B.dur * TEMPO + 0.3 : t;
        for (let x = 0; x < T; x += dt) { clock += dt; r.step(Math.min(dt, T - x)); }
      }
      r.step(0);
      draw();
      emit('move');
      return deck.info();
    },
    // Testmodus: einen Übergang bei Fortschritt p rendern.
    seekTrans(id, p = 0.5) {
      frozen = true;
      const idx = typeof id === 'number' ? id : scenes.findIndex((s) => s.id === id);
      const from = R[idx - 1], to = R[idx];
      from.init(); to.init();
      deck.seek(from.def.id, from.s.n - 1, 99);
      to.reset(0); if (to.inst.enter) to.inst.enter(to.s);
      const P = pass(scenes[idx].enterWith || 'fade');
      trans = { from: idx - 1, to: idx, name: scenes[idx].enterWith, P, t: p * P.T.dur, p, dur: P.T.dur, speed: 1, reverse: false };
      showLayers();
      for (let x = 0; x < p * P.T.dur; x += 1 / 60) to.step(1 / 60);
      from.step(0);
      draw();
      trans = null;
      return deck.info();
    },
    // Testmodus: nach seek() Schritt für Schritt weiterlaufen lassen und zeichnen.
    stepFrozen(dt = 1 / 60) { clock += dt; if (cur >= 0) R[cur].step(dt); draw(); },
    resume() { frozen = false; last = performance.now(); },
  };

  // ---------- Größe ----------
  let quality = 1;
  function resize() {
    // Immer 16:9: Bei anderen Fensterformaten gibt es schwarze Ränder, nichts wird abgeschnitten.
    const IW = Math.max(innerWidth, 320), IH = Math.max(innerHeight, 180);
    const W = Math.floor(Math.min(IW, IH * 16 / 9)), H = Math.floor(W * 9 / 16);
    const bx = Math.floor((IW - W) / 2), by = Math.floor((IH - H) / 2);
    const box = canvas.parentElement.style;
    box.left = bx + 'px'; box.top = by + 'px'; box.width = W + 'px'; box.height = H + 'px';
    const rs = document.documentElement.style;
    rs.setProperty('--box-l', bx + 'px'); rs.setProperty('--box-r', (IW - W - bx) + 'px');
    rs.setProperty('--box-b', (IH - H - by) + 'px'); rs.setProperty('--box-scale', (W / STAGE_W).toFixed(4));
    let px = Math.min(devicePixelRatio || 1, 2);
    const budget = 2560 * 1600;
    px = Math.min(px, Math.sqrt(budget / (W * H)));
    px *= quality;
    view.w = W; view.h = H; view.aspect = W / H; view.px = px;
    view.scale = W / STAGE_W;
    view.ox = 0; view.oy = 0;
    stage.style.transform = `scale(${view.scale})`;
    renderer.setPixelRatio(px);
    PX.value = px;
    renderer.setSize(W, H, false);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    const bw = Math.round(W * px), bh = Math.round(H * px);
    rtA.setSize(bw, bh); rtB.setSize(bw, bh);
    R.forEach((r) => r.ready && r.resize());
  }

  // ---------- Zeichnen ----------
  function composite(P, a, b, p) {
    P.m.uniforms.tA.value = a.texture;
    P.m.uniforms.tB.value = b.texture;
    P.m.uniforms.p.value = p;
    P.m.uniforms.uAspect.value = view.aspect;
    P.m.uniforms.uTime.value = clock;
    P.m.uniforms.uBlack.value = blackT;
    quad.material = P.m;
    renderer.setRenderTarget(null);
    renderer.render(quadScene, quadCam);
  }
  function draw() {
    if (cur < 0) return;
    if (trans) {
      const A = R[trans.from], B = R[trans.to];
      A.render(rtA); B.render(rtB);
      const p = E.io2(trans.p);
      composite(trans.P, rtA, rtB, p);
      if (trans.P.T.dom) trans.P.T.dom(A.layer, B.layer, p);
      else { A.layer.style.opacity = 1 - p; B.layer.style.opacity = p; }
    } else {
      R[cur].render(rtA);
      composite(pass('fade'), rtA, rtA, 0);
    }
  }
  function tick(dt) {
    clock += dt;
    blackT += (black - blackT) * Math.min(1, dt * 8);
    if (trans) {
      trans.t += dt * trans.speed;
      trans.p = clamp(trans.t / trans.dur);
      const A = R[trans.from], B = R[trans.to];
      A.s.exit = trans.p; B.s.enter = trans.p;
      A.step(dt); B.step(dt);
      if (trans.p >= 1) finish();
    } else if (cur >= 0) {
      const r = R[cur];
      r.s.enter = 1;
      r.step(dt);
      if (auto) {
        const B = r.def.beats[r.s.beat];
        if (r.s.since[r.s.beat] > (B.delay || 0) + B.dur * TEMPO + (B.hold ?? 3)) {
          if (cur === R.length - 1 && r.s.beat === r.s.n - 1) deck.setAuto(false);
          else deck.advance();
        }
      }
    }
  }
  // Bildrate beobachten und Auflösung anpassen.
  let avg = 16, slowFor = 0, fastFor = 0;
  const LEVELS = [1, 0.84, 0.7, 0.58];
  function watch(ms) {
    if (document.hidden || ms > 200) return;
    avg = avg * 0.94 + ms * 0.06;
    const li = LEVELS.indexOf(quality);
    if (avg > 21) { slowFor += ms; fastFor = 0; } else if (avg < 15) { fastFor += ms; slowFor = 0; }
    if (slowFor > 1500 && li < LEVELS.length - 1) { quality = LEVELS[li + 1]; slowFor = 0; avg = 16; resize(); }
    if (fastFor > 8000 && li > 0) { quality = LEVELS[li - 1]; fastFor = 0; resize(); }
  }
  function loop(now) {
    requestAnimationFrame(loop);
    if (frozen) return;
    const ms = now - last; last = now;
    watch(ms);
    tick(Math.min(0.05, Math.max(0, ms / 1000)));
    draw();
  }

  // ---------- Aufwärmen ----------
  // Jede Szene in jedem Beat einmal rendern, damit alle Shader fertig sind. Dabei entstehen Vorschaubilder.
  const thumbs = {};
  deck.thumbs = thumbs;
  async function warm() {
    resize();
    const tw = 384, th = 216;
    const thumbRT = new THREE.WebGLRenderTarget(tw, th);
    thumbRT.texture.colorSpace = THREE.SRGBColorSpace;
    const buf = new Uint8Array(tw * th * 4);
    const cv = document.createElement('canvas'); cv.width = tw; cv.height = th;
    const g = cv.getContext('2d');
    const saveAspect = view.aspect;
    for (let i = 0; i < R.length; i++) {
      const r = R[i];
      r.init();
      r.layer.style.display = 'none';
      for (let b = 0; b < r.s.n; b++) {
        r.reset(b, true);
        if (b === 0 && r.inst.enter) r.inst.enter(r.s);
        r.step(1e-4);
        r.render(rtA);
      }
      // Vorschau: letzter Beat in 16:9
      view.aspect = 16 / 9; r.resize();
      r.reset(r.s.n - 1, true); r.step(1e-4);
      r.render(rtB);
      composite(pass('fade'), rtB, rtB, 0);
      const P = pass('fade');
      quad.material = P.m;
      renderer.setRenderTarget(thumbRT);
      renderer.render(quadScene, quadCam);
      renderer.readRenderTargetPixels(thumbRT, 0, 0, tw, th, buf);
      const img = g.createImageData(tw, th);
      for (let y = 0; y < th; y++) img.data.set(buf.subarray((th - 1 - y) * tw * 4, (th - y) * tw * 4), y * tw * 4);
      g.putImageData(img, 0, 0);
      thumbs[r.def.id] = cv.toDataURL('image/jpeg', 0.82);
      view.aspect = saveAspect; r.resize();
      r.reset(0);
      if (onProgress) onProgress((i + 1) / R.length);
      await new Promise((res) => { requestAnimationFrame(res); setTimeout(res, 60); });
    }
    renderer.setRenderTarget(null);
    thumbRT.dispose();
  }

  deck.start = async (id, beat = 0, { warmup = true } = {}) => {
    if (warmup) await warm(); else resize();
    addEventListener('resize', resize);
    const idx = Math.max(0, scenes.findIndex((s) => s.id === id));
    const r = R[idx];
    r.init(); r.reset(beat, beat > 0);
    if (r.inst.enter) r.inst.enter(r.s);
    cur = idx; showLayers(); emit('move');
    last = performance.now();
    requestAnimationFrame(loop);
  };
  return deck;
}
