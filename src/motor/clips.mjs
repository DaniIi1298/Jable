// Cada clip es una función (tiempo, contexto) -> pose.
import { reposo, aplicar, limita, mezcla, suave, mezclarPoses } from './pose.mjs';
export { reposo };
const { sin, cos, PI, max, abs } = Math, TAU = PI * 2;
const tramo = (t, a, b) => suave((t - a) / (b - a));
const pulso = (t, a, b) => { const q = limita((t - a) / (b - a), 0, 1); return sin(q * PI); };
export const parpadeo = (t) => { const q = t % 3.7; return q < 0.15 ? 1 - sin(q / 0.15 * PI) : 1; };

export function quieta(t) {
  const r = sin(t * 2);
  const mira = sin(t * 0.6) * 0.25;
  return aplicar(reposo(), { cuerpo: { y: r * 0.35 }, cabeza: { y: 61 + r * 0.5, z: 21, yaw: mira, roll: sin(t * 0.45) * 0.06 }, ojo: { abre: parpadeo(t) }, cola: { pitch: 0.12 + r * 0.03 } });
}

/** fase: ciclos completos; v: 0 paseo … 1 carrera */
export function marcha(fase, v, t) {
  const p = reposo(), Z = zancada(v), apoyo = mezcla(0.62, 0.36, v), alto = mezcla(6.5, 11, v);
  for (const [l, o, x] of [['pataI', 0, 3.6], ['pataD', 0.5, -3.6]]) {
    const f = ((fase + o) % 1 + 1) % 1, R = Z * apoyo / 2;
    if (f < apoyo) p[l] = { x, y: 0, z: mezcla(R, -R, f / apoyo) };
    else { const q = (f - apoyo) / (1 - apoyo); p[l] = { x, y: sin(q * PI) * alto, z: mezcla(-R, R, suave(q)) }; }
  }
  const dos = fase * 2 * TAU, c = ((fase * 2) % 1 + 1) % 1;
  // Cabeceo de ave: se queda fija mientras el cuerpo avanza y luego da el tirón
  const bob = c < 0.7 ? mezcla(3, -3, c / 0.7) : mezcla(-3, 3, suave((c - 0.7) / 0.3));
  return aplicar(p, {
    cuerpo: { y: -1.5 - v * 2.5 + cos(dos) * mezcla(0.7, 1.8, v), pitch: mezcla(-0.06, 0.12, v), roll: sin(fase * TAU) * 0.05 },
    cabeza: { y: mezcla(60, 52, v), z: mezcla(22, 33, v) + bob * (1 - v * 0.6), pitch: 0.03 },
    cola: { pitch: 0.12 - v * 0.1 }, cresta: { alza: 0.2 - v * 0.15 }, ojo: { abre: parpadeo(t) }, fx: { polvo: max(0, v - 0.55) * 2, fase: t },
  });
}
export const vuela = true; // de lejos va por el aire: ahí no puede derrapar
/** Frena con las patas por delante y las alas medio abiertas para no caerse. */
export function frenazo(t, f) {
  const z = sin(t * 34);
  return aplicar(reposo(), { cuerpo: { y: -5 * f, pitch: -0.12 - 0.26 * f }, cabeza: { y: 61 - 9 * f, z: 21 - 8 * f, pitch: 0.12 * f }, pataI: { x: 5, z: 1 + 15 * f }, pataD: { x: -5, z: 1 + 9 * f }, alaI: { abre: 0.62 * f, sube: 0.35 + z * 0.35 }, alaD: { abre: 0.62 * f, sube: 0.35 - z * 0.35 }, cola: { abanico: 0.8 * f, pitch: 0.12 - 0.3 * f }, cresta: { alza: 0.25 + 0.75 * f }, pico: { abre: 0.6 * f } });
}
export const zancada = (v) => mezcla(25, 58, v);

export function vuelo(t, altura) {
  const f = t * TAU * 3.4, a = sin(f);
  return aplicar(reposo(), {
    raiz: { y: altura - a * 3 }, cuerpo: { pitch: 0.06 }, cabeza: { y: 47, z: 37, pitch: -0.02 },
    pataI: { x: 3, y: 17, z: -22 }, pataD: { x: -3, y: 17, z: -22 },
    alaI: { abre: 1, sube: 0.15 + a * 0.75 }, alaD: { abre: 1, sube: 0.15 + a * 0.75 }, cola: { pitch: 0, abanico: 0.5 }, cresta: { alza: 0 },
  });
}
export function sentada(t, E) {
  // Echada como una gallina: la barriga en el suelo y solo asoman los dedos
  const r = sin(t * 1.7);
  return aplicar(reposo(), { cuerpo: { y: -23.2 + r * 0.3, pitch: -0.07 }, cabeza: { y: 37 + r * 0.6, z: 18.5, yaw: sin(t * 0.5) * 0.35 }, patas: { rodilla: 1 }, pataI: { x: 3.6, z: 7 }, pataD: { x: -3.6, z: 7 }, ojo: { abre: 0.8 * parpadeo(t) }, cresta: { alza: 0.1 }, cola: { pitch: 0.18 } });
}
export function dormida(t, E) {
  // Cuello recogido y pico apoyado en el pecho
  const r = sin(t * 1.5);
  return aplicar(reposo(), { cuerpo: { y: -23.4 + r * 0.55, pitch: -0.03 }, cabeza: { x: 0.8, y: 22.5 + r * 0.6, z: 13.5, yaw: 0.25, pitch: 0.42, roll: 0.1 }, patas: { rodilla: 1 }, pataI: { x: 3.6, z: 6 }, pataD: { x: -3.6, z: 6 }, ojo: { abre: 0 }, cresta: { alza: 0 }, cola: { pitch: 0.1 }, fx: { zzz: 1, fase: t } });
}
export function carga(t) {
  const a = t * 3.2;
  return aplicar(reposo(), { cabeza: { x: sin(a) * 4, y: 58 + sin(t * 2), z: 20 + cos(a) * 2, yaw: sin(a) * 0.6, pitch: -0.45, roll: sin(a) * 0.2 }, cuerpo: { pitch: -0.16 }, cresta: { alza: 0.7 }, ojo: { abre: parpadeo(t) }, fx: { carga: 1, fase: t } });
}
export function bola(angulo, t) {
  return aplicar(reposo(), {
    raiz: { pitch: angulo, y: -18.5, pivote: 32 }, cuerpo: { pitch: 0, y: 0 }, bola: { n: 1 }, patas: { visible: 0 },
    cabeza: { y: 30, z: 11.5, x: 0, pitch: 1.25, roll: 0 }, ojo: { abre: 0 }, cresta: { alza: 0 }, fx: { fase: t },
  });
}

// ---- Acciones con principio y fin ----
// Las "parciales" se suman a lo que esté haciendo el cuerpo; las demás mandan sobre todo él.
// ---- Lo que hace por su cuenta ----
const sosten = (t, dur, e = 0.3) => tramo(t, 0, e) * (1 - tramo(t, dur - e, dur));
const PROPIAS = {
  /** Se arregla las plumas del ala con el pico. */
  acicalarse: { dur: 3.4, pose(t, b) {
    const a = sosten(t, 3.4, 0.5), n = sin(t * 15) * a, y = b.cuerpo.y; b.cabeza = { x: mezcla(b.cabeza.x, 12.5 + n * 0.5, a), y: mezcla(b.cabeza.y, 45 + y + n * 1.1, a), z: mezcla(b.cabeza.z, 7 - n * 0.6, a), yaw: mezcla(b.cabeza.yaw, 2.5, a), pitch: mezcla(b.cabeza.pitch, 0.6, a), roll: mezcla(b.cabeza.roll, 0, a) };
    b.alaI = { abre: a * 0.14, sube: 0.2 }; b.ojo.abre = mezcla(b.ojo.abre, 0.4, a); b.pico.abre = max(0, n) * 0.35; b.cuerpo.roll += a * 0.05; b.cresta.alza = mezcla(b.cresta.alza, 0.05, a); return b; } },
  /** Estira a la vez un ala y la pata de ese lado. */
  estirarse: { dur: 3, pose(t, b) {
    const a = tramo(t, 0, 0.7) * (1 - tramo(t, 2.2, 3)), z = sin(t * 38) * a * 0.03; b.alaI = { abre: a * 0.8, sube: -0.25 + z }; b.pataI = { x: b.pataI.x + a * 1.5, y: b.pataI.y + a * 5, z: b.pataI.z - a * 15 }; b.cuerpo.pitch += a * 0.06; b.cuerpo.roll += a * 0.1; b.cabeza.y -= a * 3; b.cabeza.z += a * 5; b.cabeza.yaw *= 1 - a; b.ojo.abre *= 1 - a * 0.85; b.cola.abanico = a * 0.7; b.pico.abre = pulso(t, 0.7, 1.7) * 0.7; return b; } },
  mirar: { dur: 3.4, pose(t, b) { // a golpecitos, como las aves
    const y = tramo(t, 0.1, 0.22) * 0.8 - tramo(t, 0.9, 1.05) * 1.5 + tramo(t, 1.6, 1.72) * 0.35 + tramo(t, 2.4, 2.55) * 0.35, a = sosten(t, 3.4, 0.2), l = tramo(t, 1.6, 1.72) * (1 - tramo(t, 2.4, 2.55)); b.cabeza.yaw = mezcla(b.cabeza.yaw, y, a); b.cabeza.roll = mezcla(b.cabeza.roll, l * 0.45, a); b.cabeza.y += a * 3; b.cresta.alza = mezcla(b.cresta.alza, 0.8, a); return b; } },
  /** Picotea algo del suelo. */
  picotear: { dur: 2.8, pose(t, b) {
    const a = sosten(t, 2.8, 0.45), p = pulso(t, 0.6, 0.85) + pulso(t, 1.05, 1.3) + pulso(t, 1.7, 1.95); return mezclarPoses(b, aplicar(quieta(t), { cuerpo: { pitch: 0.34, y: -3 }, cabeza: { x: sin(t * 1.8) * 3, y: 17 - p * 7, z: 29 + p * 1.5, yaw: sin(t * 1.8) * 0.2, pitch: 0.7, roll: 0 }, pico: { abre: p * 0.4 }, cola: { pitch: 0.3 }, cresta: { alza: 0.1 } }), a); } },
  /** Dormida, cabecea y ahueca un poco las alas. */
  sonar: { dur: 2.2, pose(t, b) {
    const a = pulso(t, 0, 2.2), z = sin(t * 23) * pulso(t, 0.5, 1.6); b.cabeza.y -= pulso(t, 0.1, 1) * 2 - pulso(t, 1, 1.4) * 1.2; b.cabeza.roll += a * 0.12; b.alaI = { abre: a * 0.07, sube: 0.2 + z * 0.15 }; b.alaD = { abre: a * 0.07, sube: 0.2 - z * 0.15 }; b.cola.abanico += a * 0.25; b.cresta.alza += a * 0.3; b.cuerpo.roll += z * 0.03; return b; } },
  ahuecarse: { dur: 1.5, pose(t, b) { // eriza las plumas y se sacude
    const a = pulso(t, 0, 1.5), s = sin(t * 44) * pulso(t, 0.25, 1.25); b.gala.n = 0; b.cuerpo.roll += s * 0.13; b.cabeza.roll += s * 0.35; b.cabeza.yaw *= 1 - a; b.alaI = { abre: a * 0.16, sube: 0.3 + s * 0.3 }; b.alaD = { abre: a * 0.16, sube: 0.3 - s * 0.3 }; b.cola.abanico = a * 0.8; b.cresta.alza = mezcla(b.cresta.alza, 1, a); b.ojo.abre *= 1 - a * 0.7; return b; } },
};
export const PROPIOS = (_E, sentado) => (sentado ? ['mirar', 'acicalarse', 'ahuecarse'] : ['mirar', 'acicalarse', 'estirarse', 'picotear', 'ahuecarse']);
/** Se deja acariciar: encoge el cuello, cierra los ojos y ahueca la cola. */
export function mimar(b, m, t, l, est) {
  const z = sin(t * 3.2); b.ojo.abre *= 1 - m; b.cabeza.roll += m * (l * 0.22 + z * 0.08); b.cresta.alza = mezcla(b.cresta.alza, 0.75 + z * 0.2, m);
  if (est !== 'dormida') { b.cabeza.y -= m * (est === 'sentada' ? 3 : 6) - m * z; b.cabeza.z -= m * 2.5; b.cabeza.yaw = mezcla(b.cabeza.yaw, l * 0.2, m * 0.7); b.cabeza.pitch = mezcla(b.cabeza.pitch, -0.12, m); b.cola.abanico = Math.max(b.cola.abanico, m * 0.5); b.cuerpo.roll += m * z * 0.03; }
  b.fx.amor = m; b.fx.fase = t; return b;
}

// ---- Cuando la coges, la lanzas o se da un golpe ----
/** Colgada del lomo: patas largas a su aire, cuello bailón y aleteos si la zarandeas. */
export function colgada(t, s) {
  const v = s.v, l = limita(s.va / 9, -1, 1), w = t * (6 + v * 13), a = sin(w), f = sin(t * (14 + v * 16)), ab = 0.16 + v * 0.75;
  return aplicar(reposo(), { cuerpo: { pitch: -0.32 }, cabeza: { x: -l * 9, y: 60 - v * 5, z: 15, roll: -l * 0.45, pitch: 0.08, yaw: sin(t * 1.6) * 0.35 * (1 - v) }, patas: { punta: 0.55 }, pataI: { x: 4 - l * 6, y: 1.5 + max(0, a) * 7, z: 4 + a * 9 }, pataD: { x: -4 - l * 6, y: 1.5 + max(0, -a) * 7, z: 4 - a * 9 }, alaI: { abre: ab, sube: 0.2 + f * 0.7 }, alaD: { abre: ab, sube: 0.2 + f * 0.7 }, cola: { abanico: 0.3 + v * 0.6, pitch: -0.15 }, cresta: { alza: 0.5 + v * 0.5 }, pico: { abre: 0.15 + v * 0.8 } });
}
export function lanzada(t) {
  const f = sin(t * 33), w = sin(t * 21);
  return aplicar(reposo(), { cuerpo: { pitch: -0.15 }, cabeza: { x: w * 5, y: 57, z: 18, roll: w * 0.35, pitch: -0.1 }, patas: { punta: 0.4 }, pataI: { x: 9, y: 6 + w * 5, z: 9 }, pataD: { x: -9, y: 6 - w * 5, z: -5 }, alaI: { abre: 1, sube: 0.2 + f * 0.95 }, alaD: { abre: 1, sube: 0.2 - f * 0.95 }, cola: { abanico: 1 }, cresta: { alza: 1 }, pico: { abre: 1 } });
}
export function mareada(t) {
  const z = sin(t * 9) * (1 - tramo(t, 0.9, 1.6));
  return aplicar(reposo(), { cabeza: { x: 3, y: 53 + sin(t * 5) * 2, z: 23, roll: sin(t * 6) * 0.35 }, pataI: { x: 4.6, y: 7 + z * 3, z: 9 + z * 6 }, pataD: { x: -4.6, y: 6 - z * 3, z: 3 - z * 6 }, alaI: { abre: 0.55, sube: -0.1 }, alaD: { abre: 0.5, sube: 0 }, ojo: { mareo: 1 }, pico: { abre: 0.55 }, cresta: { alza: 0.8 }, cola: { abanico: 0.6 }, fx: { estrellas: tramo(t, 0, 0.2), fase: t } });
}
export const BASURA = () => ['vendaval'];

export const ACCIONES = {
  ...PROPIAS,
  picotazo: { dur: 0.38, parcial: true, pose(t, base, ctx) {
    const atras = pulso(t, 0, 0.12) * 0.7, dar = pulso(t, 0.07, 0.34), h = base.cabeza, m = ctx.mira ?? { y: 20, z: 34 };
    h.y = mezcla(h.y + atras * 3, m.y, dar); h.z = mezcla(h.z - atras * 7, m.z, dar); h.pitch = mezcla(h.pitch, ctx.mira ? 0.3 : 0.9, dar); h.yaw *= 1 - dar;
    base.cuerpo.pitch += dar * 0.2; base.ojo.abre = 1; base.cresta.alza = 0.6 * dar + 0.2; return base; } },
  aletazo: { dur: 0.62, parcial: true, pose(t, base) {
    const a = pulso(t, 0, 0.62), s = sin(t / 0.62 * TAU * 2) * 0.9 + 0.35;
    base.alaI = { abre: a, sube: s }; base.alaD = { abre: a, sube: s }; base.cuerpo.pitch -= a * 0.18; base.cuerpo.y += a * 1.5; base.cabeza.y += a * 2; base.cola.abanico = a; base.cresta.alza = a; base.pico.abre = a * 0.6; base.ojo.abre = 1; return base; } },
  salto: { dur: 0.85, pose(t) {
    const q = limita((t - 0.14) / 0.52, 0, 1), h = 4 * q * (1 - q), ag = pulso(t, 0, 0.16) + pulso(t, 0.64, 0.85) * 0.8, ab = pulso(t, 0.1, 0.72);
    return aplicar(reposo(), { raiz: { y: h * 34 }, cuerpo: { y: -ag * 9, pitch: -0.15 }, cabeza: { y: 61 - ag * 9, z: 20, pitch: -0.2 }, pataI: { y: h * 7, z: 1 - h * 7 }, pataD: { y: h * 5, z: 1 - h * 10 }, alaI: { abre: ab, sube: 0.3 + sin(t * 26) * 0.7 }, alaD: { abre: ab, sube: 0.3 + sin(t * 26) * 0.7 }, cola: { abanico: ab }, cresta: { alza: 1 }, pico: { abre: ab * 0.5 } }); } },
  canto: { dur: 1.15, parcial: true, pose(t, base) {
    const a = tramo(t, 0, 0.18) * (1 - tramo(t, 0.9, 1.15)), v = abs(sin(t * 9));
    base.cabeza.y = mezcla(base.cabeza.y, base.cabeza.y + 3, a); base.cabeza.pitch = mezcla(base.cabeza.pitch, -0.35, a); base.pico.abre = a * (0.4 + 0.6 * v); base.cresta.alza = mezcla(base.cresta.alza, 1, a); base.fx.canto = a; base.fx.fase = t; base.ojo.abre = 1 - a * 0.5; return base; } },
  cortejo: { dur: 3.6, pose(t) {
    const a = tramo(t, 0, 0.5) * (1 - tramo(t, 3.1, 3.6)), g = tramo(t, 0.35, 3.25), tr = marcha(t * 3.1, 0.25, t);
    return aplicar(tr, { raiz: { yaw: g * TAU * 2 }, gala: { n: a }, cabeza: { y: mezcla(60, 49, a), z: mezcla(21, 9, a), pitch: -0.1 * a }, cuerpo: { pitch: -0.12 * a, y: -2 + abs(sin(t * 19)) * 1.4 * a }, cola: { abanico: a, pitch: 0.7 * a }, alaI: { abre: 0.18 * a, sube: -0.7 }, alaD: { abre: 0.18 * a, sube: -0.7 }, ojo: { abre: 1 - a * 0.4 }, cresta: { alza: a }, fx: { polvo: a * 0.8, fase: t } }); } },
  caida: { dur: 4, pose(t) {
    const g = 1 - Math.pow(1 - limita(t / 1.05, 0, 1), 2), cae = tramo(t, 0.95, 1.35), lev = tramo(t, 3.1, 3.75), k = cae * (1 - lev), bota = pulso(t, 1.35, 1.6) * 3, p = pulso(t, 1.35, 3.1), z = sin(t * 11);
    return aplicar(reposo(), { raiz: { yaw: g * TAU * 2 + sin(t * 5) * 0.12 * (1 - k), roll: k * 2.55, y: -k * 17 + bota, pivote: 30 }, cabeza: { x: k * 5, y: mezcla(60, 52, k), z: mezcla(19, 23, k), roll: sin(t * 8) * 0.3 * (1 - k), pitch: -0.1 }, pataI: { x: 4.6, y: k * (7 + z * 3 * p), z: k * (9 + z * 6 * p) }, pataD: { x: -4.6, y: k * (6 - z * 3 * p), z: k * (3 - z * 6 * p) }, alaI: { abre: 0.6 * k, sube: -0.1 }, alaD: { abre: 0.5 * k, sube: 0 }, ojo: { mareo: t > 0.3 && t < 3.5 ? 1 : 0 }, pico: { abre: 0.5 * k }, cresta: { alza: 0.8 }, cola: { abanico: k * 0.6 }, fx: { estrellas: k, fase: t } }); } },
  /** Vaciar la papelera: le quita la tapa de un picotazo y la vacía a aletazos. */
  vendaval: { dur: 2.9, golpe: 0.5, efecto: 'sopla', lejos: 47, mueve: (t) => 6 * tramo(t, 0.1, 0.42) - 9 * tramo(t, 0.55, 0.85) + 3 * tramo(t, 2.4, 2.8), pose(t) {
    const p = pulso(t, 0.18, 0.72), a = tramo(t, 0.6, 0.85) * (1 - tramo(t, 1.95, 2.2)), f = sin((t - 0.6) * 27), o = tramo(t, 2.2, 2.4) * (1 - tramo(t, 2.7, 2.9));
    return aplicar(reposo(), { cuerpo: { pitch: 0.28 * p - 0.42 * a - 0.1, y: -3 * p + (1.5 + f * 1.4) * a }, cabeza: { y: 61 - 31 * p - 6 * a + o * 3, z: 21 + 12 * p - 5 * a, pitch: 0.05 + 0.6 * p - 0.05 * a - o * 0.2 }, pataI: { z: 1 + 5 * a }, pataD: { z: 1 - 5 * a }, alaI: { abre: max(a, o * 0.2), sube: 0.15 + f * 0.95 }, alaD: { abre: max(a, o * 0.2), sube: 0.15 + f * 0.95 }, cola: { abanico: max(a, o * 0.7), pitch: 0.12 - 0.3 * a }, cresta: { alza: max(0.25, a, o) }, pico: { abre: 0.5 * a + pulso(t, 0.4, 0.6) * 0.8 }, ojo: { abre: 1 - o * 0.6 }, fx: { polvo: a * 0.9, fase: t } }); } },
  despertar: { dur: 0.95, pose(t) {
    const s = tramo(t, 0.05, 0.5), a = pulso(t, 0.25, 0.95), n = sin(t * 34) * a;
    return aplicar(reposo(), { cuerpo: { y: mezcla(-18, 0, s), roll: n * 0.09 }, cabeza: { x: mezcla(1.5, n * 2, s), y: mezcla(30, 61, s), z: mezcla(13, 20, s), pitch: mezcla(0.5, 0, s), roll: n * 0.22 }, pataI: { z: mezcla(7, 1, s) }, pataD: { z: mezcla(7, 1, s) }, ojo: { abre: s }, alaI: { abre: a * 0.3, sube: 0.2 }, alaD: { abre: a * 0.3, sube: 0.2 }, cresta: { alza: a } }); } },
};

/** Tira de algo con el pico. */
export function tirar(base, mira, vel, t) {
  aplicar(base, { cabeza: { y: mira.y, z: mira.z, pitch: 0.1, yaw: 0 }, pico: { abre: 0.12 }, cuerpo: { pitch: -0.2 }, cola: { abanico: 0.5 }, cresta: { alza: 0.8 } });
  if (vel > 60) { const a = sin(t * 30); base.alaI = { abre: 0.7, sube: 0.35 + a * 0.6 }; base.alaD = { abre: 0.7, sube: 0.35 + a * 0.6 }; }
  return base;
}
