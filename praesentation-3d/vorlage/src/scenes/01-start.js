// 1 · Start: Musterbruch zum Einstieg. Ein Feld aus kalten Punkten, dann leuchtet einer.
// Beispielszene der Vorlage. Zeigt: Titel, Kamerafahrt, angehefteten Text, Text bleibt bis zum Klick.
import * as THREE from 'three';
import { C, E, camera, camPath, People, glowSprite, show, rng, V3 } from '../lib.js';

export default {
  id: 'start',
  title: 'Start',
  enterWith: 'fade',
  hud: [1, 2],
  // dur = Dauer der Animation in Sekunden (die Engine streckt sie mit TEMPO), hold = Pause im Autoplay
  beats: [{ dur: 2.4, hold: 5, delay: 0.3 }, { dur: 3.6, hold: 5 }],
  notes: [
    'Was der Sprecher bei Beat 1 sagt. Eine Notiz pro Beat.',
    'Was der Sprecher bei Beat 2 sagt.',
  ],
  create({ el, pin }) {
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(C.ink, 20, 70);
    const cam = camera(38);

    const r = rng(1);
    const N = 400;
    const dots = new People(N, { size: 0.8 });
    const seeds = Array.from({ length: N }, () => [(r() - 0.5) * 60, (r() - 0.5) * 6, -r() * 40, r() * 6]);
    scene.add(dots.points);
    const ONE = V3(6, 0.8, -4);
    const glow = glowSprite(C.flame, 0.1); glow.position.copy(ONE); scene.add(glow);

    // Text: einmal anlegen, im update nur ein- und ausblenden
    const title = el(`<div class="mono" style="margin-bottom:30px">Untertitel · Datum</div>
      <div class="h1" style="width:1250px">Eine Aussage, die hängen bleibt.</div>`, '', { left: '150px', top: '330px' });
    const h1 = el(`<div class="h2" style="width:1100px">Dann leuchtet <span class="flame">einer</span>.</div>`, '', { left: '150px', top: '110px' });
    const tag = el(`<div class="tag"><b>Ein Mensch</b><span class="sub">angeheftet an einen 3D-Punkt</span></div>`, 'pinned c');

    // Kamerastationen: Ziel nach links versetzt, damit das Motiv rechts steht und links Platz für Text bleibt
    const shots = [{ p: [0, 3, 22], t: [0, 1, 0] }, { p: [1, 2.4, 10], t: [3.5, 0.9, -4] }];

    return {
      scene, camera: cam,
      update(s) {
        const k1 = s.k(1, 0, 3.2, E.io3);
        camPath(cam, shots, [k1], s.time, 0.12);
        for (let i = 0; i < N; i++) {
          const [x, y, z, ph] = seeds[i];
          dots.set(i, x, y + Math.sin(s.time * 0.5 + ph) * 0.15, z); // s.time nur fürs Atmen
          dots.warm(i, 0.15, 0.6);
          dots.alp[i] = s.k(0, 0, 2);
        }
        dots.commit();
        const on = s.k(1, 1.2, 2.6, E.o3);
        glow.scale.setScalar(0.1 + on * 3);
        glow.material.opacity = on;

        // Alter Text geht zu Beginn des nächsten Beats, neuer kommt danach
        show(title, s.k(0, 0, 1.8, E.o3) * (1 - s.k(1, 0, 0.8)), { dy: 28 });
        show(h1, s.k(1, 1, 2.2, E.o3), { dy: 24 });
        show(tag, s.k(1, 2, 3, E.o3), { dy: 10 });
        pin(tag, ONE, cam, { oy: 110 }); // unter das Licht, nicht hinein
      },
    };
  },
};
