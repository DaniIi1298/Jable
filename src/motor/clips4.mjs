// Animaciones de los animales de cuatro patas. La cabeza y las patas se dan como
// desplazamiento respecto a su sitio en reposo, para que sirvan con cualquier tamaño.
import { limita, mezcla, suave, aplicar, mezclarPoses } from './pose.mjs';
import { alturas } from './rig.mjs';
const { sin, cos, PI, max, abs } = Math, TAU = PI * 2;
const tramo = (t, a, b) => suave((t - a) / (b - a));
const pulso = (t, a, b) => sin(limita((t - a) / (b - a), 0, 1) * PI);
const parpadeo = (t) => { const q = t % 4.1; return q < 0.15 ? 1 - sin(q / 0.15 * PI) : 1; };

export const reposo = () => ({
  raiz: { y: 0, pitch: 0, roll: 0, yaw: 0 }, cuerpo: { y: 0, baja: 0, pitch: 0, roll: 0 },
  cabeza: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0.04, roll: 0 },
  pataDI: { x: 0, y: 0, z: 0 }, pataDD: { x: 0, y: 0, z: 0 }, pataTI: { x: 0, y: 0, z: 0 }, pataTD: { x: 0, y: 0, z: 0 },
  patas: { visible: 1, estira: 1, rodilla: 0, punta: 0 }, orejas: { alza: 1, aleteo: 0 }, cola: { alza: 0.5, lado: 0, curva: 0.5, onda: 0.05, fase: 0 },
  ojo: { abre: 1, mareo: 0 }, boca: { abre: 0 }, bola: { n: 0 }, sombra: { n: 1 },
  fx: { zzz: 0, estrellas: 0, canto: 0, carga: 0, polvo: 0, amor: 0, fase: 0 },
});

export function quieta(t) {
  const r = sin(t * 2.1), or = pulso(t % 5.3, 4.7, 5) * 1;
  return aplicar(reposo(), { cuerpo: { y: r * 0.25 }, cabeza: { y: r * 0.45, yaw: sin(t * 0.6) * 0.22, roll: sin(t * 0.43) * 0.08 }, ojo: { abre: parpadeo(t) }, orejas: { aleteo: or }, cola: { lado: sin(t * 2.6) * 0.45, onda: 0.1, fase: t * 2 } });
}
export const zancada = (v) => mezcla(21, 60, v);
export function marcha(fase, v, t) {
  const p = reposo(), Z = zancada(v), ap = mezcla(0.64, 0.34, v), alto = mezcla(4, 8, v), f0 = fase * TAU;
  // Al paso, cada pata en su cuarto de ciclo; al galope, traseras y delanteras casi por parejas
  for (const [l, a, b] of [['pataTI', 0, 0], ['pataDI', 0.25, 0.52], ['pataTD', 0.5, 0.1], ['pataDD', 0.75, 0.62]]) {
    const f = ((fase + mezcla(a, b, v)) % 1 + 1) % 1, R = Z * ap / 2 * 0.86;
    if (f < ap) p[l].z = mezcla(R, -R, f / ap);
    else { const q = (f - ap) / (1 - ap); p[l].z = mezcla(-R, R, suave(q)); p[l].y = sin(q * PI) * alto; }
  }
  return aplicar(p, {
    cuerpo: { y: mezcla(cos(f0 * 2) * 0.55, sin(f0) * 2.2 + 0.5, v), pitch: v * cos(f0) * 0.17, roll: sin(f0) * 0.045 * (1 - v) },
    cabeza: { y: mezcla(sin(f0 * 2) * 0.7, -1.5 + sin(f0 + 0.6) * 1.6, v), z: v * 2.5, pitch: 0.05 - v * 0.04 },
    orejas: { alza: 1 - v * 0.75, aleteo: 0 }, ojo: { abre: parpadeo(t) }, cola: { alza: mezcla(0.4, 0.15, v), curva: mezcla(0.5, 0.2, v), lado: sin(f0) * 0.4 * (1 - v * 0.6), onda: 0.16, fase: f0 }, fx: { polvo: max(0, v - 0.5) * 1.8, fase: t },
  });
}
/** Frena clavando las patas, con el culo bajo y echada hacia atrás. `f`: 1 a toda velocidad, 0 casi parada. */
export function frenazo(t, f) {
  const z = sin(t * 60) * f;
  return aplicar(reposo(), { cuerpo: { baja: 0.2 + 0.14 * f, pitch: -0.1 - 0.22 * f, roll: z * 0.03 }, cabeza: { y: 1.5 * f, z: -3.5 * f, pitch: 0.12 * f }, patas: { estira: 1.06 }, pataDI: { x: 1.4, z: 7 * f + z * 0.3 }, pataDD: { x: -1.4, z: 5.5 * f - z * 0.3 }, pataTI: { x: 1.6, z: 8 * f }, pataTD: { x: -1.6, z: 6.5 * f }, orejas: { alza: 0.35 }, boca: { abre: 0.5 * f }, cola: { alza: 0.95, curva: 0.6, lado: sin(t * 14) * 0.5 } });
}
/** Muy lejos del puntero no vuela: cubre la distancia a grandes saltos. */
export function vuelo(t, altura) {
  const k = limita(altura / 30, 0, 1), f = t * 2.7, q = f % 1, h = 4 * q * (1 - q), abre = cos(q * PI);
  return aplicar(marcha(f + 0.4, 1, t), {
    raiz: { y: h * 17 * k }, cuerpo: { pitch: -abre * 0.26 }, cabeza: { z: 3, y: -1, pitch: abre * 0.1 },
    pataDI: { z: 6 + h * 12, y: h * 6 }, pataDD: { z: 3 + h * 12, y: h * 5 }, pataTI: { z: -4 - h * 13, y: h * 4 }, pataTD: { z: -1 - h * 13, y: h * 3 },
    orejas: { alza: 0.1 }, boca: { abre: 0.5 }, cola: { alza: 0.2 + h * 0.3 }, fx: { polvo: (1 - h) * 0.9, fase: t },
  });
}
/** Cuánto hay que mover la cabeza para que repose a la altura `y` con el cuerpo bajado `baja`. */
const cabezaA = (E, y, baja) => { const { centro, baja: b } = alturas(E); return y - (centro - b * baja + E.medidas.cab[0] * mezcla(1, E.proporciones.cabeza, 0.4)); };
export function sentada(t, E) {
  const r = sin(t * 1.8), M = E.medidas, base = { ojo: { abre: 0.85 * parpadeo(t) }, orejas: { alza: 0.9, aleteo: pulso(t % 4.7, 4.1, 4.4) } }, bj = alturas(E).baja, mira = { yaw: sin(t * 0.5) * 0.3, roll: sin(t * 0.37) * 0.1 };
  // El panda se sienta como un peluche: culo en el suelo, patas estiradas y manos en la barriga
  if (E.rasgos.patron === 'panda') return aplicar(reposo(), { ...base, cuerpo: { baja: 0.32, pitch: -1.02, y: r * 0.2 }, cabeza: { ...mira, y: 6 + r * 0.4, z: -6.5 }, patas: { rodilla: 1, punta: 0.95 }, pataTI: { x: 2.6, y: 2.2, z: 19 }, pataTD: { x: -2.6, y: 2.2, z: 19 }, pataDI: { x: -0.6, y: 9 + r * 0.3, z: 4 }, pataDD: { x: 0.6, y: 9 + r * 0.3, z: 4 }, cola: { alza: 0.5 } });
  // Los demás apoyan el trasero y dejan las delanteras rectas
  const a = 0.74, cae = M.zDel * sin(a) * 0.86;
  return aplicar(reposo(), { ...base, cuerpo: { baja: cae / bj, pitch: -a, y: r * 0.15 }, cabeza: { ...mira, y: M.zDel * 0.58 + r * 0.4, z: -M.zDel * 0.56 }, patas: { rodilla: 1 }, pataTI: { x: 2.4, z: 10.5 }, pataTD: { x: -2.4, z: 10.5 }, pataDI: { z: -1.2 }, pataDD: { z: -1.2 }, cola: { alza: -0.55, curva: 0.2, lado: 0.8 + sin(t * 2) * 0.25, onda: 0.05, fase: t } });
}
export function dormida(t, E) {
  // Tumbado sobre la barriga, con la barbilla encima de las patas delanteras
  const r = sin(t * 1.5), M = E.medidas, y = M.cabeza[1] * E.proporciones.cabeza * 0.97 + 1.6, lado = E.rasgos.cola === 'anillos' ? 3.1 : 1.5;
  return aplicar(reposo(), { cuerpo: { baja: 0.97, y: r * 0.4 }, cabeza: { x: 0.6, y: cabezaA(E, y, 0.97) - r * 0.15, z: 4.5, yaw: 0.22, pitch: 0.1, roll: 0.1 }, patas: { rodilla: 1 }, pataDI: { x: -0.4, y: 0.6, z: 11 }, pataDD: { x: 0.4, y: 0.6, z: 9.5 }, pataTI: { x: 2.8, z: 8 }, pataTD: { x: -2.8, z: 8 }, ojo: { abre: 0 }, orejas: { alza: 0.4 }, cola: { alza: -0.5, curva: 0, lado, onda: 0 }, fx: { zzz: 1, fase: t } });
}
export function carga(t, E) {
  const a = t * 3.2;
  return aplicar(sentada(t, E), { cabeza: { x: sin(a) * 2.5, yaw: sin(a) * 0.5, pitch: -0.4, roll: sin(a) * 0.22 }, orejas: { alza: 1 }, cola: { lado: sin(t * 5) * 0.8 }, fx: { carga: 1, fase: t } });
}
export function bola(angulo, t, E) {
  return aplicar(reposo(), { raiz: { pitch: angulo, y: E ? -alturas(E).bola : -8 }, bola: { n: 1 }, patas: { visible: 0 }, cabeza: { pitch: 0.7 }, ojo: { abre: 0 }, orejas: { alza: 0.3 }, cola: { alza: -1, curva: -2, lado: 0, onda: 0 }, fx: { fase: t } });
}
/** Tira de algo con la boca, echando el peso atrás. */
export function tirar(base, mira, vel, t, E) {
  const M = E.medidas, tira = vel > 60 ? sin(t * 26) : 0;
  aplicar(base, { cuerpo: { pitch: 0.13, y: -1.5 }, cabeza: { y: limita(mira.y - alturas(E).centro - M.cab[0], -14, 12), z: limita(mira.z - M.cab[1], -2, 8), yaw: 0, pitch: -0.05, roll: tira * 0.14 }, boca: { abre: 0.3 }, orejas: { alza: 0.25 }, cola: { alza: 0.8, lado: sin(t * 12) * 0.6 }, ojo: { abre: 0.75 } });
  if (vel <= 60) aplicar(base, { pataDI: { z: 3 }, pataDD: { z: 3 }, pataTI: { z: 3 }, pataTD: { z: 3 } });
  return base;
}

// Gesto propio de cada animal para la sacudida suave
const GRACIAS = {
  /** Panda: dos volteretas y se queda sentado saludando */
  voltereta(t, base, E) {
    if (t < 1.7) { const k = tramo(t, 0, 0.22) * (1 - tramo(t, 1.5, 1.7)), b = bola(tramo(t, 0.15, 1.6) * TAU * 2, t, E); b.raiz.yaw = 0; const r = mezclarPoses(reposo(), b, k); r.raiz.pitch = b.raiz.pitch; return r; }
    const a = tramo(t, 1.7, 2) * (1 - tramo(t, 3.3, 3.6)), s = aplicar(sentada(t, E), { pataDI: { x: 5, y: 25 + sin(t * 13) * 3, z: 6 }, cabeza: { yaw: -0.15, roll: 0.22, y: 4, z: -3 }, boca: { abre: 0.6 }, ojo: { abre: 0.9 } });
    return mezclarPoses(reposo(), s, a);
  },
  /** Cabrito: brincos en el sitio girando en el aire */
  brincos(t) {
    const q = (t / 0.72) % 1, n = Math.floor(t / 0.72), ult = t > 3.55 ? 0 : 1, h = 4 * q * (1 - q) * ult, s = n % 2 ? 1 : -1;
    return aplicar(reposo(), { raiz: { y: h * 24, yaw: s * sin(q * PI) * 0.85 * ult, roll: s * h * 0.16 }, cuerpo: { pitch: -sin(q * TAU) * 0.3 * ult }, cabeza: { roll: -s * h * 0.3, y: h * 2 }, pataDI: { y: h * 5, z: 2 * h }, pataDD: { y: h * 6, z: -2 * h }, pataTI: { y: h * 3, z: -7 * h }, pataTD: { y: h * 2, z: -6 * h }, orejas: { alza: h }, boca: { abre: h * 0.6 }, cola: { alza: 1, lado: sin(t * 22) }, fx: { polvo: (1 - h) * 0.6 * ult, fase: t } });
  },
  /** Panda rojo: se yergue sobre las patas traseras con los brazos en alto */
  erguido(t) {
    const a = tramo(t, 0.05, 0.5) * (1 - tramo(t, 3.1, 3.5)), w = sin(t * 7) * a;
    return aplicar(reposo(), { cuerpo: { pitch: -1.22 * a, y: 7.5 * a, roll: w * 0.05 }, cabeza: { y: 12.5 * a, z: -13.5 * a, yaw: w * 0.12, pitch: 0.06, roll: w * 0.06 }, pataDI: { x: 11 * a, y: 36 * a + w * 2, z: -7 * a }, pataDD: { x: -11 * a, y: 36 * a - w * 2, z: -7 * a }, pataTI: { x: 1.5 * a, z: 5.5 * a }, pataTD: { x: -1.5 * a, z: 5.5 * a }, patas: { estira: 1 + 0.2 * a }, orejas: { alza: 1 - a * 0.3 }, boca: { abre: 0.7 * a }, cola: { alza: mezcla(0.4, -0.3, a), curva: 0.3, lado: w * 0.4 } });
  },
  /** Shiba: reverencia de juego, culo arriba y cola a toda velocidad */
  reverencia(t) {
    const a = tramo(t, 0, 0.3) * (1 - tramo(t, 3.2, 3.6)), b = abs(sin(t * 7)) * a, ladra = pulso(t % 1.1, 0.5, 0.8) * a;
    return aplicar(reposo(), { cuerpo: { pitch: 0.4 * a, y: -2.5 * a + b * 1.2 }, cabeza: { y: -8.5 * a + b * 1.5, z: 3 * a, pitch: -0.16 * a - ladra * 0.2, roll: sin(t * 3.4) * 0.2 * a }, pataDI: { x: 1.5 * a, z: 9 * a }, pataDD: { x: -1.5 * a, z: 9 * a }, pataTI: { y: b }, pataTD: { y: b }, boca: { abre: 0.45 * a + ladra * 0.5 }, cola: { alza: 0.9, lado: sin(t * 24) * a }, orejas: { alza: 1 } });
  },
};

// ---- Lo que hace por su cuenta ----
const sosten = (t, dur, e = 0.3) => tramo(t, 0, e) * (1 - tramo(t, dur - e, dur));
const PROPIAS = {
  /** Se sienta y se rasca detrás de la oreja con la pata de atrás. */
  rascarse: { dur: 2.9, pose(t, b, { especie: E }) {
    const a = sosten(t, 2.9, 0.4), z = sin(t * 34) * tramo(t, 0.4, 0.55) * (1 - tramo(t, 2.35, 2.5)), M = E.medidas, s = sentada(t, E);
    aplicar(s, { cuerpo: { roll: -0.2 }, cabeza: { x: 2.5, y: s.cabeza.y - 2.5 + z * 0.35, yaw: 0.35, roll: -0.42 + z * 0.05, pitch: 0.12 }, pataTI: { x: 6.5, y: 19 + z * 2.6, z: 11 + z * 1.4 }, ojo: { abre: 0.35 }, orejas: { alza: 0.7, aleteo: z * 0.7 }, cola: { lado: 0.4 + z * 0.12 }, boca: { abre: 0.2 } });
    s.patas.estira = 1.3 + 0.2 * Math.max(0, (18 - M.pata) / 6); return mezclarPoses(b, s, a); } },
  /** Se estira: primero hacia delante con bostezo, luego una pata atrás. */
  estirarse: { dur: 3, pose(t, b) {
    const a = tramo(t, 0, 0.5) * (1 - tramo(t, 1.6, 2)), c = tramo(t, 1.75, 2.15) * (1 - tramo(t, 2.6, 3)), z = sin(t * 40) * 0.12;
    return mezclarPoses(b, aplicar(quieta(t), { cuerpo: { pitch: 0.36 * a - 0.12 * c, y: -2.2 * a + c * 1.2 + z * a }, cabeza: { y: -5.5 * a + 2.5 * c, z: 1.5 * a + 1.5 * c, pitch: -0.5 * a - 0.15 * c, yaw: 0, roll: 0 }, pataDI: { z: 9.5 * a - 2 * c }, pataDD: { z: 8.5 * a - 2 * c }, pataTI: { z: -1 * a - 10 * c, y: 3.5 * c }, pataTD: { z: -1 * a - 1.5 * c }, patas: { estira: 1.06 }, boca: { abre: pulso(t, 0.35, 1.7) }, ojo: { abre: 1 - Math.max(a, c) * 0.95 }, orejas: { alza: 1 - a * 0.6 }, cola: { alza: 0.5 + 0.5 * a, lado: sin(t * 5) * 0.3 } }), tramo(t, 0, 0.25) * (1 - tramo(t, 2.75, 3))); } },
  /** Mira a un lado, al otro y arriba, con paradas. */
  mirar: { dur: 3.4, pose(t, b) {
    const y = tramo(t, 0.1, 0.4) * 0.85 - tramo(t, 1.05, 1.45) * 1.7 + tramo(t, 2.2, 2.6) * 0.85, u = pulso(t, 2.3, 3.4), a = sosten(t, 3.4);
    b.cabeza.yaw = mezcla(b.cabeza.yaw, y, a); b.cabeza.pitch = mezcla(b.cabeza.pitch, -0.06 - u * 0.34, a); b.cabeza.roll = mezcla(b.cabeza.roll, y * 0.14, a); b.cabeza.y += a * 1.6 + u; b.orejas.alza = 1; b.orejas.aleteo = pulso(t, 0.5, 0.7) + pulso(t, 1.6, 1.8); b.ojo.abre = Math.max(b.ojo.abre, 0.95 * a) * parpadeo(t + 2); return b; } },
  /** Olisquea el suelo. */
  olfatear: { dur: 2.8, pose(t, b, { especie: E }) {
    const a = sosten(t, 2.8, 0.45), n = Math.max(0, sin(t * 13)) * a, y = E.medidas.cabeza[1] * E.proporciones.cabeza + 1.5 - (alturas(E).centro + E.medidas.cab[0]);
    return mezclarPoses(b, aplicar(quieta(t), { cuerpo: { pitch: 0.2, y: -1.5 }, cabeza: { x: sin(t * 2.2) * 3, y: y * 0.92 + n * 0.9, z: 4 + n * 0.8, yaw: sin(t * 2.2) * 0.35, pitch: 0.3, roll: 0 }, pataDI: { z: 2.5 }, pataDD: { z: 1 }, orejas: { alza: 0.55 }, cola: { alza: 0.8, lado: sin(t * 9) * 0.7 } }), a); } },
  /** Da vueltas persiguiéndose la cola y se queda un poco mareada. */
  perseguirse: { dur: 3.6, pose(t, b) {
    const g = tramo(t, 0.25, 2.75), a = tramo(t, 0, 0.35) * (1 - tramo(t, 2.6, 2.95)), m = tramo(t, 2.75, 2.95) * (1 - tramo(t, 3.3, 3.6)), p = marcha(t * 3.3, 0.35, t);
    aplicar(p, { cuerpo: { roll: 0.13 }, cabeza: { x: 5.5, y: -3, z: -3.5, yaw: 1.05, roll: 0.15, pitch: 0.1 }, cola: { alza: 0.35, curva: 0.3, lado: -1.9, onda: 0.1, fase: t * 9 }, orejas: { alza: 0.7 }, boca: { abre: 0.35 + 0.3 * sin(t * 12) }, ojo: { abre: 1 }, fx: { polvo: 0.55, fase: t } });
    const r = mezclarPoses(b, p, a); r.raiz.yaw += g * TAU * 3; r.cabeza.roll += m * sin(t * 9) * 0.25; r.cabeza.x += m * sin(t * 9) * 2; r.cuerpo.roll += m * sin(t * 9 - 1) * 0.08; return r; } },
  /** Dormido, sueña que corre: mueve las patas y las orejas. */
  sonar: { dur: 2.4, pose(t, b) {
    const a = pulso(t, 0, 2.4), z = sin(t * 19) * a, w = sin(t * 19 + 2) * a; b.pataDI.z += z * 1.6; b.pataDD.z += w * 1.6; b.pataTI.z += w * 1.3; b.pataTD.z += z * 1.3; b.orejas.aleteo += pulso(t, 0.3, 0.55) + pulso(t, 1.2, 1.4); b.cabeza.roll += sin(t * 5) * a * 0.05; b.cabeza.y += Math.max(0, z) * 0.3; b.cola.lado += sin(t * 7) * a * 0.25; b.boca.abre = Math.max(b.boca.abre, a * 0.15 * (z > 0 ? 1 : 0.4)); return b; } },
  bostezo: { dur: 1.9, pose(t, b) {
    const a = pulso(t, 0.1, 1.6), f = pulso(t, 1.45, 1.85); b.boca.abre = a; b.ojo.abre *= 1 - tramo(t, 0.2, 0.5) * (1 - tramo(t, 1.3, 1.6)); b.cabeza.pitch -= a * 0.42; b.cabeza.y += a * 1.4; b.cabeza.yaw *= 1 - a; b.cabeza.roll += sin(t * 30) * f * 0.12; b.orejas.alza -= a * 0.6; return b; } },
  /** Sentada, se lava la cara con una pata. */
  asearse: { dur: 3, pose(t, b, { especie: E }) {
    const a = sosten(t, 3, 0.4), z = sin(t * 9), s = sentada(t, E), y = alturas(E).centro + E.medidas.cab[0] + s.cabeza.y - alturas(E).baja * s.cuerpo.baja;
    aplicar(s, { cabeza: { x: 1.5, y: s.cabeza.y - 1.5 + z * 0.6, yaw: 0.1, roll: -0.22 + z * 0.1, pitch: 0.24 + z * 0.08 }, pataDI: { x: -1.2, y: y - 6 + z * 2.4, z: 7 + z }, patas: { estira: 1.3 }, ojo: { abre: 0.12 }, orejas: { alza: 0.7 } }); return mezclarPoses(b, s, a); } },
};
/** Qué puede hacer cada animal de pie o sentado. */
export function PROPIOS(E, sentado) {
  const p = E.rasgos.patron;
  if (sentado) return p === 'panda' ? ['mirar', 'bostezo'] : ['mirar', 'bostezo', 'rascarse', ...(p === 'cabrito' ? [] : ['asearse'])];
  return ['mirar', 'olfatear', 'estirarse', ...(p === 'panda' ? ['bostezo'] : ['rascarse', 'perseguirse'])];
}
/** Se deja acariciar: ojos cerrados, cabeza contra la mano y cola contenta. `l`: de qué lado está la mano. */
export function mimar(b, m, t, l, est) {
  const d = est === 'dormida', z = sin(t * 3.4); b.ojo.abre *= 1 - m; b.cabeza.yaw = mezcla(b.cabeza.yaw, l * 0.2, m * 0.7);
  if (!d) { b.cabeza.pitch = mezcla(b.cabeza.pitch, -0.2 + z * 0.05, m); b.cabeza.y += m * (0.8 + z * 0.7); b.cabeza.x += m * l * 1.6; b.cuerpo.roll += m * (l * 0.06 + z * 0.03); b.boca.abre = Math.max(b.boca.abre, m * 0.18); b.cola.alza = mezcla(b.cola.alza, 0.8, m * (est === 'sentada' ? 0.3 : 0.8)); }
  b.cabeza.roll += m * (l * 0.16 + z * 0.07); b.cola.lado = mezcla(b.cola.lado, sin(t * (d ? 3 : 11)) * 0.7, m * (d ? 0.3 : 1)); b.orejas.alza = mezcla(b.orejas.alza, 0.45, m); b.orejas.aleteo += m * z * 0.15; b.fx.amor = m; b.fx.fase = t; return b;
}

export const ACCIONES = {
  ...PROPIAS,
  picotazo: { dur: 0.42, parcial: true, pose(t, b, { mira }) { // zarpazo
    const at = pulso(t, 0, 0.14), g = pulso(t, 0.08, 0.4), m = mira?.punto ?? { y: 26, z: 34 };
    b.pataDI = { x: mezcla(b.pataDI.x, -3, g), y: mezcla(b.pataDI.y + at * 9, m.y, g), z: mezcla(b.pataDI.z - at * 3, m.z - 8, g) }; b.patas.estira = 1 + g * 0.35;
    b.cuerpo.pitch -= g * 0.26 + at * 0.06; b.cuerpo.y += g * 1.6; b.cuerpo.roll -= g * 0.08; b.cabeza.y += g * 1.5; b.cabeza.z -= g * 3; b.cabeza.yaw *= 1 - g; b.ojo.abre = 1; b.orejas.alza = 1 - g * 0.5; return b; } },
  aletazo: { dur: 0.95, parcial: true, pose(t, b) { // se sacude de la cabeza a la cola
    const a = pulso(t, 0, 0.7), c = pulso(t, 0.18, 0.95), s = sin(t * 46);
    b.cabeza.roll += s * a * 0.55; b.cabeza.yaw *= 1 - a; b.cabeza.y -= a * 2; b.cuerpo.roll += sin(t * 46 - 1.4) * c * 0.3; b.orejas.aleteo = s * a * 1.5; b.orejas.alza = 1 - a * 0.7; b.ojo.abre = 1 - a; b.cola.lado = sin(t * 46 - 2.6) * c * 0.9; return b; } },
  salto: { dur: 0.85, pose(t) {
    const q = limita((t - 0.15) / 0.5, 0, 1), h = 4 * q * (1 - q), ag = pulso(t, 0, 0.18) + pulso(t, 0.63, 0.85) * 0.8;
    return aplicar(reposo(), { raiz: { y: h * 30 }, cuerpo: { baja: ag * 0.45, pitch: -0.25 * cos(q * PI) * (q > 0 && q < 1 ? 1 : 0) }, cabeza: { y: -ag * 2 + h * 2, pitch: -0.15 * h }, pataDI: { y: h * 6, z: h * 7 }, pataDD: { y: h * 7, z: h * 5 }, pataTI: { y: h * 3, z: -h * 8 }, pataTD: { y: h * 2, z: -h * 7 }, orejas: { alza: 1 - h * 0.5 }, boca: { abre: h * 0.7 }, cola: { alza: 0.3 + h * 0.7 } }); } },
  canto: { dur: 1.15, parcial: true, pose(t, b) {
    const a = tramo(t, 0, 0.12) * (1 - tramo(t, 0.95, 1.15)), v = abs(sin(t * 8.2));
    b.boca.abre = a * (0.25 + 0.75 * v); b.cabeza.pitch = mezcla(b.cabeza.pitch, -0.26 - v * 0.12, a); b.cabeza.y += a * v * 1.6; b.cabeza.yaw *= 1 - a; b.cola.lado = sin(t * 16) * a; b.orejas.alza = 1; b.fx.canto = a; b.fx.fase = t; return b; } },
  cortejo: { dur: 3.6, pose: (t, b, { especie }) => GRACIAS[especie.rasgos.gracia](t, b, especie) },
  caida: { dur: 4, pose(t, b, { especie }) {
    const g = 1 - Math.pow(1 - limita(t / 1.05, 0, 1), 2), k = tramo(t, 0.95, 1.3) * (1 - tramo(t, 3.15, 3.75)), p = pulso(t, 1.3, 3.1), z = sin(t * 11), H = alturas(especie);
    const pat = (s, f) => ({ x: 0, y: k * (3 + f * z * 2 * p), z: s * k * 3 + f * z * 5 * p });
    return aplicar(reposo(), { raiz: { yaw: g * TAU * 2 + sin(t * 5) * 0.12 * (1 - k), roll: k * 1.62, y: -k * H.costado + pulso(t, 1.3, 1.55) * 3 }, cabeza: { x: -k * 3, y: -k * 5, z: k * 2, roll: sin(t * 8) * 0.28 * (1 - k) - k * 0.2 }, pataDI: pat(1, 1), pataDD: pat(1, -1), pataTI: pat(-1, -1), pataTD: pat(-1, 1), ojo: { mareo: t > 0.3 && t < 3.5 ? 1 : 0 }, boca: { abre: 0.7 * k }, orejas: { alza: 0.6 }, cola: { alza: 0, lado: 0.3, curva: 0 }, fx: { estrellas: k, fase: t } }); } },
  despertar: { dur: 1.1, pose(t) { // se despereza estirando las patas delanteras
    const s = tramo(t, 0.05, 0.4), e = pulso(t, 0.25, 1.1);
    return aplicar(reposo(), { cuerpo: { baja: 1 - s, pitch: e * 0.32, y: -e * 1.5 }, cabeza: { y: mezcla(-9.5, 0, s) - e * 5, z: 2.5 * (1 - s) + e * 2, pitch: -e * 0.45 }, pataDI: { z: 6 * (1 - s) + e * 9 }, pataDD: { z: 6 * (1 - s) + e * 9 }, pataTI: { z: 6 * (1 - s) }, pataTD: { z: 6 * (1 - s) }, ojo: { abre: s * (1 - e * 0.9) }, boca: { abre: e }, orejas: { alza: 0.5 + s * 0.5 - e * 0.4 }, cola: { alza: e } }); } },
};
