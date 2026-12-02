// Übergänge: GLSL-Funktion trans(uv) mischt Szene A (tA) und B (tB) mit Fortschritt p.
// dom(layerA, layerB, p) bewegt die Textebenen passend mit.

const fadeDom = (a, b, p) => { a.style.opacity = 1 - p; b.style.opacity = p; };

export const transitions = {
  fade: {
    dur: 0.9,
    glsl: `vec3 trans(vec2 uv){ return mix(texture2D(tA,uv).rgb, texture2D(tB,uv).rgb, smoothstep(0.,1.,p)); }`,
    dom: fadeDom,
  },
  // Wärme breitet sich von der Mitte aus, mit glühender Kante.
  heat: {
    dur: 1.6,
    glsl: `
      float h21(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
      vec3 trans(vec2 uv){
        vec2 q = uv - .5; q.x *= uAspect;
        float d = length(q) + (n2(uv*7.) - .5) * .12 + (n2(uv*23.) - .5) * .04;
        float r = p * 1.35 - .08;
        float m = smoothstep(r + .02, r - .02, d);
        float edge = exp(-pow((d - r) * 34., 2.)) * (1. - smoothstep(.8, 1., p));
        vec3 A = texture2D(tA, uv).rgb * (1. - .5 * p), B = texture2D(tB, uv).rgb;
        vec3 c = mix(A, B, m);
        return c + vec3(.94, .29, .12) * edge * .9;
      }`,
    dom: (a, b, p) => {
      a.style.opacity = Math.max(0, 1 - p * 2.2);
      b.style.opacity = Math.max(0, (p - 0.45) / 0.55);
    },
  },
  // Weiterschieben nach links, wie ein Kameraschwenk.
  push: {
    dur: 1.25,
    glsl: `vec3 trans(vec2 uv){
        float e = p;
        vec2 ua = uv + vec2(e * .35, 0.), ub = uv - vec2((1. - e) * .35, 0.);
        vec3 A = texture2D(tA, clamp(ua, 0., 1.)).rgb * (1. - e);
        vec3 B = texture2D(tB, clamp(ub, 0., 1.)).rgb * e;
        return A + B;
      }`,
    dom: (a, b, p) => {
      a.style.opacity = 1 - p; a.style.transform = `translateX(${-p * 260}px)`;
      b.style.opacity = p; b.style.transform = `translateX(${(1 - p) * 260}px)`;
    },
  },
};
