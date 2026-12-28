// Una pose es solo un conjunto de números: no sabe nada de dibujo.
// Ejes locales: x = lateral, y = arriba, z = hacia delante. Ángulos en radianes.
export const GRADOS = Math.PI / 180;
export const INCLINACION = 27 * GRADOS; // desde cuánta altura se mira la escena

export const reposo = () => ({
  raiz: { y: 0, pitch: 0, roll: 0, yaw: 0, pivote: 30 },
  cuerpo: { y: 0, pitch: -0.1, roll: 0 },
  cabeza: { x: 0, y: 61, z: 21, yaw: 0, pitch: 0.05, roll: 0 },
  pataI: { x: 4.6, y: 0, z: 1 },
  pataD: { x: -4.6, y: 0, z: 1 },
  patas: { visible: 1, rodilla: 0, punta: 0 },
  alaI: { abre: 0, sube: 0 },
  alaD: { abre: 0, sube: 0 },
  cola: { pitch: 0.12, abanico: 0 },
  ojo: { abre: 1, mareo: 0 },
  pico: { abre: 0 },
  cresta: { alza: 0.25 },
  gala: { n: 0 },
  bola: { n: 0 },
  sombra: { n: 1 },
  fx: { zzz: 0, estrellas: 0, canto: 0, carga: 0, polvo: 0, amor: 0, fase: 0 },
});

/** Copia `cambios` sobre `pose` (dos niveles) y la devuelve. */
export function aplicar(pose, cambios) {
  for (const g in cambios) Object.assign(pose[g], cambios[g]);
  return pose;
}

export const limita = (v, a, b) => Math.min(b, Math.max(a, v));
export const mezcla = (a, b, t) => a + (b - a) * t;
export const suave = (t) => { t = limita(t, 0, 1); return t * t * (3 - 2 * t); };
export const anguloCorto = (a) => Math.atan2(Math.sin(a), Math.cos(a));

const PAREJAS = [['pataDI', 'pataDD'], ['pataTI', 'pataTD'], ['pataI', 'pataD'], ['alaI', 'alaD'], ['brazoI', 'brazoD']];
/** La misma pose vista en un espejo: lo que hacía con la izquierda lo hace con la derecha. */
export function espejo(p) {
  const r = {}; for (const g in p) r[g] = { ...p[g] };
  for (const [a, b] of PAREJAS) if (r[a] && r[b]) [r[a], r[b]] = [r[b], r[a]];
  for (const g in r) { if ('x' in r[g]) r[g].x = -r[g].x; if (g !== 'raiz' && 'yaw' in r[g]) r[g].yaw = -r[g].yaw; if ('roll' in r[g]) r[g].roll = -r[g].roll; if ('lado' in r[g]) r[g].lado = -r[g].lado; }
  r.raiz.yaw = -r.raiz.yaw; return r;
}

export function mezclarPoses(a, b, t) {
  if (t >= 1) return b;
  const r = {};
  for (const g in b) {
    r[g] = {};
    for (const k in b[g]) {
      const giro = g === 'raiz' && (k === 'pitch' || k === 'roll' || k === 'yaw');
      r[g][k] = giro ? a[g][k] + anguloCorto(b[g][k] - a[g][k]) * t : mezcla(a[g][k], b[g][k], t);
    }
  }
  return r;
}
