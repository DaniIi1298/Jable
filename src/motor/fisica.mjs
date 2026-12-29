// Física de la mascota cuando la coges: cuelga de la mano como un péndulo, vuela si la lanzas y rebota en los
// bordes del monitor. En píxeles de escritorio y sin Electron: se puede probar con Node.
import { limita, anguloCorto } from './pose.mjs';
const { sin, cos, exp, abs, hypot, sign, PI } = Math, TAU = PI * 2;

export const FISICA = {
  gravedad: 2600, rebote: 0.6, roce: 0.84, tope: 3600, // px/s², energía que conserva al rebotar, y velocidad máxima
  posar: 260,     // px/s: si la sueltas más despacio que esto, se posa donde está
  golpe: 260,     // px/s contra un borde para que cuente como golpe
  aturde: 1150,   // px/s: un golpe así la deja viendo estrellas
  paso: 1 / 240,
};
const muelle = (v, k, c, dt, q, a) => { q[v] = (q[v] + (-k * q[a] - c * q[v]) * dt); q[a] += q[v] * dt; };

export class Libre {
  /** (x, y): centro del cuerpo; `r`: su radio; `alto`: del centro a los pies; `L`: { x, y, w, suelo } del monitor. */
  constructor({ x, y, r, alto, e = 1, L, azar = Math.random }) {
    Object.assign(this, { x, y, r, alto, e, L, azar, vx: 0, vy: 0, ang: 0, va: 0, modo: 'colgar', t: 0, tModo: 0, peor: 0, tGolpe: -9, golpes: [], fin: false });
    this.est = 0; this.vest = 0; this.ap = 0; this.vap = 0; this.eje = 'y'; // estirón a lo largo del cuerpo y aplastón contra un borde
    this.mano = null; this.hist = [];
  }
  pasa(modo) { this.modo = modo; this.tModo = 0; }
  /** Lleva la mano a (x, y). */
  llevar(x, y) { if (!this.mano) this.mano = { x, y, sx: x, sy: y, vx: 0, vy: 0 }; else { this.mano.x = x; this.mano.y = y; } }
  /** Velocidad de la mano en la última décima de segundo. */
  impulso() { const h = this.hist.filter((p) => this.t - p.t < 0.1), a = h[0], b = h.at(-1); if (!a || b.t - a.t < 0.012) return { x: 0, y: 0 }; return { x: (b.x - a.x) / (b.t - a.t), y: (b.y - a.y) / (b.t - a.t) }; }
  soltar() {
    const F = FISICA, v = this.impulso(), n = hypot(v.x, v.y); this.mano = null; this.peor = 0;
    if (n < F.posar) { this.suave = true; this.vx = limita(v.x, -90, 90); this.vy = 0; this.sueloPropio = Math.min(this.L.suelo, this.y + this.alto + 14 * this.e); }
    else { const k = Math.min(1, F.tope / n); this.suave = false; this.vx = v.x * k; this.vy = v.y * k; this.va = limita(this.va * 0.6 + v.x * 0.0045, -22, 22); }
    this.pasa('aire'); return !this.suave;
  }
  get suelo() { return this.suave ? this.sueloPropio : this.L.suelo; }
  golpe(vn, nx, ny, x, y) {
    if (vn < FISICA.golpe * 0.5) return; const f = limita(vn / 2400, 0, 1);
    this.eje = nx ? 'x' : 'y'; this.vap = -Math.max(3.4, 13 * f); this.peor = Math.max(this.peor, vn);
    if (this.suave || vn < FISICA.golpe || this.t - this.tGolpe < 0.09) return; this.tGolpe = this.t; this.golpes.push({ x, y, nx, ny, f });
  }

  paso(dt) {
    this.golpes = []; this.tModo += dt;
    if (this.mano) { this.hist.push({ t: this.t + dt, x: this.mano.x, y: this.mano.y }); if (this.hist.length > 24) this.hist.shift(); }
    const n = Math.max(1, Math.ceil(dt / FISICA.paso)), h = dt / n;
    for (let i = 0; i < n && !this.fin; i++) { this.t += h; this[this.modo](h); muelle('vest', 420, 13, h, this, 'est'); muelle('vap', 560, 17, h, this, 'ap'); this.est = limita(this.est, -0.24, 0.3); this.ap = limita(this.ap, -0.46, 0.22); }
    if (!this.mano) this.hist = [];
  }

  /** Cuelga de la mano. El tirón de la mano la balancea y la estira. */
  colgar(h) {
    const M = this.mano, F = FISICA, k = 1 - exp(-h * 45), ax0 = M.vx, ay0 = M.vy; M.sx += (M.x - M.sx) * k; M.sy += (M.y - M.sy) * k;
    M.vx += ((M.x - M.sx) * 45 - M.vx) * k; M.vy += ((M.y - M.sy) * 45 - M.vy) * k;
    const ax = limita((M.vx - ax0) / h, -26000, 26000), ay = limita((M.vy - ay0) / h, -26000, 26000), largo = 44 * Math.max(0.8, this.e);
    this.va += ((ax * cos(this.ang) + (ay - F.gravedad) * sin(this.ang)) / largo - this.va * 2.4) * h; this.va = limita(this.va, -26, 26); this.ang += this.va * h;
    this.vest += -(ay * cos(this.ang) - ax * sin(this.ang)) * 0.009 * h;
    const l = 17 * this.e; let x = M.x - sin(this.ang) * l, y = M.y + cos(this.ang) * l; if (this.tModo < 0.14) { const c = 1 - exp(-h * 38); x = this.x + (x - this.x) * c; y = this.y + (y - this.y) * c; } const L = this.L, r = this.r * 0.8;
    // Al apretarla contra un borde se chafa, aunque la mano siga
    for (const [c, nx, ny, lim, v] of [[x < L.x + r, 1, 0, L.x + r, -M.vx], [x > L.x + L.w - r, -1, 0, L.x + L.w - r, M.vx], [y < L.y + r, 0, 1, L.y + r, -M.vy], [y > L.suelo - r, 0, -1, L.suelo - r, M.vy]]) {
      const clave = `${nx},${ny}`; this.toca ??= new Set(); if (!c) { this.toca.delete(clave); continue; }
      if (nx) x = lim; else y = lim; if (this.toca.has(clave)) continue; this.toca.add(clave);
      if (v > 0) { this.golpe(v, nx, ny, nx ? lim - nx * r : x, ny ? lim - ny * r : y); this.va = -this.va * 0.5 + (nx ? sign(nx) : 0) * limita(v / 260, 0, 9); }
    }
    this.vx = (x - this.x) / h; this.vy = (y - this.y) / h; this.x = x; this.y = y;
  }
  aire(h) {
    const F = FISICA, L = this.L, r = this.r; this.vy += F.gravedad * h; const v = hypot(this.vx, this.vy); if (v > F.tope) { this.vx *= F.tope / v; this.vy *= F.tope / v; }
    this.x += this.vx * h; this.y += this.vy * h;
    if (this.suave) { this.ang = anguloCorto(this.ang); this.va += (-190 * this.ang - 20 * this.va) * h; }
    this.ang += this.va * h;
    const alto = this.suave ? this.alto : r, s = this.suelo;
    if (this.x < L.x + r || this.x > L.x + L.w - r) { const n = this.x < L.x + r ? 1 : -1, vn = -this.vx * n; this.x = n > 0 ? L.x + r : L.x + L.w - r; if (vn > 0) { this.vx = -this.vx * F.rebote; this.vy *= F.roce; this.va = this.va * 0.4 + n * limita(vn / 170, 1, 13); this.golpe(vn, n, 0, this.x - n * r, this.y); } }
    if (this.y < L.y + r && this.vy < 0) { const vn = -this.vy; this.y = L.y + r; this.vy = vn * F.rebote; this.vx *= F.roce; this.va *= -0.6; this.golpe(vn, 0, 1, this.x, L.y); }
    if (this.y > s - alto) {
      const vn = this.vy; this.y = s - alto; if (vn > 0) this.golpe(vn, 0, -1, this.x, s);
      if (this.suave) { this.vy = 0; this.vx = 0; this.vap = Math.min(this.vap, -3); return this.pasa('levanta'); }
      this.vy = vn > 190 ? -vn * F.rebote : 0; this.vx *= vn > 190 ? F.roce : 1;
      if (!this.vy) { this.vx *= exp(-h * 2.4); this.va += (this.vx / r - this.va) * (1 - exp(-h * 14)); } else this.va = this.va * 0.35 + this.vx / r * 0.65;
      // Se acaba de parar: si iba fuerte se queda tumbada de lado; si no, cae de pie
      if (!this.vy && abs(this.vx) < 55) { this.aturdida = this.peor > F.aturde; this.meta = this.aturdida ? Math.round((this.ang - PI / 2) / PI) * PI + PI / 2 : Math.round(this.ang / TAU) * TAU; this.vx = 0; this.pasa('tumbada'); }
    }
  }
  tumbada(h) {
    this.va += (-150 * (this.ang - this.meta) - 15 * this.va) * h; this.ang += this.va * h; this.y = this.L.suelo - this.r;
    if (this.tModo > (this.aturdida ? 1.7 : 0.12)) { this.meta = Math.round(this.ang / TAU) * TAU; this.desde = { ang: this.ang, y: this.y }; this.pasa('levanta'); }
  }
  /** Se pone de pie con un saltito. */
  levanta(h) {
    if (this.suave) { this.va += (-190 * this.ang - 20 * this.va) * h; this.ang += this.va * h; if (this.tModo > 0.3) this.fin = true; return; }
    const q = limita(this.tModo / 0.38, 0, 1), s = q * q * (3 - 2 * q); this.ang = this.desde.ang + (this.meta - this.desde.ang) * s; this.va = 0;
    this.y = this.desde.y + (this.L.suelo - this.alto - this.desde.y) * s - sin(q * PI) * 15 * this.e; if (q >= 1) { this.vap = -4; this.fin = true; }
  }
  /** Transformación para el dibujo: giro y estirones. `pivote`: del suelo al centro, en unidades. */
  forma(pivote) { const a = this.ap, l = this.est; return { giro: this.ang, ex: this.eje === 'x' ? 1 + a : 1 - a * 0.55, ey: this.eje === 'y' ? 1 + a : 1 - a * 0.55, lx: 1 - l * 0.6, ly: 1 + l, pivote }; }
}
