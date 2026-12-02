// Kleine Helfer, die alle Szenen teilen.
import * as THREE from 'three';

// Farben des Designs. Hier und in style.css (:root) gemeinsam anpassen.
export const C = {
  ink: '#0C0C0D', ink2: '#151517', ink3: '#1D1D20',
  paper: '#FAF8F5', soft: '#B4B1AB', mute: '#7A8089', dim: '#55534F',
  flame: '#F0491F', ember: '#FF8A4C',
  s1: '#D4EEEF', s2: '#96D3D9', s3: '#4FB3C2', s4: '#2A8FA2', s5: '#1E6F80',
};

export const PX = { value: 1 }; // Pixeldichte, von der Engine gesetzt
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const inv = (a, b, x) => clamp((x - a) / (b - a));
export const E = {
  lin: (t) => t,
  i2: (t) => t * t,
  o2: (t) => 1 - (1 - t) * (1 - t),
  o3: (t) => 1 - Math.pow(1 - t, 3),
  o4: (t) => 1 - Math.pow(1 - t, 4),
  io2: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  io3: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  oBack: (t, s = 1.7) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2),
};

export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Kalt (Petrol) bis warm (Flame). t = 0..1
const STOPS = [
  [0.0, new THREE.Color('#1E6F80')],
  [0.25, new THREE.Color('#4FB3C2')],
  [0.5, new THREE.Color('#8E9A98')],
  [0.72, new THREE.Color('#D9774A')],
  [1.0, new THREE.Color('#F0491F')],
];
export function heat(t, out = new THREE.Color()) {
  t = clamp(t);
  for (let i = 1; i < STOPS.length; i++) {
    if (t <= STOPS[i][0]) {
      const [a, ca] = STOPS[i - 1], [b, cb] = STOPS[i];
      return out.copy(ca).lerp(cb, (t - a) / (b - a));
    }
  }
  return out.copy(STOPS[STOPS.length - 1][1]);
}

let _glow = null;
export function glowTexture() {
  if (_glow) return _glow;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.18, 'rgba(255,255,255,.55)');
  gr.addColorStop(0.45, 'rgba(255,255,255,.14)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  _glow = new THREE.CanvasTexture(c);
  _glow.colorSpace = THREE.SRGBColorSpace;
  return _glow;
}

export function glowSprite(color = C.flame, size = 1) {
  const m = new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const s = new THREE.Sprite(m);
  s.scale.setScalar(size);
  return s;
}

// Menschen als Lichtpunkte. Pro Punkt: Position, Größe, Wärme (0..1), Helligkeit (0..1).
export class People {
  constructor(n, { size = 1, scale = 1 } = {}) {
    this.n = n;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 3);
    this.col = new Float32Array(n * 3);
    this.siz = new Float32Array(n).fill(size);
    this.alp = new Float32Array(n).fill(1);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.siz, 1));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(this.alp, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uScale: { value: scale }, uPx: PX },
      vertexShader: `
        attribute vec3 aColor; attribute float aSize; attribute float aAlpha;
        uniform float uScale; uniform float uPx;
        varying vec3 vC; varying float vA;
        void main(){
          vec4 mv = modelViewMatrix * vec4(position,1.);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = aSize * uScale * uPx * 300. / max(.1, -mv.z);
          vC = aColor; vA = aAlpha;
        }`,
      fragmentShader: `
        varying vec3 vC; varying float vA;
        void main(){
          vec2 q = gl_PointCoord - .5; float r = length(q) * 2.;
          if (r > 1.) discard;
          float core = smoothstep(.34, .22, r);
          float halo = pow(1. - r, 2.2) * .55;
          vec3 c = mix(vC, vec3(1.,.97,.93), core * .35);
          gl_FragColor = vec4(c * (core + halo) * vA, 1.);
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false;
    this.geo = g;
    this._c = new THREE.Color();
  }
  set(i, x, y, z) { this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z; }
  warm(i, t, bright = 1) {
    heat(t, this._c);
    this.col[i * 3] = this._c.r * bright; this.col[i * 3 + 1] = this._c.g * bright; this.col[i * 3 + 2] = this._c.b * bright;
  }
  color(i, c, bright = 1) {
    this._c.set(c);
    this.col[i * 3] = this._c.r * bright; this.col[i * 3 + 1] = this._c.g * bright; this.col[i * 3 + 2] = this._c.b * bright;
  }
  commit() {
    const a = this.geo.attributes;
    a.position.needsUpdate = a.aColor.needsUpdate = a.aSize.needsUpdate = a.aAlpha.needsUpdate = true;
  }
}

// Linien mit eigener Farbe pro Segment (additiv).
export class Lines {
  constructor(maxSeg) {
    this.max = maxSeg;
    this.pos = new Float32Array(maxSeg * 6);
    this.col = new Float32Array(maxSeg * 6);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    this.geo = g;
    this.mesh = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.mesh.frustumCulled = false;
    this.n = 0;
    this._c = new THREE.Color();
  }
  begin() { this.n = 0; }
  add(a, b, color, alpha = 1, alphaB = alpha) {
    if (this.n >= this.max) return;
    const i = this.n++ * 6;
    this.pos.set([a.x, a.y, a.z, b.x, b.y, b.z], i);
    this._c.set(color);
    const { r, g, b: bl } = this._c;
    this.col.set([r * alpha, g * alpha, bl * alpha, r * alphaB, g * alphaB, bl * alphaB], i);
  }
  end() {
    this.geo.setDrawRange(0, this.n * 2);
    this.geo.attributes.position.needsUpdate = this.geo.attributes.color.needsUpdate = true;
  }
}

// Kreis als Linienzug.
export function ring(radius, color = '#ffffff', opacity = 0.3, seg = 160, dashed = false) {
  const pts = [];
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
  }
  const g = new THREE.BufferGeometry().setFromPoints(pts);
  const m = dashed
    ? new THREE.LineDashedMaterial({ color, transparent: true, opacity, dashSize: 0.35, gapSize: 0.3, depthWrite: false })
    : new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
  const l = new THREE.Line(g, m);
  if (dashed) l.computeLineDistances();
  return l;
}

// ---------- DOM ----------
export function el(parent, html = '', cls = '', style = {}) {
  const d = document.createElement('div');
  if (cls) d.className = cls;
  d.innerHTML = html;
  Object.assign(d.style, style);
  parent.appendChild(d);
  d._o = -1; d._t = '';
  return d;
}

// Deckkraft = Einblendung (show) mal Randfaktor (pin). Schreibt nur bei Änderungen.
function applyOp(d) {
  const o = Math.round(clamp((d._a ?? 1) * (d._edge ?? 1)) * 1000) / 1000;
  if (d._o !== o) { d.style.opacity = o; d.style.visibility = o <= 0.001 ? 'hidden' : 'visible'; d._o = o; }
}

// Einblenden als Funktion des Fortschritts a (0..1).
export function show(d, a, { dy = 26, dx = 0, s = 0, blur = 0 } = {}) {
  a = clamp(a);
  d._a = a;
  applyOp(d);
  const tr = `translate(${(dx * (1 - a)).toFixed(1)}px,${(dy * (1 - a)).toFixed(1)}px)` + (s ? ` scale(${(1 - s * (1 - a)).toFixed(4)})` : '');
  if (d._t !== tr) { d.style.transform = tr; d._t = tr; }
  if (blur) { const b = `blur(${((1 - a) * blur).toFixed(1)}px)`; if (d._b !== b) { d.style.filter = b; d._b = b; } }
}

// Heftet ein DOM-Element an einen 3D-Punkt (Bühnenkoordinaten 1920x1080).
// Kommt es dem Bildrand näher als EDGE px, blendet es aus. So wird nie eine Beschriftung angeschnitten.
const _v = new THREE.Vector3();
const EDGE = 44;
const ANCHOR = { c: [0.5, 0], cc: [0.5, 0.5], ab: [0.5, 1], r: [1, 0.5], l: [0, 0.5] };
export function pin(d, p, camera, view, { ox = 0, oy = 0 } = {}) {
  _v.copy(p).project(camera);
  const x = view.toStageX(_v.x) + ox, y = view.toStageY(_v.y) + oy;
  const k = x.toFixed(1) + ',' + y.toFixed(1);
  if (d._pin !== k) { d.style.left = x.toFixed(1) + 'px'; d.style.top = y.toFixed(1) + 'px'; d._pin = k; }
  if (!d._w) { d._w = d.offsetWidth; d._h = d.offsetHeight; }
  if (!d._anc) { const c = Object.keys(ANCHOR).find((c) => d.classList.contains(c)); d._anc = c ? ANCHOR[c] : [0, 0]; }
  const bx = x - d._anc[0] * d._w, by = y - d._anc[1] * d._h;
  const dist = Math.min(bx, by, 1920 - bx - d._w, 1080 - by - d._h);
  d._edge = _v.z > 1 ? 0 : clamp(dist / EDGE);
  applyOp(d);
  return _v.z < 1;
}

export function camera(fov = 40) {
  return new THREE.PerspectiveCamera(fov, 16 / 9, 0.1, 4000);
}

// Kamera entlang von Stationen bewegen: [{p:[x,y,z], t:[x,y,z]}]
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
export function camTo(cam, A, B, t, look = new THREE.Vector3()) {
  _a.fromArray(A.p); _b.fromArray(B.p);
  cam.position.lerpVectors(_a, _b, t);
  _a.fromArray(A.t); _b.fromArray(B.t);
  look.lerpVectors(_a, _b, t);
  cam.lookAt(look);
}

export function basicLights(scene, { amb = 0.35, key = 0.6 } = {}) {
  scene.add(new THREE.AmbientLight('#ffffff', amb));
  const d = new THREE.DirectionalLight('#ffffff', key);
  d.position.set(4, 10, 6);
  scene.add(d);
  return d;
}

export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// Kamera über mehrere Stationen: list = [{p:[..], t:[..]}, ...], ks = Fortschritt je Abschnitt.
// Ein leichtes Atmen (drift) hält das Bild lebendig, ohne zu erzählen.
const _p = new THREE.Vector3(), _t = new THREE.Vector3(), _q = new THREE.Vector3();
export function camPath(cam, list, ks, time = 0, drift = 0.12) {
  _p.fromArray(list[0].p); _t.fromArray(list[0].t);
  for (let i = 1; i < list.length; i++) {
    const k = ks[i - 1] || 0;
    if (k <= 0) continue;
    _p.lerp(_q.fromArray(list[i].p), k);
    _t.lerp(_q.fromArray(list[i].t), k);
  }
  cam.position.copy(_p);
  cam.position.x += Math.sin(time * 0.21) * drift;
  cam.position.y += Math.sin(time * 0.17 + 1.3) * drift * 0.6;
  cam.lookAt(_t);
  return _t;
}

// Boden ist in der Tiefe nach hinten geschoben (polygonOffset), damit Flächen knapp darüber nicht flackern.
export function floor(scene, color = '#121214', size = 400) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ color, roughness: 0.95, metalness: 0, polygonOffset: true, polygonOffsetFactor: 4, polygonOffsetUnits: 16 }));
  m.rotation.x = -Math.PI / 2;
  scene.add(m);
  return m;
}
