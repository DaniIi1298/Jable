// Dibuja las mascotas modeladas en Blender. Coloca los huesos con los mismos números de la pose
// que usa rig.mjs, y pinta con WebGL: contorno, dos tonos planos y nada de texturas ni librerías.
import { mezcla, limita, INCLINACION } from './pose.mjs';
import { alturas, alturasDino } from './rig.mjs';
const CT = Math.cos(INCLINACION), ST = Math.sin(INCLINACION);
const sum = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], res = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const esc = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], lon = (a) => Math.hypot(a[0], a[1], a[2]) || 1e-6;
const mix = (a, b, t) => sum(esc(a, 1 - t), esc(b, t)), por = (a, b) => [a[0] * b[0], a[1] * b[1], a[2] * b[2]];
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const giX = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c]; };
const giZ = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]]; };
const giY = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; };
/** Lleva el tramo a0-b0 (en reposo) al tramo a-b: gira, estira a lo largo y engorda `g`. */
function tramo(a0, b0, a, b, g) {
  const l0 = lon(res(b0, a0)), l = lon(res(b, a)), u = esc(res(b0, a0), 1 / l0), v = l > 0.01 ? esc(res(b, a), 1 / l) : u, eje = cruz(u, v), c = dot(u, v);
  const gira = (p) => sum(sum(p, cruz(eje, p)), esc(cruz(eje, cruz(eje, p)), 1 / Math.max(0.02, 1 + c)));
  return (p) => { const d = res(p, a0), t = dot(d, u); return sum(a, sum(esc(gira(res(d, esc(u, t))), g), esc(v, t / l0 * l))); };
}

/** Dobla una pata de dos tramos para que el pie llegue a donde pide la pose. `p` es el desplazamiento respecto al reposo. */
function pierna(F, H, n, s, p, del, K, holgura, patas, giro) {
  const a0 = H[`${n}1.${s}`][0], b0 = H[`${n}2.${s}`][0], c0 = H[`${n}3.${s}`][0], a = F.cuerpo(a0), kp = K.patas, vis = limita(patas.visible, 0, 1), dobla = patas.rodilla ?? 0;
  const l1 = lon(res(b0, a0)) * kp * holgura, l2 = lon(res(c0, b0)) * kp * holgura;
  let c = [c0[0] * K.cuerpo + p.x, c0[1] * kp + p.y, c0[2] * K.cuerpo + p.z], v = res(c, a), d = lon(v);
  const tope = (l1 + l2) * 0.998; if (d > tope) { c = sum(a, esc(v, tope / d)); v = res(c, a); d = tope; }
  d = Math.max(d, Math.abs(l1 - l2) + 0.5); const u = esc(v, 1 / lon(v));
  // La delantera dobla la muñeca hacia delante; la trasera, el talón hacia atrás
  // Sentado o tumbado, la rodilla va hacia arriba y se queda junto al cuerpo
  let k = [0, dobla * (del ? 0.4 : 3), (del ? 1 : -1) * (del ? 1 : 1 - dobla)]; k = res(k, esc(u, dot(u, k))); k = lon(k) > 0.05 ? esc(k, 1 / lon(k)) : [0, 1, 0];
  const x = (d * d + l1 * l1 - l2 * l2) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  let b = sum(a, sum(esc(u, x), esc(k, h)));
  const g = Math.sqrt(K.cuerpo) * vis; c = mix(a, c, vis); b = mix(a, b, vis);
  F[`${n}1.${s}`] = tramo(a0, b0, a, b, g); F[`${n}2.${s}`] = tramo(b0, c0, b, c, g);
  // El pie se queda plano en el suelo y acompaña a la pata al levantarse
  const e = res(c, b), e0 = res(c0, b0), an = (Math.atan2(-e[2], -e[1]) - Math.atan2(-e0[2], -e0[1])) * limita((c[1] - c0[1] * kp) / 6, 0, 1) * giro * (1 - dobla) - (del ? 0 : patas.punta ?? 0);
  F[`${n}3.${s}`] = (q) => sum(c, giX(esc(res(q, c0), g), an));
}
/** Ojos (se aplastan al cerrarse) alrededor de su centro. */
function ojosDe(F, H, P, cabeza) { for (const L of ['L', 'R']) { const j = H[`ojo.${L}`][0], ab = Math.max(0.09, P.ojo.abre); F[`ojo.${L}`] = (p) => cabeza(sum(j, por(res(p, j), [1, ab, ab < 0.5 ? 1.02 : 1]))); } return ['L', 'R'].map((L) => H[`ojo.${L}`][0]); }
/** La cola es una cadena: cada hueso se dobla un poco respecto al anterior. */
function colaDe(F, H, A, k, sube, gira, onda, suelo) {
  const C = Object.keys(H).filter((n) => /^cola\d/.test(n));
  C.forEach((h, i) => {
    const [o, fin] = H[h], antes = i ? F[C[i - 1]] : F.cuerpo, kk = i ? 1 : k, on = Math.sin(A.fase - i * 0.9) * A.onda * onda;
    const con = (a) => (p) => antes(sum(o, giY(giX(esc(res(p, o), kk), a), gira / C.length + on)));
    let a = sube / C.length;
    // Si la punta del tramo se metería en el suelo, se levanta lo justo para apoyarse en él
    if (suelo) { const min = mezcla(3.4, 1.4, (i + 1) / C.length) * k, alto = (x) => con(x)(fin)[1]; if (alto(a) < min) { let b = a + 1.6; if (alto(b) > min) for (let j = 0; j < 9; j++) { const m = (a + b) / 2; alto(m) < min ? (a = m) : (b = m); } a = b; } }
    F[h] = con(a);
  });
}

const enSuelo = (P) => !P.raiz.pitch && !P.raiz.roll && !P.raiz.y;
/** Función de cada hueso: lleva un punto del modelo en reposo a su sitio en el mundo. */
export const colocarHuesos = (H, P, E) => (({ ave: colocarAve, dino: colocarDino })[E.cuerpo] ?? colocarCuatro)(H, P, E);

function colocarCuatro(H, P, E) {
  const K = E.proporciones, bola = P.bola.n, { centro: cy, baja } = alturas(E), rb = E.medidas.bola * K.cuerpo, C0 = H.cuerpo[0], cy0 = E.medidas.pata + E.medidas.cuerpo[1] * 0.32;
  const yC = P.cuerpo.y - P.cuerpo.baja * baja, ini = (n) => H[n][0], fin = (n) => H[n][1];
  const mundo = (p) => { let q = giZ(giX([p[0], p[1] - cy, p[2]], P.raiz.pitch), P.raiz.roll); q[1] += cy + P.raiz.y; return giY(q, P.raiz.yaw); };
  const giroC = (d) => giX(giZ(d, P.cuerpo.roll), P.cuerpo.pitch * (1 - bola));
  const kc = E.medidas.cuerpo.map((v) => mezcla(K.cuerpo, rb / v * 0.86, bola)), O = [0, cy + yC, 0];
  const cuerpo = (p) => sum(O, giroC([p[0] * kc[0], (p[1] - cy0) * kc[1], p[2] * kc[2] - C0[2] * bola * kc[2]]));
  const F = { cuerpo };
  for (const [l, n, s, del] of [['pataDI', 'del', 'L', 1], ['pataDD', 'del', 'R', 1], ['pataTI', 'tras', 'L', 0], ['pataTD', 'tras', 'R', 0]]) pierna(F, H, n, s, P[l], del, K, 1.03 * (P.patas.estira ?? 1), P.patas, 0.8);

  const kh = K.cabeza * mezcla(1, 0.72, bola), X0 = ini('cabeza'), base = cuerpo(ini('cuello')), M = E.medidas;
  let hc = mix([P.cabeza.x, cy + yC + M.cab[0] * mezcla(1, kh, 0.4) + P.cabeza.y, X0[2] * K.cuerpo + P.cabeza.z], [0, cy + yC + rb * 0.12, rb * 0.46], bola);
  const max = Math.hypot(M.cab[0], M.cab[1] * 0.5) * 1.35 + 4, dv = res(hc, base), dl = lon(dv); if (dl > max) hc = sum(base, esc(dv, max / dl));
  // De perfil gira un poco la cara hacia quien mira, como en los dibujos animados
  const cara = -Math.sin(P.raiz.yaw) * 0.6 * limita(Math.cos(P.raiz.yaw) + 1, 0, 1) * (1 - bola) + P.cabeza.yaw;
  const giroH = (d) => giY(giX(giZ(d, P.cabeza.roll), P.cabeza.pitch), cara), cabeza = (p) => sum(hc, giroH(esc(res(p, X0), kh)));
  F.cabeza = cabeza; F.cuello = tramo(ini('cuello'), fin('cuello'), base, cabeza(fin('cuello')), Math.sqrt(kh * K.cuerpo));

  for (const [L, s] of [['L', 1], ['R', -1]]) {
    const o = ini(`oreja.${L}`), a = -s * (1 - P.orejas.alza) * 0.62 + P.orejas.aleteo * 0.4, atras = s * (1 - limita(P.orejas.alza, 0, 1)) * 0.3;
    F[`oreja.${L}`] = (p) => cabeza(sum(o, giY(giZ(esc(res(p, o), K.orejas * (1 - bola * 0.45)), a), atras)));
  }
  const ojos = ojosDe(F, H, P, cabeza), bo = ini('boca'), ab = P.boca.abre > 0.05 ? 0.25 + 0.75 * limita(P.boca.abre, 0, 1) : 0; F.boca = (p) => cabeza(sum(bo, por(res(p, bo), [ab ? 0.8 + ab * 0.2 : 0, ab, ab])));
  const A = P.cola, larga = H.cola3, rosca = E.rasgos.cola === 'rosca' ? 0.3 : 1; // la cola enroscada no se desenrolla
  colaDe(F, H, A, K.cola * (1 - bola * 0.72), (limita(A.alza - 0.5, -1.1, 0.6) * 1.55 + (larga ? (A.curva - 0.5) : 0)) * rosca, -A.lado * 0.9 * rosca, larga ? 1.4 : 2, enSuelo(P));
  return { F, mundo, cabeza: hc, ojos };
}

function colocarDino(H, P, E) {
  const K = E.proporciones, M = E.medidas, bola = P.bola.n, { centro: cy, baja } = alturasDino(E), rb = M.bola * K.cuerpo, C0 = H.cuerpo[0], cy0 = M.pata + M.cuerpo[1] * 0.42, yC = P.cuerpo.y - P.cuerpo.baja * baja;
  const mundo = (p) => { let q = giZ(giX([p[0], p[1] - cy, p[2]], P.raiz.pitch), P.raiz.roll); q[1] += cy + P.raiz.y; return giY(q, P.raiz.yaw); };
  const giroC = (d) => giX(giZ(d, P.cuerpo.roll), (P.cuerpo.pitch + 0.12) * (1 - bola)), kc = M.cuerpo.map((v) => mezcla(K.cuerpo, rb / v * 0.88, bola)), O = [0, cy + yC, 0];
  const cuerpo = (p) => sum(O, giroC([p[0] * kc[0], (p[1] - cy0) * kc[1], p[2] * kc[2] - C0[2] * bola * kc[2]])), F = { cuerpo };
  for (const [l, s] of [['pataI', 'L'], ['pataD', 'R']]) pierna(F, H, 'pata', s, P[l], 0, K, 1.04, P.patas, 0.9);
  // Bracitos
  const vis = 1 - limita((bola - 0.4) * 3, 0, 1);
  for (const [l, L, s] of [['brazoI', 'L', 1], ['brazoD', 'R', -1]]) {
    const A = P[l], a0 = H[`brazo1.${L}`][0], b0 = H[`brazo2.${L}`][0], c0 = H[`brazo2.${L}`][1], k = K.brazos * vis, a = cuerpo(a0);
    const b = sum(a, giroC(esc(sum(res(b0, a0), [s * A.abre * 2.4, A.alza * 2.4, 0]), k))), c = sum(b, giroC(esc(sum(res(c0, b0), [s * A.abre * 2.8, A.alza * 3.8, -A.alza * 1.3]), k)));
    F[`brazo1.${L}`] = tramo(a0, b0, a, b, Math.sqrt(K.brazos) * vis); F[`brazo2.${L}`] = tramo(b0, c0, b, c, Math.sqrt(K.brazos) * vis);
  }
  const kh = K.cabeza * (1 - bola * 0.34), X0 = H.cabeza[0], base = cuerpo(H.cuello[0]);
  let hc = mix([P.cabeza.x, cy + yC + M.cab[0] * mezcla(1, kh, 0.3) + P.cabeza.y, X0[2] * K.cuerpo + P.cabeza.z], [0, cy + yC + rb * 0.05, rb * 0.5], bola);
  const max = 25 * K.cuerpo, dv = res(hc, base), dl = lon(dv); if (dl > max) hc = sum(base, esc(dv, max / dl));
  const cara = -Math.sin(P.raiz.yaw) * 0.5 * limita(Math.cos(P.raiz.yaw) + 1, 0, 1) * (1 - bola) + P.cabeza.yaw;
  const cabeza = (p) => sum(hc, giY(giX(giZ(esc(res(p, X0), kh), P.cabeza.roll), P.cabeza.pitch), cara));
  F.cabeza = cabeza; F.cuello = tramo(H.cuello[0], H.cuello[1], base, cabeza(H.cuello[1]), Math.sqrt(kh * K.cuerpo));
  const j = H.mandibula[0], ab = limita(P.boca.abre, 0, 1) * (1 - bola); F.mandibula = (p) => cabeza(sum(j, giX(res(p, j), ab * 0.62)));
  const A = P.cola; colaDe(F, H, A, K.cola * (1 - bola * 0.72), (A.alza + 0.2) * 1.3 + (A.curva - 0.55) * 0.9, -A.lado * 1.0, 1.3, enSuelo(P));
  return { F, mundo, cabeza: hc, ojos: ojosDe(F, H, P, cabeza) };
}

function colocarAve(H, P, E) {
  const K = E.proporciones, bola = P.bola.n, mas = 27 * K.patas - 27, pv = P.raiz.pivote + mas, O = [0, 32 + mas, 0];
  const mundo = (p) => { let q = giZ(giX([p[0], p[1] - pv, p[2]], P.raiz.pitch), P.raiz.roll); q[1] += pv + P.raiz.y; return giY(q, P.raiz.yaw); };
  const giroC = (d) => giX(giZ(d, P.cuerpo.roll), P.cuerpo.pitch * (1 - bola)), kc = [9.4, 8, 16].map((r) => mezcla(K.cuerpo, 12.6 * K.cuerpo / r, bola));
  // El modelo está hecho nivelado; el giro es alrededor de las caderas
  const cuerpo = (p) => sum(sum(O, [0, P.cuerpo.y, 0]), giroC([p[0] * kc[0], (p[1] - 33) * kc[1] + 1, p[2] * kc[2]])), F = { cuerpo };
  for (const [l, L, s] of [['pataI', 'L', 1], ['pataD', 'R', -1]]) pierna(F, H, 'pata', L, { x: P[l].x - s * 4.6 * K.cuerpo, y: P[l].y, z: P[l].z - K.cuerpo }, 0, K, 1.04, P.patas, 0.7);
  // Cuello: una curva repartida en cuatro huesos
  const suma = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], X0 = H.cabeza[0], kh = K.cabeza * mezcla(1, 0.8, bola), bc = cuerpo(H.cuello1[0]), alc = 33 * K.cuello;
  let hc = [P.cabeza.x, 35.5 + mas + (P.cabeza.y - 35.5) * (P.cabeza.y > 35.5 ? K.cuello : 1), P.cabeza.z]; const dv = res(hc, bc), dl = lon(dv); if (dl > alc) hc = sum(bc, esc(dv, alc / dl));
  const giroH = (d) => giY(giX(giZ(d, P.cabeza.roll), P.cabeza.pitch), P.cabeza.yaw), cabeza = (p) => sum(hc, giroH(esc(res(p, X0), kh)));
  const nuca = cabeza(H.cuello4[1]), tenso = limita(dl / alc, 0.3, 1) * (1 - bola), c1 = suma(bc, [0, 9 * tenso, 6]), c2 = suma(nuca, [0, -11 * tenso, -5 * (1.3 - tenso)]);
  const en = (t) => { const q = 1 - t; return [0, 1, 2].map((k) => q * q * q * bc[k] + 3 * q * q * t * c1[k] + 3 * q * t * t * c2[k] + t * t * t * nuca[k]); };
  for (let i = 0; i < 4; i++) { const n = `cuello${i + 1}`; F[n] = tramo(H[n][0], H[n][1], en(i / 4), en((i + 1) / 4), 1 + P.gala.n * 0.35); }
  F.cabeza = cabeza;
  const gira = (o, a, k = 1) => (p) => cabeza(sum(o, giX(esc(res(p, o), k), a))), pa = P.pico.abre; F.pico = gira(H.pico[0], -pa * 0.28); F.barbilla = gira(H.barbilla[0], pa * 0.42); F.cresta = gira(H.cresta[0], (P.cresta.alza - 0.25) * 1.15, K.cresta);
  // Cola en abanico
  const o = H.abanico[0], f = P.cola.abanico, kq = K.cola * (1 - bola * 0.7); F.abanico = (p) => { const d = res(p, o); return cuerpo(sum(o, giX([d[0] * (1 + f * 1.5) * kq, d[1] * kq, d[2] * kq], P.cola.pitch * 1.0))); };
  // Alas: la plegada encoge mientras la abierta se despliega
  for (const [l, L, s] of [['alaI', 'L', 1], ['alaD', 'R', -1]]) {
    const { abre, sube } = P[l], a = H[`plegada.${L}`][0], k = abre > 0.97 ? 0 : (1 - abre) * 0.97 + 0.03; F[`plegada.${L}`] = (p) => cuerpo(sum(a, esc(res(p, a), k)));
    const r = [H[`abierta1.${L}`][0], H[`abierta1.${L}`][1], H[`abierta2.${L}`][1]], g = abre > 0.04 ? Math.min(1, abre * 1.6) : 0, W = 37 * abre;
    const q = [0, 0.5, 1].map((u, i) => cuerpo([s * (7 + Math.cos(sube * 0.85) * W * u), r[0][1] + Math.sin(sube * (0.75 + u * 0.35)) * W * u, mezcla(r[0][2], r[i][2], abre)]));
    F[`abierta1.${L}`] = g ? tramo(r[0], r[1], q[0], q[1], g) : () => q[0]; F[`abierta2.${L}`] = g ? tramo(r[1], r[2], q[1], q[2], g) : () => q[0];
  }
  const ga = H.galas[0], gn = P.gala.n > 0.03 ? P.gala.n : 0; F.galas = (p) => sum(bc, giroC(esc(res(p, ga), gn)));
  return { F, mundo, cabeza: hc, ojos: ojosDe(F, H, P, cabeza) };
}

const VS = `#version 300 es
layout(location=0) in vec3 pos; layout(location=1) in vec3 nor; layout(location=2) in uvec4 hue; layout(location=3) in vec4 pes; layout(location=4) in uvec2 col;
uniform vec4 huesos[HUESOS]; uniform vec4 vista; uniform vec2 borde; uniform vec2 incl; uniform float paso; flat out uint vCol; out vec3 vNor;
void main() {
  vec3 p = pos * paso, q = vec3(0), n = vec3(0);
  for (int i = 0; i < 4; i++) { int h = int(hue[i]) * 3; vec4 a = huesos[h], b = huesos[h + 1], c = huesos[h + 2]; q += pes[i] * vec3(dot(a, vec4(p, 1)), dot(b, vec4(p, 1)), dot(c, vec4(p, 1))); n += pes[i] * vec3(dot(a.xyz, nor), dot(b.xyz, nor), dot(c.xyz, nor)); }
  n = length(n) > 1e-5 ? normalize(n) : vec3(0, 1, 0); vNor = n; vCol = col.x;
  float con = float(col.y) / 255.;
  vec2 s = vec2(q.x, q.y * incl.x - q.z * incl.y), m = vec2(n.x, n.y * incl.x - n.z * incl.y);
  s += m / max(length(m), .25) * borde.x * con;
  if (borde.x > 0. && con == 0.) s = vec2(1e5);
  gl_Position = vec4(s * vista.xy + vista.zw, borde.y - (q.z * incl.x + q.y * incl.y) / 160., 1);
}`;
const FS = `#version 300 es
precision highp float; flat in uint vCol; in vec3 vNor; uniform vec3 colores[COLORES]; uniform vec4 plano; uniform float luz; uniform uint fijos; out vec4 sale;
void main() {
  if (plano.a > 0.) { sale = plano; return; }
  vec3 c = colores[vCol]; float d = dot(normalize(vNor), vec3(-.41, .70, .585)), f = fwidth(d) * .7 + .004;
  float s = (fijos >> vCol & 1u) == 1u ? 1. : mix(1., smoothstep(-f, f, d + .02), luz);
  sale = vec4(c * mix(vec3(.84, .77, .75), vec3(1), s), 1);
}`;
const FIJOS = ['ojo', 'iris', 'brillo', 'boca', 'garganta', 'lengua', 'dientes'];
const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;

/** Un lienzo WebGL aparte que se copia sobre el normal, así sombra y efectos siguen siendo los de siempre. */
class Pintor {
  constructor(datos) {
    this.d = datos; this.nombres = Object.keys(datos.huesos); this.lienzo = document.createElement('canvas'); this.mal = false;
    this.lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.mal = true; });
    this.lienzo.addEventListener('webglcontextrestored', () => { this.preparar(); this.mal = false; });
    this.gl = this.lienzo.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!this.gl) throw new Error('WebGL no disponible'); this.preparar();
  }
  preparar() {
    const g = this.gl, d = this.d, p = this.p = g.createProgram();
    for (const [t, s] of [[g.VERTEX_SHADER, VS.replace('HUESOS', this.nombres.length * 3)], [g.FRAGMENT_SHADER, FS.replace('COLORES', d.materiales.length)]]) { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); g.attachShader(p, x); }
    g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS) && !g.isContextLost()) throw new Error('No se pudo preparar el modelo: ' + g.getProgramInfoLog(p));
    g.useProgram(p); this.u = Object.fromEntries(['huesos', 'vista', 'borde', 'incl', 'paso', 'colores', 'plano', 'luz', 'fijos'].map((n) => [n, g.getUniformLocation(p, n)]));
    const mete = (i, s, n, t, norma) => { g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, bytes(s), g.STATIC_DRAW); g.enableVertexAttribArray(i); norma === null ? g.vertexAttribIPointer(i, n, t, 0, 0) : g.vertexAttribPointer(i, n, t, norma, 0, 0); };
    mete(0, d.pos, 3, g.SHORT, false); mete(1, d.nor, 3, g.BYTE, true); mete(2, d.hue, 4, g.UNSIGNED_BYTE, null); mete(3, d.pes, 4, g.UNSIGNED_BYTE, true); mete(4, d.col, 2, g.UNSIGNED_BYTE, null);
    const t = bytes(d.tri); this.n = t.byteLength / 2; g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, t, g.STATIC_DRAW);
    g.uniform1f(this.u.paso, d.paso); g.uniform2f(this.u.incl, CT, ST); g.uniform1ui(this.u.fijos, d.materiales.reduce((a, m, i) => a | (FIJOS.includes(m) ? 1 << i : 0), 0) >>> 0);
    g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); this.colorDe = null;
  }
  pintar(ctx, F, mundo, op, cerrados, libre) {
    const g = this.gl, u = this.u, m = ctx.getTransform(), k = m.a, C = op.especie.colores;
    // Caja en píxeles enteros para que la copia no emborrone
    const x0 = Math.floor(m.e - 78 * k), y0 = Math.floor(m.f - 128 * k), w = Math.ceil(156 * k) + 1, h = Math.ceil(168 * k) + 1;
    if (this.lienzo.width !== w || this.lienzo.height !== h) { this.lienzo.width = w; this.lienzo.height = h; } g.viewport(0, 0, w, h);
    g.uniform4f(u.vista, 2 * k / w, 2 * k / h, 2 * (m.e - x0) / w - 1, 1 - 2 * (m.f - y0) / h);
    const B = this.B ??= new Float32Array(this.nombres.length * 12);
    this.nombres.forEach((n, i) => { const f = (p) => mundo(F[n](p)), o = f([0, 0, 0]), e = [f([1, 0, 0]), f([0, 1, 0]), f([0, 0, 1])]; for (let r = 0; r < 3; r++) { for (let c = 0; c < 3; c++) B[i * 12 + r * 4 + c] = e[c][r] - o[r]; B[i * 12 + r * 4 + 3] = o[r]; } });
    g.uniform4fv(u.huesos, B);
    // Con los ojos cerrados queda una línea oscura, sin brillos
    if (this.colorDe !== C || this.cerrados !== cerrados) { this.colorDe = C; this.cerrados = cerrados; g.uniform3fv(u.colores, this.d.materiales.flatMap((n) => rgb(cerrados && OJO.includes(n) ? C.parpado ?? C.pupila : colorDe(n, C)))); }
    g.uniform1f(u.luz, op.sombreado !== false ? 1 : 0); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    const pasa = (color, ancho, z) => { g.uniform4f(u.plano, ...(color ? [...rgb(color), 1] : [0, 0, 0, 0])); g.uniform2f(u.borde, ancho, z); g.drawElements(g.TRIANGLES, this.n, g.UNSIGNED_SHORT, 0); };
    if (op.contorno) { g.depthMask(false); pasa(op.contorno, TINTA + (op.grosor ?? 2.2) * 0.75, 0); g.depthMask(true); }
    g.enable(g.CULL_FACE); g.cullFace(g.FRONT); pasa(C.borde, Math.max(TINTA, 0.9 / k), 0.004); g.cullFace(g.BACK); pasa(null, 0, 0); g.disable(g.CULL_FACE);
    ctx.save(); if (libre) { libre(ctx); ctx.imageSmoothingQuality = 'high'; ctx.transform(1 / k, 0, 0, 1 / k, -m.e / k, -m.f / k); } else ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(this.lienzo, x0, y0); ctx.restore();
  }
}
const TINTA = 0.55; // grosor de la línea oscura
// Qué color de la mascota usa cada material de Blender cuando no se llaman igual
const MATERIAL = { manchas: 'oscuro', cuernos: 'detalle', iris: 'ojo', ojo: 'pupila' };
const OJO = ['ojo', 'iris', 'brillo'];
const FIJO = { brillo: '#ffffff', boca: '#4a2820', garganta: '#5a1f24', lengua: '#e98a8a', dientes: '#fffdf4' };

/** Color de un material de Blender según los colores de la mascota. */
export const colorDe = (n, C) => C[MATERIAL[n] ?? n] ?? FIJO[n] ?? C.borde;

const listos = new Map();
/** Pintor de un modelo, o null mientras carga o si este equipo no tiene WebGL. */
export function pintor(nombre) {
  if (!listos.has(nombre)) { listos.set(nombre, null); import(`../mascotas/mallas/${nombre}.mjs`).then((m) => listos.set(nombre, new Pintor(m.default))).catch((e) => { listos.set(nombre, false); console.error(e); }); }
  const p = listos.get(nombre); return p && !p.mal ? p : p === false ? false : null;
}
