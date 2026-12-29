// Polvo, tierra y marcas de frenada. Vive en el suelo, en píxeles de escritorio: se queda por donde
// pasó la mascota en vez de ir pegado a ella. No depende de Electron: se puede probar con Node.
import { limita, mezcla, INCLINACION } from './pose.mjs';
const ST = Math.sin(INCLINACION), CT = Math.cos(INCLINACION), TAU = Math.PI * 2;
export const MAXIMO = 140; // partículas a la vez
const COLOR = { borde: '#9c7f55', base: '#dcc497', luz: '#f3e6c6', tierra: '#8a6844', raya: '#5b4630' };

/** Dónde está cada pata en reposo, respecto al centro: [clave de la pose, x, z]. */
export function patasDe(E) {
  const M = E?.medidas; if (E?.cuerpo === 'cuadrupedo') return [['pataDI', M.xPata, M.zDel], ['pataDD', -M.xPata, M.zDel], ['pataTI', M.xPata, M.zTras], ['pataTD', -M.xPata, M.zTras]];
  if (E?.cuerpo === 'dino') return [['pataI', M.xPata, -1], ['pataD', -M.xPata, -1]]; return [['pataI', 0, 0], ['pataD', 0, 0]]; // las del ave ya vienen completas
}

export class Polvo {
  constructor(azar = Math.random) { this.azar = azar; this.lista = []; this.arriba = {}; this.resto = 0; this.huella = {}; this.aire = false; }
  get vivo() { return this.lista.length > 0; }
  mete(p) { if (this.lista.length >= MAXIMO) this.lista.shift(); this.lista.push({ t: 0, h: 0, vx: 0, vy: 0, vh: 0, ...p }); }
  /** Nubecilla redonda que se abre, frena y se encoge. (dx, dy): hacia dónde sale despedida. */
  nube(x, y, e, r, dx = 0, dy = 0) {
    // Una grande abajo y varias pequeñas alrededor y por encima, que duran distinto: así se deshace como una nube
    const a = this.azar; for (let i = 0; i < 3; i++) { const g = i ? mezcla(0.4, 0.75, a()) : 1; this.mete({ c: 'nube', x: x + (a() - 0.5) * (i ? 9 : 2) * e, y: y + (a() - 0.5) * 2.5 * e, h: i ? a() * r * 1.5 * e : 0, r: r * e * g, vx: dx * mezcla(0.6, 1.5, a()) + (a() - 0.5) * 34 * e, vy: dy + (a() - 0.5) * 9 * e, vh: mezcla(10, 46, a()) * e, d: mezcla(0.3, 0.42 + 0.3 * g, a()) }); }
  }
  /** Terrón que salta y cae. */
  terron(x, y, e, dx, dy) { const a = this.azar; this.mete({ c: 'tierra', x, y, r: mezcla(0.7, 1.5, a()) * e, vx: dx * mezcla(0.6, 1.4, a()) + (a() - 0.5) * 30 * e, vy: dy + (a() - 0.5) * 14 * e, vh: mezcla(55, 120, a()) * e, d: mezcla(0.35, 0.6, a()) }); }

  /** Avanza el polvo y crea el nuevo según lo que hace la mascota en este instante. `d` es lo que devuelve Controlador.paso. */
  paso(dt, d, E, e) {
    for (const p of this.lista) {
      p.t += dt; if (p.c === 'raya') continue; const f = Math.exp(-dt * (p.c === 'nube' ? 5 : 1.2)); p.vx *= f; p.vy *= f; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.c === 'nube') { p.vh *= f; p.h += p.vh * dt; } else { p.vh -= 420 * e * dt; p.h += p.vh * dt; if (p.h < 0) { p.h = 0; p.vh *= -0.3; p.vx *= 0.5; } }
    }
    this.lista = this.lista.filter((p) => p.t < p.d);
    if (!d) return;
    const P = d.pose, v = Math.hypot(d.vx, d.vy / ST) / e, ux = d.vx / (Math.hypot(d.vx, d.vy) || 1), uy = d.vy / (Math.hypot(d.vx, d.vy) || 1), s = Math.sin(P.raiz.yaw), c = Math.cos(P.raiz.yaw), a = this.azar;
    // Porrazo contra un borde: nubes que salen hacia dentro y a los lados
    for (const g of d.golpes ?? []) for (let i = 0, n = 3 + Math.round(g.f * 5); i < n; i++) { const l = (a() - 0.5) * 2; this.nube(g.x + (g.ny ? l * 14 * e : 0), g.y + (g.nx ? l * 14 * e : 0), e, 1.8 + g.f * 2.6, (g.nx * mezcla(20, 120, a()) + (g.ny ? l * 210 : 0)) * e * (0.4 + g.f), (g.ny * mezcla(10, 60, a()) + (g.nx ? l * 190 : 0)) * e * (0.4 + g.f)); }
    if (P.libre) { this.huella = {}; this.arriba = {}; this.aire = false; return; }
    const enSuelo = P.raiz.y < 1.5, derrapa = d.estado === 'derrape', corre = ['corre', 'vuelo'].includes(d.estado) || derrapa;
    // El ave en pleno vuelo no levanta polvo; los demás, al caer de cada salto
    const pisa = enSuelo && P.patas.visible > 0.5, fuerza = limita((v - 130) / 330, 0, 1);
    for (const [k, x0, z0] of patasDe(E)) {
      const q = P[k], X = x0 + q.x, Z = z0 + q.z, x = d.x + (X * c + Z * s) * e, y = d.y + (-X * s + Z * c) * ST * e, alta = q.y > 1.2 || !pisa;
      if (derrapa && !alta) {
        // Marca de frenada: un trazo por pata que se alarga mientras resbala
        const h = this.huella[k]; if (v > 50) { if (!h || h.t >= h.d) { this.mete({ c: 'raya', x, y, x2: x, y2: y, r: 1.5 * e, d: 1.1 }); this.huella[k] = this.lista.at(-1); } else { h.x2 = x; h.y2 = y; h.t = 0; } }
      } else this.huella[k] = null;
      if (this.arriba[k] && !alta && corre && fuerza > 0.05) { // pisada: polvo hacia atrás y algún terrón
        for (let i = 0, n = 1 + (a() < fuerza * 0.7); i < n; i++) this.nube(x, y, e, 1.4 + fuerza * 1.5, -ux * v * 0.14 * e, -uy * v * 0.1 * e);
        if (a() < fuerza * 0.8) this.terron(x, y, e, -ux * v * 0.3 * e, -uy * v * 0.2 * e);
      }
      this.arriba[k] = alta;
    }
    // Chorro continuo: al derrapar sale hacia donde resbala; en los gestos (saltos, pisotón…) sale alrededor
    const gesto = !corre && enSuelo ? limita(P.fx.polvo, 0, 1.6) : 0, ritmo = derrapa ? 46 * limita(v / 300, 0.1, 1) : gesto > 0.25 ? 13 * gesto : 0;
    this.resto = ritmo ? this.resto + ritmo * dt : 0;
    while (this.resto >= 1) {
      this.resto--;
      if (derrapa) { const lado = (a() - 0.5) * 16 * e, del = (6 + a() * 8) * e; this.nube(d.x + ux * del - uy * lado, d.y + uy * del * 0.6 + lado * 0.3, e, 2.6 + 2 * limita(v / 350, 0, 1), ux * v * 0.55 * e, uy * v * 0.4 * e); if (a() < 0.35) this.terron(d.x + ux * del, d.y + uy * del, e, ux * v * 0.6 * e, uy * v * 0.4 * e); }
      else { const g = a() * TAU, R = 9 * e; this.nube(d.x + Math.cos(g) * R, d.y + Math.sin(g) * R * ST, e, 1.8 + gesto, Math.cos(g) * 60 * e, Math.sin(g) * 26 * e); }
    }
    // Caída tras un salto o un vuelo
    if (this.aire && enSuelo && !P.bola.n) for (let i = 0; i < 7; i++) { const g = i / 7 * TAU + a(); this.nube(d.x + Math.cos(g) * 7 * e, d.y + Math.sin(g) * 7 * ST * e, e, 2.4, Math.cos(g) * 95 * e + d.vx * 0.15, Math.sin(g) * 40 * e + d.vy * 0.15); }
    this.aire = P.raiz.y > 8;
  }
  /** Caja que ocupa el polvo, en píxeles de escritorio. */
  caja() { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of this.lista) { const r = p.r * 1.6 + 3; a = Math.min(a, p.x - r, (p.x2 ?? p.x) - r); c = Math.max(c, p.x + r, (p.x2 ?? p.x) + r); b = Math.min(b, p.y - p.h - r, (p.y2 ?? p.y) - r); d = Math.max(d, p.y + r, (p.y2 ?? p.y) + r); } return { x: a, y: b, w: c - a, h: d - b }; }
}

/** Pinta una lista de partículas. El lienzo debe estar en píxeles de escritorio. */
export function dibujarPolvo(ctx, lista, e = 1) {
  if (!lista.length) return; ctx.save(); ctx.lineCap = 'round';
  for (const p of lista) if (p.c === 'raya') { ctx.globalAlpha = 0.38 * (1 - Math.pow(p.t / p.d, 2)); ctx.strokeStyle = COLOR.raya; ctx.lineWidth = p.r; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x2, p.y2); ctx.stroke(); }
  // Las nubes se funden entre sí: primero todos los bordes, luego los rellenos y al final los brillos
  const N = []; for (const p of lista) if (p.c === 'nube') { const q = p.t / p.d, k = q < 0.22 ? mezcla(0.45, 1.25, q / 0.22) : 1.25 * Math.sqrt(Math.max(0, 1 - (q - 0.22) / 0.78)); if (p.r * k > 0.35 * e) N.push([p.x, p.y - p.h * CT - p.r * k * 0.5, p.r * k]); }
  const capa = (color, f) => { ctx.fillStyle = color; ctx.beginPath(); for (const n of N) { const [x, y, r] = f(n); if (r <= 0) continue; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); } ctx.fill(); };
  ctx.globalAlpha = 1; capa(COLOR.borde, ([x, y, r]) => [x, y, r + 0.5 * e]); capa(COLOR.base, (n) => n); capa(COLOR.luz, ([x, y, r]) => [x - r * 0.16, y - r * 0.24, r * 0.68]);
  for (const p of lista) if (p.c === 'tierra') { const k = 1 - Math.pow(p.t / p.d, 3); ctx.fillStyle = COLOR.tierra; ctx.beginPath(); ctx.arc(p.x, p.y - p.h * CT, p.r * k, 0, TAU); ctx.fill(); }
  ctx.restore();
}
