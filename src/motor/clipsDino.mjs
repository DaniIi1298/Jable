// Animaciones del dinosaurio: dos patas, cola de contrapeso y unos brazos que no dan para mucho.
import { limita, mezcla, suave, aplicar, mezclarPoses } from './pose.mjs';
import { alturasDino } from './rig.mjs';
const { sin, cos, PI, max, abs } = Math, TAU = PI * 2;
const tramo = (t, a, b) => suave((t - a) / (b - a));
const pulso = (t, a, b) => sin(limita((t - a) / (b - a), 0, 1) * PI);
const parpadeo = (t) => { const q = t % 4.6; return q < 0.15 ? 1 - sin(q / 0.15 * PI) : 1; };

export const reposo = () => ({
  raiz: { y: 0, pitch: 0, roll: 0, yaw: 0 }, cuerpo: { y: 0, baja: 0, pitch: -0.12, roll: 0 },
  cabeza: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0.06, roll: 0 },
  pataI: { x: 0, y: 0, z: 0 }, pataD: { x: 0, y: 0, z: 0 }, patas: { visible: 1, rodilla: 0, punta: 0 },
  brazoI: { alza: 0, abre: 0 }, brazoD: { alza: 0, abre: 0 },
  cola: { alza: -0.2, curva: 0.55, lado: 0, onda: 0.06, fase: 0 },
  ojo: { abre: 1, mareo: 0 }, boca: { abre: 0 }, bola: { n: 0 }, sombra: { n: 1 },
  fx: { zzz: 0, estrellas: 0, canto: 0, carga: 0, polvo: 0, amor: 0, fase: 0 },
});

export function quieta(t) {
  const r = sin(t * 1.9), b = pulso(t % 4.2, 3.1, 3.9) * sin(t * 18) * 0.5;
  return aplicar(reposo(), { cuerpo: { y: r * 0.35 }, cabeza: { y: r * 0.6, yaw: sin(t * 0.55) * 0.24, roll: sin(t * 0.4) * 0.05 }, brazoI: { alza: 0.15 + b }, brazoD: { alza: 0.15 - b }, cola: { lado: sin(t * 1.3) * 0.4, onda: 0.1, fase: t * 1.6 }, ojo: { abre: parpadeo(t) } });
}
export const zancada = (v) => mezcla(24, 56, v);
export function marcha(fase, v, t) {
  const p = reposo(), Z = zancada(v), ap = mezcla(0.62, 0.38, v), alto = mezcla(6, 10, v), f0 = fase * TAU;
  for (const [l, o] of [['pataI', 0], ['pataD', 0.5]]) {
    const f = ((fase + o) % 1 + 1) % 1, R = Z * ap / 2;
    if (f < ap) p[l].z = mezcla(R, -R, f / ap); else { const q = (f - ap) / (1 - ap); p[l].z = mezcla(-R, R, suave(q)); p[l].y = sin(q * PI) * alto; }
  }
  // Pesa: el cuerpo se hunde en cada pisada y se balancea hacia la pata que apoya
  return aplicar(p, {
    cuerpo: { y: -1 - v * 1.5 + cos(f0 * 2) * mezcla(1.1, 1.9, v), pitch: mezcla(-0.06, 0.12, v), roll: sin(f0) * mezcla(0.1, 0.06, v) },
    cabeza: { y: mezcla(-1, -5, v) + cos(f0 * 2 + 0.7) * 1.2, z: mezcla(1, 5, v), pitch: 0.05 }, brazoI: { alza: 0.2 + sin(f0) * 0.25 }, brazoD: { alza: 0.2 - sin(f0) * 0.25 },
    cola: { alza: mezcla(-0.1, 0.05, v), curva: mezcla(0.4, 0.1, v), lado: -sin(f0) * 0.45, onda: 0.12, fase: f0 }, boca: { abre: v * 0.35 }, ojo: { abre: parpadeo(t) }, fx: { polvo: max(0, v - 0.4) * 1.7, fase: t },
  });
}
/** Frena con los talones, la cola en alto y los bracitos por delante. */
export function frenazo(t, f) {
  const z = sin(t * 55) * f;
  return aplicar(reposo(), { cuerpo: { baja: 0.12 + 0.16 * f, pitch: -0.12 - 0.3 * f, roll: z * 0.04 }, cabeza: { y: 1 * f, z: -4 * f, pitch: 0.16 * f }, patas: { punta: 0.3 * f }, pataI: { x: 1.6, z: 9 * f }, pataD: { x: -1.6, z: 5 * f }, brazoI: { alza: 0.8 * f + z * 0.25, abre: f }, brazoD: { alza: 0.8 * f - z * 0.25, abre: f }, boca: { abre: 0.8 * f }, cola: { alza: -0.2 + 0.35 * f, curva: 0.6, lado: sin(t * 11) * 0.5 } });
}
/** Muy lejos: carrera a grandes zancadas con la boca abierta. */
export function vuelo(t, altura) {
  const k = limita(altura / 30, 0, 1), f = t * 2.6, h = abs(sin(f * TAU));
  return aplicar(marcha(f, 1, t), { raiz: { y: h * 9 * k }, cuerpo: { pitch: 0.16 }, cabeza: { y: -6, z: 6, pitch: -0.04 }, boca: { abre: 0.55 + sin(t * 20) * 0.1 }, brazoI: { alza: 0.7 + sin(t * 30) * 0.3, abre: 0.4 }, brazoD: { alza: 0.7 - sin(t * 30) * 0.3, abre: 0.4 }, cola: { alza: 0.12, curva: 0.05 }, fx: { polvo: 1, fase: t } });
}
export function sentada(t, E) {
  // Culo en el suelo, patas por delante con los dedos hacia arriba y la cola de apoyo
  const r = sin(t * 1.7), b = pulso(t % 5.2, 4.1, 4.9) * sin(t * 16) * 0.4;
  return aplicar(reposo(), { cuerpo: { baja: 0.86, pitch: -0.5, y: r * 0.25 }, cabeza: { y: 2.2 + r * 0.5, z: -3.2, yaw: sin(t * 0.5) * 0.32 }, patas: { rodilla: 1, punta: 0.85 }, pataI: { x: 2.4, y: 1.6, z: 12.5 }, pataD: { x: -2.4, y: 1.6, z: 12.5 }, brazoI: { alza: 0.15 + b }, brazoD: { alza: 0.15 - b }, cola: { alza: -0.75, curva: 0.35, lado: 0.5 + sin(t * 1.5) * 0.3 }, ojo: { abre: 0.8 * parpadeo(t) } });
}
export function dormida(t, E) {
  // Tumbado del todo: panza y mandíbula en el suelo, patas recogidas a los lados y cola enroscada
  const r = sin(t * 1.4), { centro, baja } = alturasDino(E), y = 7.3 * E.proporciones.cabeza - (centro - baja + E.medidas.cab[0] * mezcla(1, E.proporciones.cabeza, 0.3));
  return aplicar(reposo(), { cuerpo: { baja: 1, pitch: -0.12, y: r * 0.5 }, cabeza: { x: 0.6, y, z: 7.5, yaw: 0.16, pitch: 0.02, roll: 0.04 }, patas: { rodilla: 1 }, pataI: { x: 3.4, z: 6.5 }, pataD: { x: -3.4, z: 6.5 }, brazoI: { alza: -0.25, abre: 0.5 }, brazoD: { alza: -0.25, abre: 0.5 }, ojo: { abre: 0 }, boca: { abre: max(0, r) * 0.1 }, cola: { alza: -0.8, curva: 0.1, lado: 2.1, onda: 0 }, fx: { zzz: 1, fase: t } });
}
export function carga(t) {
  const a = t * 3.2, g = max(0, sin(t * 9));
  return aplicar(reposo(), { cabeza: { x: sin(a) * 2, yaw: sin(a) * 0.5, pitch: -0.35, roll: sin(a) * 0.2 }, pataD: { y: g * 2.5, z: 2 }, brazoI: { alza: 0.6 }, brazoD: { alza: 0.6 }, cola: { lado: sin(t * 3) * 0.6 }, fx: { carga: 1, fase: t } });
}
export function bola(angulo, t, E) {
  return aplicar(reposo(), { raiz: { pitch: angulo, y: E ? -alturasDino(E).bola : -14 }, cuerpo: { pitch: 0 }, bola: { n: 1 }, patas: { visible: 0 }, cabeza: { pitch: 1.35 }, ojo: { abre: 0 }, cola: { alza: -0.9, curva: -2.6, lado: 0, onda: 0 }, fx: { fase: t } });
}
export function tirar(base, mira, vel, t, E) {
  const M = E.medidas, s = vel > 60 ? sin(t * 24) : 0;
  aplicar(base, { cuerpo: { pitch: 0.08, y: -2 }, cabeza: { y: limita(mira.y - alturasDino(E).centro - M.cab[0], -18, 10), z: limita(mira.z - M.cab[1], -3, 9), yaw: 0, pitch: 0, roll: s * 0.2 }, boca: { abre: 0.35 }, brazoI: { alza: 0.8, abre: 0.3 }, brazoD: { alza: 0.8, abre: 0.3 }, cola: { alza: 0.1, lado: sin(t * 9) * 0.5 }, ojo: { abre: 0.7 } });
  if (vel <= 60) aplicar(base, { pataI: { z: 5 }, pataD: { z: 1 } });
  return base;
}

// ---- Lo que hace por su cuenta ----
const sosten = (t, dur, e = 0.3) => tramo(t, 0, e) * (1 - tramo(t, dur - e, dur));
const PROPIAS = {
  /** Quiere rascarse la cabeza y los brazos no le llegan. */
  rascarse: { dur: 3.2, pose(t, b) {
    const a = sosten(t, 2.5, 0.35) * (t < 2.5 ? 1 : 0), z = sin(t * 26) * a, tr = tramo(t, 2.3, 2.6) * (1 - tramo(t, 2.9, 3.2));
    b.cabeza.roll += a * 0.5 - z * 0.03; b.cabeza.y -= a * 6 + tr * 3; b.cabeza.x += a * 3; b.cabeza.yaw = mezcla(b.cabeza.yaw, 0.25, a); b.cabeza.pitch += a * 0.25 + tr * 0.25; b.brazoI = { alza: mezcla(b.brazoI.alza, 1.25 + z * 0.35, a), abre: a * 0.7 }; b.cuerpo.roll += a * 0.08; b.ojo.abre *= 1 - a * 0.5 - tr * 0.4; b.boca.abre = Math.max(b.boca.abre, a * 0.3); return b; } },
  estirarse: { dur: 2.8, pose(t, b) {
    const a = tramo(t, 0, 0.6) * (1 - tramo(t, 2.1, 2.8)), z = sin(t * 42) * a * 0.1;
    b.cuerpo.pitch -= a * 0.3; b.cuerpo.y += a * 1.5 + z; b.cabeza.y += a * 4; b.cabeza.z -= a * 3; b.cabeza.pitch = mezcla(b.cabeza.pitch, -0.55, a); b.cabeza.yaw *= 1 - a; b.boca.abre = a; b.ojo.abre *= 1 - a; b.brazoI = { alza: a * 1.1, abre: a * 1.1 }; b.brazoD = { alza: a * 1.1, abre: a * 1.1 }; b.cola.alza += a * 0.35; return b; } },
  mirar: { dur: 3.4, pose(t, b) {
    const y = tramo(t, 0.1, 0.45) * 0.8 - tramo(t, 1.05, 1.5) * 1.6 + tramo(t, 2.2, 2.65) * 0.8, u = pulso(t, 2.3, 3.4), a = sosten(t, 3.4);
    b.cabeza.yaw = mezcla(b.cabeza.yaw, y, a); b.cabeza.pitch = mezcla(b.cabeza.pitch, -0.04 - u * 0.28, a); b.cabeza.roll = mezcla(b.cabeza.roll, y * 0.12, a); b.cabeza.y += a * 1.8 + u; b.cola.lado = mezcla(b.cola.lado, -y * 0.6, a); return b; } },
  olfatear: { dur: 2.8, pose(t, b, { especie: E }) {
    const a = sosten(t, 2.8, 0.45), n = max(0, sin(t * 13)) * a, y = 8.5 * E.proporciones.cabeza - alturasDino(E).centro - E.medidas.cab[0];
    return mezclarPoses(b, aplicar(quieta(t), { cuerpo: { pitch: 0.3, y: -3 }, cabeza: { x: sin(t * 2.2) * 3, y: y * 0.9 + n, z: 7 + n, yaw: sin(t * 2.2) * 0.35, pitch: 0.3, roll: 0 }, cola: { alza: 0.15, lado: sin(t * 5) * 0.6 } }), a); } },
  /** Persigue su propia cola, que siempre va por delante. */
  perseguirse: { dur: 3.8, pose(t, b) {
    const g = tramo(t, 0.25, 2.9), a = tramo(t, 0, 0.35) * (1 - tramo(t, 2.75, 3.1)), m = tramo(t, 2.9, 3.1) * (1 - tramo(t, 3.5, 3.8)), p = marcha(t * 2.8, 0.35, t);
    aplicar(p, { cuerpo: { roll: 0.12 }, cabeza: { x: 5, y: -3, z: -3, yaw: 1, roll: 0.12 }, cola: { alza: -0.05, curva: 0.4, lado: -1.7, onda: 0.05, fase: t * 6 }, boca: { abre: 0.45 + 0.4 * sin(t * 11) }, brazoI: { alza: 0.6, abre: 0.5 }, brazoD: { alza: 0.6, abre: 0.5 }, fx: { polvo: 0.6, fase: t } });
    const r = mezclarPoses(b, p, a); r.raiz.yaw += g * TAU * 2; r.cabeza.roll += m * sin(t * 8) * 0.22; r.cabeza.x += m * sin(t * 8) * 2; r.cuerpo.roll += m * sin(t * 8 - 1) * 0.08; return r; } },
  /** Dormido, sueña que persigue algo: patalea y gruñe. */
  sonar: { dur: 2.4, pose(t, b) {
    const a = pulso(t, 0, 2.4), z = sin(t * 17) * a; b.pataI.z += z * 1.8; b.pataD.z -= z * 1.8; b.brazoI.alza += z * 0.4; b.brazoD.alza -= z * 0.4; b.boca.abre = Math.max(b.boca.abre, max(0, sin(t * 9)) * a * 0.3); b.cola.lado += sin(t * 5) * a * 0.3; b.cabeza.roll += sin(t * 4) * a * 0.04; return b; } },
  bostezo: { dur: 2.1, pose(t, b) { const a = pulso(t, 0.1, 1.8); b.boca.abre = a; b.ojo.abre *= 1 - a; b.cabeza.pitch -= a * 0.4; b.cabeza.y += a * 1.6; b.cabeza.yaw *= 1 - a; return b; } },
};
export const PROPIOS = (_E, sentado) => (sentado ? ['mirar', 'bostezo', 'rascarse'] : ['mirar', 'olfatear', 'estirarse', 'rascarse', 'perseguirse']);
/** Se deja acariciar: cierra los ojos y mueve la patita, como los perros. */
export function mimar(b, m, t, l, est) {
  const d = est === 'dormida', z = sin(t * 3); b.ojo.abre *= 1 - m; b.cabeza.yaw = mezcla(b.cabeza.yaw, l * 0.2, m * 0.7); b.cabeza.roll += m * (l * 0.14 + z * 0.06);
  if (!d) { b.cabeza.pitch = mezcla(b.cabeza.pitch, -0.22 + z * 0.05, m); b.cabeza.y += m * (1 + z * 0.7); b.cuerpo.roll += m * (l * 0.05 + z * 0.03); b.boca.abre = Math.max(b.boca.abre, m * 0.22); if (est === 'quieta') { b.pataI.y += m * max(0, sin(t * 24)) * 2.2; } b.brazoI.alza += m * 0.25; b.brazoD.alza += m * 0.25; }
  b.cola.lado = mezcla(b.cola.lado, sin(t * (d ? 2.5 : 8)) * 0.7, m * (d ? 0.25 : 1)); b.fx.amor = m; b.fx.fase = t; return b;
}

// ---- Cuando la coges, la lanzas o se da un golpe ----
/** Colgado del cogote: corre en el aire y manotea con lo poco que tiene. */
export function colgada(t, s, E) {
  const v = s.v, l = limita(s.va / 9, -1, 1), w = t * (8 + v * 12), a = sin(w), k = 0.6 + v * 0.6;
  return aplicar(reposo(), { cuerpo: { pitch: -0.62, y: 1 }, cabeza: { x: -l * 3, y: 3.5, z: -4.5, pitch: 0.1 - v * 0.2, roll: -l * 0.3, yaw: sin(t * 1.4) * 0.2 * (1 - v) }, patas: { punta: 0.45 }, pataI: { x: -l * 4, y: 1 + a * 2.5 * k, z: 3 + cos(w) * 7 * k }, pataD: { x: -l * 4, y: 1 - a * 2.5 * k, z: 3 - cos(w) * 7 * k }, brazoI: { alza: 0.8 + sin(t * 31) * 0.45, abre: 0.7 }, brazoD: { alza: 0.8 - sin(t * 31) * 0.45, abre: 0.7 }, boca: { abre: 0.25 + v * 0.75 }, cola: { alza: -0.5, curva: 0.35, lado: -l * 1.5 + sin(t * 5) * 0.3, onda: 0.14, fase: t * 5 } });
}
export function lanzada(t) {
  const z = sin(t * 25), w = sin(t * 25 + 2);
  return aplicar(reposo(), { cuerpo: { pitch: -0.4 }, cabeza: { y: 2, z: -2, pitch: -0.2, roll: z * 0.12 }, patas: { punta: 0.4 }, pataI: { x: 6, y: 5 + z * 3, z: 7 + w * 4 }, pataD: { x: -6, y: 5 + w * 3, z: 7 + z * 4 }, brazoI: { alza: 1 + z * 0.4, abre: 1 }, brazoD: { alza: 1 + w * 0.4, abre: 1 }, boca: { abre: 1 }, cola: { alza: 0.2, curva: 0.2, lado: w * 1.1, onda: 0.2, fase: t * 18 } });
}
export function mareada(t) {
  const z = sin(t * 9) * (1 - tramo(t, 0.9, 1.6));
  return aplicar(reposo(), { cabeza: { y: -3, z: 2, roll: sin(t * 6) * 0.2, yaw: sin(t * 4.5) * 0.3 }, pataI: { y: 3 + z * 2, z: 5 + z * 4 }, pataD: { y: 3 - z * 2, z: 2 - z * 4 }, brazoI: { alza: 0.5 + z * 0.3, abre: 1 }, brazoD: { alza: 0.5 - z * 0.3, abre: 1 }, ojo: { mareo: 1 }, boca: { abre: 0.55 }, cola: { alza: 0, curva: 0, lado: 0.3 }, fx: { estrellas: tramo(t, 0, 0.2), fase: t } });
}
export const BASURA = () => ['zarandeo'];

export const ACCIONES = {
  ...PROPIAS,
  picotazo: { dur: 0.46, parcial: true, pose(t, b, { mira, especie: E }) { // mordisco
    const at = pulso(t, 0, 0.16), g = pulso(t, 0.09, 0.44), H = alturasDino(E).centro + E.medidas.cab[0];
    b.cabeza.y = mezcla(b.cabeza.y + at * 3, limita((mira?.y ?? 30) - H, -24, 6), g); b.cabeza.z = mezcla(b.cabeza.z - at * 5, limita((mira?.z ?? 26) - E.medidas.cab[1], 2, 13), g); b.cabeza.yaw *= 1 - g;
    b.boca.abre = max(at, pulso(t, 0.02, 0.26)) * 0.95; b.cuerpo.pitch += g * 0.24; b.cola.alza += g * 0.35; b.ojo.abre = 1; return b; } },
  aletazo: { dur: 0.85, pose(t) { // coletazo: gira sobre sí mismo barriendo con la cola
    const g = tramo(t, 0.08, 0.72), a = pulso(t, 0, 0.85);
    return aplicar(reposo(), { raiz: { yaw: g * TAU }, cuerpo: { y: -a * 3, pitch: 0.05 * a, roll: a * 0.1 }, cabeza: { y: -a * 4, yaw: a * 0.5 }, pataI: { x: a * 2, y: pulso(t, 0.1, 0.4) * 4 }, pataD: { x: -a * 2, y: pulso(t, 0.4, 0.7) * 4 }, brazoI: { abre: a }, brazoD: { abre: a }, cola: { alza: 0.05 * a, curva: 0.1, lado: a * 1.1 }, boca: { abre: a * 0.5 }, fx: { polvo: a, fase: t } }); } },
  salto: { dur: 1.05, pose(t) { // salta y cae de golpe: tiembla todo
    const q = limita((t - 0.16) / 0.42, 0, 1), h = 4 * q * (1 - q), ag = pulso(t, 0, 0.18), c = t > 0.58 ? Math.exp(-(t - 0.58) * 7) : 0, z = sin(t * 70) * c;
    return aplicar(reposo(), { raiz: { y: h * 24 + abs(z) * 1.5 }, cuerpo: { baja: ag * 0.4 + c * 0.45, roll: z * 0.06 }, cabeza: { y: h * 2 - c * 6 + z * 1.2, pitch: -h * 0.2 + c * 0.15 }, pataI: { y: h * 5, z: h * 3 }, pataD: { y: h * 7, z: -h * 2 }, brazoI: { alza: h, abre: h }, brazoD: { alza: h, abre: h }, cola: { alza: mezcla(-0.2, 0.3, h), lado: z * 0.3 }, boca: { abre: h * 0.8 }, fx: { polvo: c * 1.6, fase: t } }); } },
  canto: { dur: 1.7, parcial: true, pose(t, b) { // rugido
    const inspira = pulso(t, 0, 0.42), a = tramo(t, 0.25, 0.42) * (1 - tramo(t, 1.35, 1.7)), v = sin(t * 48) * a;
    b.cabeza.y += -inspira * 4 + a * 3; b.cabeza.z += -inspira * 3 + a * 4; b.cabeza.pitch = mezcla(b.cabeza.pitch, -0.3, a); b.cabeza.yaw = b.cabeza.yaw * (1 - a) + sin(t * 7) * a * 0.16; b.cabeza.roll += v * 0.05;
    b.boca.abre = a * (0.95 + v * 0.05); b.cuerpo.pitch -= a * 0.1; b.cuerpo.y += v * 0.25; b.brazoI = { alza: a * 0.9, abre: a * 0.8 }; b.brazoD = { alza: a * 0.9, abre: a * 0.8 }; b.cola.alza += a * 0.3; b.ojo.abre = 1 - a * 0.45; b.fx.canto = a; b.fx.fase = t; return b; } },
  cortejo: { dur: 4, pose(t) { // intenta aplaudir, no llega, y se queda chafado
    const a = tramo(t, 0, 0.3) * (1 - tramo(t, 2.1, 2.35)), z = sin(t * 17) * a, tr = tramo(t, 2.25, 2.6) * (1 - tramo(t, 3.6, 4)), s = abs(sin(t * 8.5)) * a;
    return aplicar(reposo(), { raiz: { y: s * 3 }, cuerpo: { pitch: -0.12 - a * 0.16 + tr * 0.12, y: -tr * 3 }, cabeza: { y: a * 2 - tr * 9, z: -a * 1.5 + tr * 2, pitch: a * 0.3 + tr * 0.4, roll: z * 0.06, yaw: -tr * 0.2 }, brazoI: { alza: 0.75 * a, abre: a * (0.35 + z * 0.65) }, brazoD: { alza: 0.75 * a, abre: a * (0.35 + z * 0.65) }, boca: { abre: a * 0.55 }, ojo: { abre: 1 - tr * 0.5 }, cola: { alza: -0.2 + a * 0.2 - tr * 0.2, curva: 0.55 - tr * 0.5, lado: sin(t * 8) * a * 0.8 } }); } },
  caida: { dur: 4, pose(t, b, { especie }) {
    const g = 1 - Math.pow(1 - limita(t / 1.05, 0, 1), 2), k = tramo(t, 0.95, 1.3) * (1 - tramo(t, 3.15, 3.75)), p = pulso(t, 1.3, 3.1), z = sin(t * 10);
    return aplicar(reposo(), { raiz: { yaw: g * TAU * 2 + sin(t * 5) * 0.12 * (1 - k), roll: k * 1.55, y: -k * alturasDino(especie).costado + pulso(t, 1.3, 1.6) * 4 }, cabeza: { x: -k * 4, y: -k * 7, z: k * 3, roll: sin(t * 8) * 0.25 * (1 - k) }, pataI: { y: k * (4 + z * 3 * p), z: k * 5 + z * 7 * p }, pataD: { y: k * (4 - z * 3 * p), z: k * 2 - z * 7 * p }, brazoI: { alza: k * (0.5 + z * 0.5 * p), abre: k }, brazoD: { alza: k * (0.5 - z * 0.5 * p), abre: k }, ojo: { mareo: t > 0.3 && t < 3.5 ? 1 : 0 }, boca: { abre: k * 0.6 }, cola: { alza: 0, curva: 0, lado: 0.3 }, fx: { estrellas: k, fase: t } }); } },
  /** Vaciar la papelera: con los brazos no llega, así que la muerde, la zarandea y la lanza. */
  zarandeo: { dur: 3.2, golpe: 1.02, suelta: 2.35, efecto: 'muerde', lejos: 41, mueve: (t) => 7 * tramo(t, 0.05, 0.3) - 7 * tramo(t, 1.1, 1.4), pose(t, b, { especie: E }) {
    const i = tramo(t, 0.05, 0.3) * (1 - tramo(t, 0.68, 0.8)), z = sin(t * 27) * i, m = pulso(t, 0.76, 1.18), s = tramo(t, 1.12, 1.35) * (1 - tramo(t, 2.3, 2.45)), y = sin((t - 1.2) * 19) * s, l = pulso(t, 2.1, 2.6), r = tramo(t, 2.55, 2.8) * (1 - tramo(t, 3, 3.2)), H = alturasDino(E).centro + E.medidas.cab[0];
    return aplicar(reposo(), { cuerpo: { pitch: -0.12 + 0.24 * i + 0.3 * m - 0.12 * s - 0.2 * l, y: -2 * i - 3 * m, roll: y * 0.12 }, cabeza: { y: -4 * i - (H - 25) * m + 1.5 * s + 4 * l, z: 2 * i + 5 * m + 2 * s, yaw: y * 0.6, pitch: 0.1 * i + 0.25 * m - 0.1 * s - 0.4 * l - r * 0.25, roll: y * 0.28 }, brazoI: { alza: 0.95 * i + z * 0.5 + 0.5 * s + r, abre: 0.25 * i + 0.4 * s + r }, brazoD: { alza: 0.95 * i - z * 0.5 + 0.5 * s + r, abre: 0.25 * i + 0.4 * s + r }, pataI: { z: 3 * s }, pataD: { z: -3 * s }, boca: { abre: max(pulso(t, 0.74, 1.04), 0.42 * s, l * 0.8, r * 0.9) }, ojo: { abre: 1 - 0.45 * s }, cola: { alza: -0.2 + 0.3 * (m + s), lado: -y * 1.1 }, fx: { polvo: s * 0.5, fase: t } }); } },
  despertar: { dur: 1.2, pose(t) { // bostezo
    const s = tramo(t, 0.05, 0.55), e = pulso(t, 0.3, 1.2);
    return aplicar(reposo(), { cuerpo: { baja: 1 - s, pitch: -0.12 * s - e * 0.12 }, cabeza: { y: mezcla(-11.5, 0, s) + e * 3, z: 5 * (1 - s), pitch: 0.12 - e * 0.55 }, pataI: { z: 6 * (1 - s) }, pataD: { z: 6 * (1 - s) }, brazoI: { alza: e, abre: e }, brazoD: { alza: e, abre: e }, boca: { abre: e }, ojo: { abre: s * (1 - e * 0.9) }, cola: { alza: -0.2 + e * 0.3 } }); } },
};
