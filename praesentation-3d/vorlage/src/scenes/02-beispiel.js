// 2 · Beispiel: fünf Punkte auf einer Linie werden nacheinander warm, dann ein Zitat in einem eigenen Beat.
// Zeigt: eine Idee pro Szene, Kamera steht still, solange Text da ist, Zitat unter der Reihe, wo Platz ist, nicht auf einem Nachbarn oder der Überschrift.
import * as THREE from 'three';
import { C, E, camera, camPath, People, glowSprite, heat, show, V3 } from '../lib.js';

const P = [
  { x: -8, w: 0.05, name: 'Kalt' }, { x: -4, w: 0.3, name: 'Kühl' }, { x: 0, w: 0.55, name: 'Lauwarm' },
  { x: 4, w: 0.8, name: 'Warm' }, { x: 8, w: 1, name: 'Heiß' },
];

export default {
  id: 'beispiel',
  title: 'Beispiel',
  enterWith: 'heat',
  hud: [3, 5, 8],
  beats: [{ dur: 2, hold: 4, delay: 0.3 }, { dur: 4, hold: 5 }, { dur: 2.6, hold: 6 }],
  notes: ['Beat 1: die Frage.', 'Beat 2: die Skala.', 'Beat 3: das Zitat.'],
  create({ el, pin }) {
    const scene = new THREE.Scene();
    const cam = camera(36);
    const dots = new People(P.length, { size: 2.2 });
    scene.add(dots.points);
    const glows = P.map((p) => { const g = glowSprite(heat(p.w).getStyle(), 1); g.position.set(p.x, 0, 0); scene.add(g); return g; });

    const h0 = el(`<div class="h2">Eine Idee pro Szene.</div>`, '', { left: '150px', top: '110px' });
    const h1 = el(`<div class="h2">Jede Stufe ein Stück wärmer.</div>`, '', { left: '150px', top: '110px' });
    const names = P.map((p) => el(`<div class="name">${p.name}</div>`, 'pinned c'));
    const quote = el(`<div class="quote"><small>Ein Beispiel</small>„Zitate bekommen einen eigenen Beat und bleiben, bis geklickt wird.“</div>`, 'pinned c');

    const shots = [{ p: [0, 2, 26], t: [0, 0, 0] }, { p: [0, 1.6, 24], t: [-0.5, 0.4, 0] }, { p: [1.5, 1.2, 19], t: [1, -0.6, 0] }];
    const tmp = V3();

    return {
      scene, camera: cam,
      update(s) {
        camPath(cam, shots, [s.k(1, 0, 3, E.io3), s.k(2, 0, 2.2, E.io3)], s.time, 0.1);
        P.forEach((p, i) => {
          const on = s.k(1, 0.4 + i * 0.6, 1.4 + i * 0.6, E.o3);
          dots.set(i, p.x, 0, 0);
          dots.warm(i, 0.1 + on * (p.w - 0.1), 1);
          dots.alp[i] = s.k(0, 0, 1.4);
          glows[i].scale.setScalar(on * (1 + p.w * 3));
          glows[i].material.opacity = 0.3 + p.w * 0.4;
          show(names[i], on, { dy: 10 });
          pin(names[i], tmp.set(p.x, -0.9, 0), cam, { oy: 12 });
        });
        dots.commit();
        show(h0, s.k(0, 0, 1.4, E.o3) * (1 - s.k(1, 0, 0.8)), { dy: 24 });
        show(h1, s.k(1, 1, 2.2, E.o3), { dy: 24 });
        show(quote, s.k(2, 1.2, 2.4, E.o3), { dy: 12 });
        pin(quote, tmp.set(P[4].x, -0.9, 0), cam, { ox: -160, oy: 120 });
      },
    };
  },
};
