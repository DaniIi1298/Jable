// Las cosas con las que juega la mascota: la pelota, y la papelera con sus papeles. Viven en píxeles de escritorio,
// como el polvo. No depende de Electron: se puede probar con Node.
import { limita, mezcla, suave, INCLINACION } from './pose.mjs';
const CT = Math.cos(INCLINACION), { sin, cos, exp, abs, hypot, max, min, PI } = Math, TAU = PI * 2;
export const PELOTA = { radio: 8.5, gravedad: 1900, rebote: 0.74, tope: 3000 };
const COLOR = { crema: '#fffaf0', tinta: '#2b2422', cubo: '#4f9aa0', cuboOsc: '#357980', cuboLuz: '#7dbcc0', papel: '#fffdf6', papelOsc: '#dccaa8', bola: '#d9622b', bolaOsc: '#a9471a' };
export const EFECTOS = ['vuela', 'aplasta', 'vuelca', 'escarba', 'sopla', 'muerde'];

export class Cosas {
  constructor(azar = Math.random) { this.azar = azar; this.pelota = null; this.cubo = null; this.papeles = []; this.t = 0; this.eventos = []; }
  /** ¿Se mueve algo? Si no, no hace falta volver a dibujar. */
  get vivo() { const p = this.pelota; return !!this.cubo || this.papeles.length > 0 || !!(p && (p.mano || !p.parada)); }

  // ---- pelota ----
  sacarPelota(x, y, e, L) { this.pelota = { c: 'pelota', x, y, r: PELOTA.radio * e, vx: (this.azar() < 0.5 ? -1 : 1) * 160, vy: -420, ang: 0, L, mano: false, parada: false, hist: [], bote: 0 }; }
  guardarPelota() { this.pelota = null; }
  /** La pelota crece y encoge con la mascota. */
  medirPelota(e) { const p = this.pelota, r = PELOTA.radio * e; if (p && p.r !== r) { p.r = r; p.parada = false; } }
  sobrePelota(x, y) { const p = this.pelota; return !!p && hypot(x - p.x, y - p.y) < p.r * 1.35 + 3; }
  cogerPelota() { const p = this.pelota; p.mano = true; p.parada = false; p.hist = []; }
  /** Suelta la pelota con la velocidad de la mano. */
  soltarPelota() {
    const p = this.pelota, h = p.hist.filter((q) => this.t - q.t < 0.1), a = h[0], b = h.at(-1), d = a ? b.t - a.t : 0; p.mano = false;
    p.vx = d > 0.012 ? (b.x - a.x) / d : 0; p.vy = d > 0.012 ? (b.y - a.y) / d : 0; const n = hypot(p.vx, p.vy); if (n > PELOTA.tope) { p.vx *= PELOTA.tope / n; p.vy *= PELOTA.tope / n; }
  }
  empujar(vx, vy) { const p = this.pelota; if (!p || p.mano) return; p.vx = vx; p.vy = vy; p.parada = false; }
  pasoPelota(dt, r) {
    const p = this.pelota, L = p.L; if (p.mano) { const x = limita(r.x, L.x + p.r, L.x + L.w - p.r), y = limita(r.y, L.y + p.r, L.suelo - p.r); p.ang += (x - p.x) / p.r; p.x = x; p.y = y; p.hist.push({ t: this.t, x: r.x, y: r.y }); if (p.hist.length > 24) p.hist.shift(); return; }
    if (p.parada) return;
    for (let i = 0, n = Math.ceil(dt * 240), h = dt / n; i < n; i++) {
      p.vy += PELOTA.gravedad * h; p.x += p.vx * h; p.y += p.vy * h; const bota = (v) => { if (v > 240 && this.t - p.bote > 0.05) { p.bote = this.t; this.eventos.push(['bote', limita(v / 1400, 0.1, 1)]); } };
      if (p.x < L.x + p.r) { p.x = L.x + p.r; bota(-p.vx); p.vx = abs(p.vx) * PELOTA.rebote; } else if (p.x > L.x + L.w - p.r) { p.x = L.x + L.w - p.r; bota(p.vx); p.vx = -abs(p.vx) * PELOTA.rebote; }
      if (p.y < L.y + p.r && p.vy < 0) { p.y = L.y + p.r; bota(-p.vy); p.vy = -p.vy * PELOTA.rebote; }
      if (p.y > L.suelo - p.r) { p.y = L.suelo - p.r; bota(p.vy); p.vy = p.vy > 110 ? -p.vy * PELOTA.rebote : 0; p.vx *= p.vy ? 0.97 : exp(-h * 0.9); }
      p.ang += p.vx * h / p.r;
    }
    if (!p.vy && abs(p.vx) < 9) { p.vx = 0; p.parada = true; }
  }

  // ---- papelera ----
  /**
   * Pone la papelera con la base en (x, y). `L`: monitor. Con `casa` es el icono del escritorio: { x, y, e, img, parche, lleno }.
   * Sale de su sitio de un salto, y al acabar vuelve a él. `lleno`: cómo tiene que quedar al volver.
   */
  ponerCubo(x, y, e, L, casa = null) {
    this.ponerDibujado(casa ? casa.x : x, casa ? casa.y : y, casa ? casa.e : e, L); if (!casa) return; const c = this.cubo; c.casa = casa; c.k = 1;
    if (Math.hypot(x - casa.x, y - casa.y) > 2) c.viaje = { x0: casa.x, y0: casa.y, h0: 0, a0: 0, x, y, t: -0.4, dur: 0.42, alto: 26 * casa.e };
  }
  ponerDibujado(x, y, e, L) { this.cubo = { c: 'cubo', x, y, e, L, t: 0, h: 0, vx: 0, vh: 0, ang: 0, va: 0, sy: 1, vsy: 0, k: 0, llena: 1, tapa: { h: 0, x: 0, ang: 0, vh: 0, vx: 0, va: 0, suelta: false }, efecto: null, dir: 1, resto: 0 }; }
  /** La mascota le da. `dir`: hacia dónde sale (-1 izquierda, 1 derecha). */
  golpear(efecto, dir) {
    const c = this.cubo; if (!c || c.efecto) return; if (c.viaje) { c.x = c.viaje.x; c.y = c.viaje.y; c.h = c.ang = 0; c.viaje = null; } const e = c.e; c.efecto = efecto; c.dir = dir; c.tE = 0; const T = c.tapa; T.suelta = !c.casa; // el icono de Windows no tiene tapa
    const tapa = (vx, vh, va) => { T.vx = vx * e; T.vh = vh * e; T.va = va; };
    if (efecto === 'vuela') { c.vx = dir * 430 * e; c.vh = 330 * e; c.va = dir * 10; tapa(dir * 250, 520, dir * 15); this.lanzarPapeles(16, dir, 1); c.llena = 0; }
    else if (efecto === 'aplasta') { c.vsy = -16; tapa(dir * 190, 380, dir * 9); this.lanzarPapeles(9, -1, 0.9); this.lanzarPapeles(9, 1, 0.9); c.llena = 0; }
    else if (efecto === 'vuelca') { c.va = dir * 5; tapa(dir * 230, 200, dir * 8); }
    else if (efecto === 'muerde') tapa(dir * 150, 360, dir * 11);
    else tapa(dir * (efecto === 'sopla' ? 300 : 130), 420, dir * 12);
  }
  lanzarPapeles(n, dir, fuerza = 1, x = null, h = null) {
    const c = this.cubo, a = this.azar, e = c.e;
    for (let i = 0; i < n; i++) { if (this.papeles.length > 70) this.papeles.shift(); this.papeles.push({ c: 'papel', x: x ?? c.x + (a() - 0.5) * 14 * e, y: c.y + (a() - 0.3) * 7 * e, h: h ?? (c.h + mezcla(14, 26, a()) * e), vx: (dir * mezcla(40, 330, a()) + (a() - 0.5) * 90) * fuerza * e, vy: (a() - 0.5) * 50 * e, vh: mezcla(120, 420, a()) * fuerza * e, r: mezcla(2.3, 3.9, a()) * e, ang: a() * TAU, va: (a() - 0.5) * 22, hoja: a() < 0.5, t: 0, d: mezcla(1.5, 2.6, a()), e }); }
  }
  pasoCubo(dt) {
    const c = this.cubo, e = c.e, T = c.tapa; c.t += dt; if (!c.casa) { c.k = suave(c.t / 0.22); if (c.k < 1) c.k *= 1 + 0.35 * sin(c.k * PI); }
    if (!c.efecto && c.t > 14) c.adios ??= c.t; // nadie ha venido a vaciarla
    c.vsy += (-300 * (c.sy - (c.efecto === 'aplasta' && c.tE < 1.05 ? 0.34 : 1)) - 14 * c.vsy) * dt; c.sy = limita(c.sy + c.vsy * dt, 0.2, 1.35);
    if (c.viaje) {
      const V = c.viaje; V.t += dt; if (V.t < 0) c.ang = sin(V.t * 55) * 0.09 * (1 + V.t / 0.4); // tiembla antes de saltar
      else { const q = min(1, V.t / V.dur), s = q * q * (3 - 2 * q); c.x = V.x0 + (V.x - V.x0) * s; c.y = V.y0 + (V.y - V.y0) * s; c.h = V.h0 * (1 - s) + 4 * q * (1 - q) * V.alto; c.ang = V.a0 * (1 - s) + (V.vuelve ? 0 : sin(q * PI) * 0.25); if (q >= 1) { c.h = c.ang = 0; c.vsy = -4; c.viaje = null; this.eventos.push(['metal', 0.25]); if (V.vuelve) c.enCasa = c.t; } }
    }
    if (T.suelta) { T.vh -= 1150 * e * dt; T.x += T.vx * dt; T.h += T.vh * dt; T.ang += T.va * dt; const piso = -24 * e - c.h; if (T.h < piso && T.vh < 0) { T.h = piso; T.vh = -T.vh * 0.36; T.vx *= 0.55; T.va *= 0.4; if (abs(T.vh) < 40 * e) { T.vh = 0; T.va = 0; T.ang += (Math.round(T.ang / PI) * PI - T.ang) * 0.3; } else this.eventos.push(['tapa', 0.5]); } }
    if (c.efecto && !c.viaje && c.enCasa === undefined) {
      c.tE += dt; const emite = (ritmo, dir, f, x, h) => { c.resto += ritmo * dt; while (c.resto >= 1) { c.resto--; this.lanzarPapeles(1, dir, f, x, h); } };
      if (c.efecto === 'escarba') { if (c.tE < 1.6) { emite(20, -c.dir, 1.05); c.ang = sin(c.tE * 38) * 0.07; } else { c.ang *= exp(-dt * 12); c.llena = 0; } }
      else if (c.efecto === 'sopla') { if (c.tE < 1.5) { emite(19, c.dir, 1.25); c.ang = c.dir * (0.2 + sin(c.tE * 31) * 0.06); } else { c.ang *= exp(-dt * 9); c.llena = 0; } }
      else if (c.efecto === 'vuelca') {
        const antes = c.ang; c.va += c.dir * 34 * dt; c.ang += c.va * dt; if (c.tE < 0.75 && c.tE > 0.16) emite(30, c.dir, 0.8, c.x + c.dir * 20 * e, 9 * e); else if (c.tE > 0.75) c.llena = 0;
        if (abs(c.ang) > PI / 2) { c.ang = c.dir * PI / 2; if (abs(c.va) > 1.6 && abs(antes) < PI / 2) this.eventos.push(['metal', 0.7]); c.va *= -0.3; if (abs(c.va) < 0.6) c.va = 0; }
      }
      if (c.boca) { c.x = c.boca.x; c.h = c.boca.h; c.ang = c.boca.ang; emite(20, this.azar() < 0.5 ? -1 : 1, 0.85); if (c.boca.fin) { c.boca = null; c.vx = c.dir * 360 * e; c.vh = 300 * e; c.va = c.dir * 9; c.volando = true; c.llena = 0; } }
      if (c.efecto === 'vuela' || c.volando) {
        c.vh -= 1150 * e * dt; c.x += c.vx * dt; c.h += c.vh * dt; c.ang += c.va * dt; const m = 13 * e;
        if (c.x < c.L.x + m || c.x > c.L.x + c.L.w - m) { c.x = limita(c.x, c.L.x + m, c.L.x + c.L.w - m); c.vx *= -0.6; c.va *= -0.6; this.eventos.push(['metal', 0.8]); }
        if (c.h < 0) { c.h = 0; if (c.vh < -110 * e) { this.eventos.push(['metal', limita(-c.vh / (420 * e), 0.2, 1)]); c.vsy = -3; } c.vh = c.vh < -110 * e ? -c.vh * 0.42 : 0; c.vx *= 0.6; c.va = c.vh ? c.va * 0.7 : 0; if (!c.vh) { const q = Math.round(c.ang / (PI / 2)) * PI / 2; c.ang += (q - c.ang) * (1 - exp(-dt * 14)); } }
      }
      if (c.tE > (c.casa ? 2.9 : 3.5)) c.adios ??= c.t;
    }
    if (c.casa) {
      // Vuelve a su sitio y ahí el de verdad toma el relevo
      if (c.adios !== undefined && !c.vuelve) { c.vuelve = true; c.boca = null; c.volando = false; c.llena = c.casa.lleno ? 1 : 0; const a = Math.atan2(sin(c.ang), cos(c.ang)); c.viaje = { vuelve: true, x0: c.x, y0: c.y, h0: c.h, a0: a, x: c.casa.x, y: c.casa.y, t: 0, dur: limita(0.4 + hypot(c.x - c.casa.x, c.y - c.casa.y) / 1800, 0.45, 0.9), alto: 30 * e }; }
      if (c.enCasa !== undefined && c.t - c.enCasa > 0.45) this.cubo = null;
    } else if (c.adios !== undefined) { const q = (c.t - c.adios) / 0.3; c.k = max(0, 1 - suave(q)); if (q >= 1) this.cubo = null; }
  }

  paso(dt, raton) {
    this.t += dt; if (this.pelota) this.pasoPelota(dt, raton); if (this.cubo) this.pasoCubo(dt);
    for (const p of this.papeles) {
      p.t += dt; if (p.h <= 0 && p.vh <= 0) { p.h = 0; const f = exp(-dt * 7); p.vx *= f; p.vy *= f; p.va *= f; } else { p.vh -= (p.hoja ? 420 : 760) * p.e * dt; if (p.hoja && p.vh < -75 * p.e) p.vh = -75 * p.e; p.h += p.vh * dt; if (p.h < 0) { p.h = 0; p.vh *= p.hoja ? 0 : -0.35; if (p.vh < 30 * p.e) p.vh = 0; } const f = exp(-dt * (p.hoja ? 1.5 : 0.7)); p.vx *= f; p.vy *= f; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.ang += p.va * dt;
    }
    if (this.papeles.length) this.papeles = this.papeles.filter((p) => p.t < p.d);
    const ev = this.eventos; this.eventos = []; return ev;
  }
  /** Datos sueltos para dibujar aquí o en la ventana de otro monitor. */
  lista() {
    const r = [], c = this.cubo, p = this.pelota;
    if (c?.casa?.parche) r.push({ c: 'parche', ...c.casa.parche });
    if (c && c.k > 0.01) r.push({ c: 'cubo', img: c.casa?.img, x: c.x, y: c.y, h: c.h, e: c.e, k: c.k, ang: c.ang, sy: c.sy, llena: c.llena, tapa: { x: c.tapa.x, h: c.tapa.h, ang: c.tapa.ang, suelta: c.tapa.suelta }, tiembla: !c.casa && !c.efecto && c.t > 0.3 ? sin(c.t * 9) : 0 });
    for (const q of this.papeles) r.push({ c: 'papel', x: q.x, y: q.y, h: q.h, r: q.r, ang: q.ang, hoja: q.hoja, a: limita((q.d - q.t) / 0.35, 0, 1) });
    if (p) r.push({ c: 'pelota', x: p.x, y: p.y, r: p.r, ang: p.ang, alto: p.L.suelo - p.r - p.y, mano: p.mano });
    return r;
  }
}
/** Caja que ocupan, en píxeles de escritorio. */
export function cajaCosas(lista) {
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9; const mete = (x, y, r) => { a = min(a, x - r); c = max(c, x + r); b = min(b, y - r); d = max(d, y + r); };
  for (const p of lista) { if (p.c === 'parche') { mete(p.x, p.y, 0); mete(p.x + p.w, p.y + p.h, 0); } else if (p.c === 'cubo') { mete(p.x, p.y - p.h * CT - 14 * p.e, 34 * p.e); const t = p.tapa; if (t.suelta) mete(p.x + t.x, p.y - (p.h + t.h) * CT - 26 * p.e, 22 * p.e); } else if (p.c === 'papel') mete(p.x, p.y - p.h * CT, p.r * 2 + 3); else { mete(p.x, p.y, p.r + 5); if (p.alto < p.r * 9) mete(p.x, p.y + p.alto + p.r, p.r + 3); } }
  return { x: a, y: b, w: c - a, h: d - b };
}

const traza = (x, P) => { x.beginPath(); P.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); };
/** Contorno claro y línea oscura, como la mascota. */
function silueta(x, f, relleno, claro = 4, oscura = 1.5) { x.lineJoin = x.lineCap = 'round'; if (claro) { f(); x.lineWidth = claro; x.strokeStyle = COLOR.crema; x.stroke(); } f(); x.lineWidth = oscura; x.strokeStyle = COLOR.tinta; x.stroke(); f(); x.fillStyle = relleno; x.fill(); }
function dibujarTapa(x) { silueta(x, () => { x.beginPath(); x.roundRect(-13.5, -4, 27, 4.6, 2); x.roundRect(-4, -7, 8, 3.4, 1.4); }, COLOR.cuboOsc); x.fillStyle = COLOR.cuboLuz; x.fillRect(-11.5, -3, 14, 1); }
function dibujarCubo(x, p, I) {
  const alto = min(1, max(0, 1 - p.h / (90 * p.e))); x.save(); x.translate(p.x, p.y);
  x.globalAlpha = 0.22 * alto * p.k; x.fillStyle = '#1b130c'; x.beginPath(); x.ellipse(2 * p.e, 0, 15 * p.e * p.k, 5.4 * p.e * p.k, 0, 0, TAU); x.fill(); x.globalAlpha = 1;
  x.translate(0, -p.h * CT); x.scale(p.e * p.k, p.e * p.k); x.save();
  // Al volcarse gira sobre su borde; en el aire, sobre su centro
  const s = Math.sign(p.ang), giro = p.h > 1 ? 13 : 0;
  x.translate(0, -giro); if (giro) x.rotate(p.ang); else { x.translate(s * 9.5, 0); x.rotate(p.ang); x.translate(-s * 9.5, 0); } x.translate(0, giro); x.scale(1 + (1 - p.sy) * 0.42, p.sy);
  const icono = p.img && (p.llena ? I?.lleno : I?.vacio); if (icono) { x.imageSmoothingQuality = 'high'; const k = 1 / p.e; x.drawImage(icono, -p.img.cx * k, -p.img.base * k, p.img.lado * k, p.img.lado * k); x.restore(); x.restore(); return; }
  const P = [[-12, -24], [12, -24], [9.6, 0], [-9.6, 0]];
  if (p.llena) for (const [a, b, r] of [[-5, -25.5, 4], [3.5, -26, 4.4], [8, -24.5, 3]]) { silueta(x, () => { x.beginPath(); x.arc(a, b, r, 0, TAU); }, COLOR.papel, 0); }
  silueta(x, () => traza(x, P), COLOR.cubo); x.save(); traza(x, P); x.clip(); x.fillStyle = COLOR.cuboOsc; traza(x, [[4.5, -24], [13, -24], [11, 0], [3.4, 0]]); x.fill(); x.strokeStyle = COLOR.cuboLuz; x.lineWidth = 1.5; for (const k of [-6.6, -1.2, 4.2]) { x.beginPath(); x.moveTo(k, -19); x.lineTo(k * 0.82, -4); x.stroke(); }
  if (p.tapa.suelta) { x.fillStyle = COLOR.tinta; x.globalAlpha = 0.75; x.beginPath(); x.ellipse(0, -24, 10.6, 2.2, 0, 0, TAU); x.fill(); } x.restore();
  if (!p.tapa.suelta) { x.translate(0, -24.5 - abs(p.tiembla) * 1.1 * p.llena); x.rotate(p.tiembla * 0.05); dibujarTapa(x); }
  x.restore(); x.restore();
  if (p.tapa.suelta) { x.save(); x.globalAlpha = 1; x.translate(p.x + p.tapa.x, p.y - (p.h + p.tapa.h) * CT - 24.5 * p.e * CT); x.scale(p.e * p.k, p.e * p.k); x.rotate(p.tapa.ang); dibujarTapa(x); x.restore(); }
}
function dibujarPapel(x, p) {
  x.save(); x.globalAlpha = p.a; x.translate(p.x, p.y - p.h * CT - p.r * 0.5); x.rotate(p.ang); const r = p.r;
  const f = p.hoja ? () => traza(x, [[-r, -r * 1.25], [r * 0.5, -r * 1.25], [r, -r * 0.7], [r, r * 1.25], [-r, r * 1.25]]) : () => traza(x, [0, 1, 2, 3, 4, 5, 6].map((i) => [cos(i * TAU / 7) * r * (i % 2 ? 1 : 0.8), sin(i * TAU / 7) * r * (i % 3 ? 1 : 0.82)]));
  silueta(x, f, COLOR.papel, 0, max(0.8, r * 0.26)); x.strokeStyle = COLOR.papelOsc; x.lineWidth = max(0.6, r * 0.18); x.beginPath(); if (p.hoja) for (const k of [-0.5, 0, 0.5]) { x.moveTo(-r * 0.6, r * k); x.lineTo(r * 0.6, r * k); } else { x.moveTo(-r * 0.4, -r * 0.3); x.lineTo(r * 0.1, r * 0.1); x.lineTo(r * 0.4, -r * 0.2); } x.stroke(); x.restore();
}
function dibujarPelota(x, p) {
  const s = 1 - limita(p.alto / (p.r * 9), 0, 1); if (s > 0 && !p.mano) { x.globalAlpha = 0.24 * s; x.fillStyle = '#1b130c'; x.beginPath(); x.ellipse(p.x + p.r * 0.15, p.y + p.alto + p.r * 0.94, p.r * (0.6 + s * 0.35), p.r * 0.26, 0, 0, TAU); x.fill(); x.globalAlpha = 1; }
  x.save(); x.translate(p.x, p.y); const k = p.r / 8.5; x.scale(k, k); const c = () => { x.beginPath(); x.arc(0, 0, 8.2, 0, TAU); }; silueta(x, c, COLOR.bola, 4 / Math.sqrt(k), 1.5); c(); x.clip();
  x.save(); x.rotate(p.ang); x.strokeStyle = COLOR.crema; x.lineWidth = 3; x.beginPath(); x.arc(-10.5, 0, 9.5, -1.2, 1.2); x.moveTo(6, -9); x.arc(10.5, 0, 9.5, PI - 1.2, PI + 1.2); x.stroke(); x.restore();
  x.globalAlpha = 0.28; x.strokeStyle = COLOR.bolaOsc; x.lineWidth = 5; x.beginPath(); x.arc(-2, -2, 9, 0.1, 1.5); x.stroke(); x.globalAlpha = 0.75; x.fillStyle = COLOR.crema; x.beginPath(); x.ellipse(-3, -4, 2.1, 1.3, -0.7, 0, TAU); x.fill(); x.restore();
}
/** Tapa el icono de verdad con el fondo que tiene detrás. */
const dibujarParche = (x, p, I) => { if (I?.parche) x.drawImage(I.parche, p.x, p.y, p.w, p.h); };
const DIBUJOS = { parche: dibujarParche, cubo: dibujarCubo, papel: dibujarPapel, pelota: dibujarPelota };
/** Pinta la lista. El lienzo debe estar en píxeles de escritorio. `iconos`: los dibujos del icono real { lleno, vacio, parche }. */
export function dibujarCosas(ctx, lista, iconos) { for (const p of lista) { ctx.save(); DIBUJOS[p.c](ctx, p, iconos); ctx.restore(); } }
