// Convierte una pose en dibujo. El cuerpo son elipsoides, tubos y alas en 3D que se
// proyectan a 2D, se ordenan por profundidad y se pintan. Así gira a cualquier ángulo.
import { limita, mezcla, INCLINACION } from './pose.mjs';
import { colocarHuesos, pintor } from './malla.mjs';

export { INCLINACION };
const CT = Math.cos(INCLINACION), ST = Math.sin(INCLINACION);
const TAU = Math.PI * 2;

const sum = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const res = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const esc = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const mix = (a, b, t) => [mezcla(a[0], b[0], t), mezcla(a[1], b[1], t), mezcla(a[2], b[2], t)];
const lon = (a) => Math.hypot(a[0], a[1], a[2]);

const gPitch = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c]; };
const gRoll = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]]; };
const gYaw = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; };

const px = (p) => [p[0], -p[1] * CT + p[2] * ST];
const prof = (p) => p[2] * CT + p[1] * ST;

function tono(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

// Motas repartidas por la mitad superior de un elipsoide (dirección unitaria + tamaño).
const MOTAS = [];
for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) {
  const w = -0.86 + i * 0.27, a = -1.25 + j * 0.42 + (i % 2) * 0.21, r = Math.sqrt(1 - Math.min(0.98, w * w));
  MOTAS.push([Math.sin(a) * r, Math.cos(a) * r, w, 0.75 + ((i * 7 + j * 5) % 4) * 0.14]);
}

/** Herramientas comunes: transforman puntos del cuerpo y acumulan piezas para pintarlas por profundidad. */
function taller(ctx, P, luz, pivote, centro, yCuerpo) {
  const piezas = [], bola = P.bola.n;
  const mundo = (p) => {
    let q = [p[0], p[1] - pivote, p[2]];
    q = gRoll(gPitch(q, P.raiz.pitch), P.raiz.roll);
    q[1] += pivote + P.raiz.y;
    return gYaw(q, P.raiz.yaw);
  };
  const giroM = (d) => gYaw(gRoll(gPitch(d, P.raiz.pitch), P.raiz.roll), P.raiz.yaw);
  const giroC = (d) => gPitch(gRoll(d, P.cuerpo.roll), P.cuerpo.pitch * (1 - bola));
  const cuerpo = (p) => sum(sum(giroC(res(p, centro)), centro), [0, yCuerpo, 0]);

  // --- primitivas ---
  // Sombreado que se aplica por encima de las manchas para que el color siga el volumen
  function volumen(cx, cy, ra, rb, an) {
    const g = ctx.createRadialGradient(cx - ra * 0.25, cy - rb * 0.55, rb * 0.1, cx, cy, ra * 1.1);
    g.addColorStop(0, 'rgba(255,255,255,.17)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(0.55, 'rgba(40,20,20,0)'); g.addColorStop(1, 'rgba(40,20,20,.2)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, ra, rb, an, 0, TAU); ctx.fill();
  }
  /** Pinta zonas de color pegadas a la superficie de un elipsoide; lo que queda detrás se recorta en el borde. */
  function superficie(c, r, gira) {
    let w = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((e, i) => prof(giroM(gira(e))) / r[i]); w = esc(w, 1 / lon(w));
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const punto = (n) => px(mundo(sum(c, gira([n[0] * r[0], n[1] * r[1], n[2] * r[2]]))));
    const contorno = (dir, a, b = a, giro = 0) => {
      const n = esc(dir, 1 / lon(dir)), ref = Math.abs(n[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0];
      let v = res(ref, esc(n, dot(ref, n))); v = esc(v, 1 / lon(v));
      const u = [v[1] * n[2] - v[2] * n[1], v[2] * n[0] - v[0] * n[2], v[0] * n[1] - v[1] * n[0]];
      const cg = Math.cos(giro), sg = Math.sin(giro), pts = [], ok = [], N = 36;
      const dentro = (q) => { const x = dot(q, u), y = dot(q, v), h = Math.hypot(x, y) || 1e-6, c = (x * cg + y * sg) / h, d = (y * cg - x * sg) / h; return Math.acos(limita(dot(q, n), -1, 1)) < 1 / Math.hypot(c / a, d / b); };
      for (let i = 0; i < N; i++) {
        const t = i / N * TAU, x = Math.cos(t) * a, y = Math.sin(t) * b, rho = Math.hypot(x, y) || 1e-6;
        const q = sum(esc(n, Math.cos(rho)), esc(sum(esc(u, (x * cg - y * sg) / rho), esc(v, (x * sg + y * cg) / rho)), Math.sin(rho)));
        pts.push(q); ok.push(dot(q, w) >= 0);
      }
      if (!ok.includes(true)) { // el borde no se ve: o lo cubre todo o no hay nada
        if (!dentro(w)) return null;
      } else if (!ok.includes(false)) return pts.map(punto);
      // Parte visible del borde, cerrada por el filo del elipsoide que cae dentro de la mancha
      let e1 = Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; e1 = res(e1, esc(w, dot(e1, w))); e1 = esc(e1, 1 / lon(e1));
      const e2 = [w[1] * e1[2] - w[2] * e1[1], w[2] * e1[0] - w[0] * e1[2], w[0] * e1[1] - w[1] * e1[0]], filo = (t) => sum(esc(e1, Math.cos(t)), esc(e2, Math.sin(t)));
      if (!ok.includes(true)) return Array.from({ length: N }, (_, i) => punto(filo(i / N * TAU)));
      const k = ok.findIndex((o, i) => o && !ok[(i + N - 1) % N]), sal = [], ang = (q) => Math.atan2(dot(q, e2), dot(q, e1));
      for (let i = 0; i < N; i++) {
        const q = pts[(k + i) % N]; sal.push(q); if (ok[(k + i + 1) % N]) continue;
        // Tramo oculto: se sigue el filo hasta donde el borde vuelve a verse
        let m = i + 1; while (m < N && !ok[(k + m) % N]) m++;
        const t0 = ang(q); let dt = ang(pts[(k + m) % N]) - t0; dt = ((dt % TAU) + TAU) % TAU; const otro = dt - TAU;
        const a1 = dentro(filo(t0 + dt / 2)), a2 = dentro(filo(t0 + otro / 2)); if (a1 === a2 ? Math.abs(otro) < dt : a2) dt = otro;
        for (let z = 0; z <= 12; z++) sal.push(filo(t0 + dt * z / 12));
        i = m - 1;
      }
      return sal.map(punto);
    };
    const via = (pts) => { pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); };
    return {
      mancha(color, dir, a, b, giro) { const q = contorno(dir, a, b, giro); if (!q) return; ctx.fillStyle = color; ctx.beginPath(); via(q); ctx.fill(); },
      banda(color, dir, a, b) { ctx.fillStyle = color; ctx.beginPath(); for (const x of [a, b]) { const q = contorno(dir, x); if (q) via(q); } ctx.fill('evenodd'); },
      linea(color, grosor, dirs) { ctx.strokeStyle = color; ctx.lineWidth = grosor; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); let ab = false; for (const d of dirs) { const n = esc(d, 1 / lon(d)); if (dot(n, w) < 0) { ab = false; continue; } const q = punto(n); ab ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); ab = true; } ctx.stroke(); },
    };
  }
  function elipsoide(c, r, gira, color, extraDib, sesgo = 0, op2 = {}) {
    const ejes = [[r[0], 0, 0], [0, r[1], 0], [0, 0, r[2]]].map((e) => px(giroM(gira(e))));
    const w = mundo(c), [cx, cy] = px(w);
    let a = 0, b = 0, d = 0;
    for (const e of ejes) { a += e[0] * e[0]; b += e[0] * e[1]; d += e[1] * e[1]; }
    const m = (a + d) / 2, q = Math.hypot((a - d) / 2, b);
    const ra = Math.sqrt(m + q), rb = Math.sqrt(Math.max(0.01, m - q)), an = 0.5 * Math.atan2(2 * b, a - d);
    piezas.push({
      z: prof(w) + sesgo,
      borde(g) { ctx.beginPath(); ctx.ellipse(cx, cy, ra + g, rb + g, an, 0, TAU); ctx.fill(); },
      pinta() {
        ctx.beginPath(); ctx.ellipse(cx, cy, ra, rb, an, 0, TAU);
        if (op2.manchas) { ctx.fillStyle = color; ctx.fill(); op2.manchas(superficie(c, r, gira)); if (luz) volumen(cx, cy, ra, rb, an); }
        else if (luz) {
          const g = ctx.createRadialGradient(cx - ra * 0.25, cy - rb * 0.6, rb * 0.1, cx, cy, ra * 1.12);
          g.addColorStop(0, tono(color, 0.2)); g.addColorStop(0.5, color); g.addColorStop(1, tono(color, -0.2));
          ctx.fillStyle = g;
        } else ctx.fillStyle = color;
        if (!op2.manchas) ctx.fill();
        if (op2.manchas) { ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, ra, rb, an, 0, TAU); ctx.clip(); }
        if (extraDib) extraDib((n) => {
          const nn = giroM(gira([n[0] / r[0], n[1] / r[1], n[2] / r[2]]));
          return { p: px(mundo(sum(c, gira([n[0] * r[0], n[1] * r[1], n[2] * r[2]])))), v: prof(nn) / lon(nn) };
        });
        if (op2.manchas) ctx.restore();
      },
    });
  }
  function tubo(pts, radios, color, extraDib, sesgo = 0, fino = 0, tinta = null) {
    if (fino && pts.length === 3) { // curva por el punto medio, con afinado continuo
      const [a, m, b] = pts, c = res(esc(m, 2), esc(sum(a, b), 0.5)), P2 = [], R2 = [];
      for (let i = 0; i <= 12; i++) { const t = i / 12, q = 1 - t; P2.push(sum(sum(esc(a, q * q), esc(c, 2 * q * t)), esc(b, t * t))); R2.push(t < 0.5 ? mezcla(radios[0], radios[1], t * 2) : mezcla(radios[1], radios[2], t * 2 - 1)); }
      pts = P2; radios = R2;
    }
    const w = pts.map(mundo), s = w.map(px);
    const traza = (g, dx = 0, dy = 0, f = 1) => {
      ctx.lineCap = 'round';
      for (let i = 0; i < s.length - 1; i++) {
        ctx.lineWidth = Math.max(0.3, (radios[i] + radios[i + 1]) * f + g * 2);
        ctx.beginPath(); ctx.moveTo(s[i][0] + dx, s[i][1] + dy); ctx.lineTo(s[i + 1][0] + dx, s[i + 1][1] + dy); ctx.stroke();
      }
    };
    const pintarTramos = () => {
      ctx.lineCap = 'round';
      for (let i = 0; i < s.length - 1; i++) { ctx.strokeStyle = tinta(i); ctx.lineWidth = radios[i] + radios[i + 1]; ctx.beginPath(); ctx.moveTo(s[i][0], s[i][1]); ctx.lineTo(s[i + 1][0], s[i + 1][1]); ctx.stroke(); }
      if (luz) { const o = radios[2] * 0.25; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(255,255,255,.09)'; ctx.lineWidth = radios[2] * 1.05; ctx.beginPath(); s.forEach((q, i) => (i ? ctx.lineTo(q[0] - o, q[1] - o) : ctx.moveTo(q[0] - o, q[1] - o))); ctx.stroke(); }
    };
    piezas.push({
      z: w.reduce((a, p) => a + prof(p), 0) / w.length + sesgo,
      borde(g) { ctx.strokeStyle = ctx.fillStyle; traza(g); },
      pinta() {
        if (tinta) { pintarTramos(); return; }
        ctx.strokeStyle = luz && !fino ? tono(color, -0.13) : color; traza(0);
        if (luz && !fino) { ctx.strokeStyle = color; traza(0, -radios[0] * 0.12, -radios[0] * 0.1, 0.78); }
        if (extraDib) extraDib();
      },
    });
  }
  /** Ojo sobre un elipsoide: abierto, cerrado o mareado según la pose. */
  function ojo(sup, n0, R, borde, iris, pupila) {
    const n = esc(n0, 1 / lon(n0)), o = sup(n); if (o.v < 0.08) return;
      // El disco del ojo se aplasta según lo de lado que se vea
      const fw = sup(esc([n0[0], n0[1], n0[2] + 0.25], 1 / lon([n0[0], n0[1], n0[2] + 0.25]))).p;
      const an = Math.atan2(fw[1] - o.p[1], fw[0] - o.p[0]), ap = limita(o.v * 1.25, 0.3, 1);
      ctx.save(); ctx.translate(o.p[0], o.p[1]); ctx.rotate(an);
      if (P.ojo.mareo > 0.5) {
        ctx.strokeStyle = borde; ctx.lineWidth = 0.9; ctx.beginPath();
        for (let i = 0; i <= 26; i++) { const q = i * 0.5 + P.fx.fase * 6, r = (i / 26) * R * 1.15; ctx.lineTo(Math.cos(q) * r * ap, Math.sin(q) * r); }
        ctx.stroke();
      } else if (P.ojo.abre < 0.2) {
        ctx.strokeStyle = borde; ctx.lineWidth = 1.1; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-R * ap, 0); ctx.quadraticCurveTo(0, R * 0.9 * (Math.cos(an) < 0 ? -1 : 1), R * ap, 0); ctx.stroke();
      } else {
        ctx.scale(ap, P.ojo.abre);
        ctx.fillStyle = borde; ctx.beginPath(); ctx.arc(0, 0, R * 1.16, 0, TAU); ctx.fill();
        ctx.fillStyle = iris; ctx.beginPath(); ctx.arc(0, 0, R * 0.88, 0, TAU); ctx.fill();
        ctx.fillStyle = '#120d0b'; ctx.beginPath(); if (pupila === 'barra') { ctx.rotate(-an); ctx.ellipse(0, 0, R * 0.62, R * 0.27, 0, 0, TAU); ctx.rotate(an); } else ctx.arc(0, 0, R * (pupila ?? 0.52), 0, TAU); ctx.fill();
        ctx.rotate(-an); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-R * 0.24, -R * 0.28, R * 0.2, 0, TAU); ctx.fill();
      }
      ctx.restore();
  }
  return { piezas, mundo, giroM, giroC, cuerpo, elipsoide, tubo, ojo };
}

function ave(ctx, P, op, luz) {
  const C = op.especie.colores, K = op.especie.proporciones, bola = P.bola.n, gala = P.gala.n;
  const extra = 27 * K.patas - 27;
  const T = taller(ctx, P, luz, P.raiz.pivote + extra, [0, 32 + extra, 0], P.cuerpo.y);
  const { piezas, mundo, giroM, giroC, cuerpo, elipsoide, tubo } = T;
  const motea = (color, k, filtro) => (sup) => {
    ctx.strokeStyle = color; ctx.lineCap = 'round';
    for (const m of MOTAS) {
      if (filtro && !filtro(m)) continue;
      const d = 0.095 * m[3], a = sup([m[0], m[1], m[2]]), pt2 = sup((() => { const w = m[2] - 0.13, l = Math.hypot(m[0], m[1], w); return [m[0] / l, m[1] / l, w / l]; })()).p;
      if (a.v < 0.22) continue;
      const lado = (q) => { const v = [m[0] + q * m[1], m[1] - q * m[0], m[2]]; const l = lon(v); return sup([v[0] / l, v[1] / l, v[2] / l]).p; };
      const i = lado(-d), f = lado(d);
      ctx.globalAlpha = limita((a.v - 0.22) * 2.6, 0, 0.8); ctx.lineWidth = 1.15 * k * m[3];
      ctx.beginPath(); ctx.moveTo(i[0], i[1]); ctx.quadraticCurveTo(pt2[0], pt2[1], f[0], f[1]); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };

  // --- tronco ---
  const g = K.cuerpo;
  const r3 = (a, b) => [mezcla(a[0], b[0], bola) * g, mezcla(a[1], b[1], bola) * g, mezcla(a[2], b[2], bola) * g];
  const pt = (a, b) => cuerpo(mix(sum(a, [0, extra, 0]), sum(b, [0, extra, 0]), bola));
  elipsoide(pt([0, 28.2, 1.5], [0, 31, 1.5]), r3([8.4, 8.6, 14], [13, 13.5, 13.5]), giroC, C.vientre, null, -3);
  elipsoide(pt([0, 34.2, -1.5], [0, 33, -1.5]), r3([9.2, 7.6, 16.5], [13.2, 13, 13.2]), giroC, C.lomo, motea(C.motas, 1));
  if (bola < 0.6) elipsoide(pt([0, 32.6, 10.5], [0, 31, 2]), r3([7.6, 7.6, 7.6], [9, 9, 9]), giroC, C.cuello, null, 0.5);

  // --- cola ---
  if (bola < 0.7) {
    const f = P.cola.abanico, largo = 10.5 * K.cola * (1 - bola);
    const gc = (d) => giroC(gPitch(d, -P.cola.pitch));
    const base = pt([0, 33.5, -14], [0, 32, -8]);
    const cc = sum(base, gc([0, 0, -largo * 0.8]));
    elipsoide(cc, [5.6 + f * 9, 2.3, largo], gc, C.ala, (sup) => {
      ctx.strokeStyle = C.motas; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.65;
      for (const w of [-0.35, -0.68]) {
        const r = Math.sqrt(1 - w * w), pp = [];
        for (let q = -0.9; q <= 0.91; q += 0.3) { const o = sup([Math.sin(q) * r, Math.cos(q) * r, w]); if (o.v > 0) pp.push(o.p); }
        ctx.beginPath(); pp.forEach((o, i) => (i ? ctx.lineTo(o[0], o[1]) : ctx.moveTo(o[0], o[1]))); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }, -1);
  }

  // --- patas (dos huesos, con el talón hacia atrás) ---
  if (P.patas.visible > 0.05) for (const [l, s] of [['pataI', 1], ['pataD', -1]]) {
    const cad = cuerpo([4.6 * s, 27 + extra, 0]);
    let pie = [P[l].x, P[l].y, P[l].z];
    pie = mix(cad, pie, P.patas.visible);
    const a = 14.2 * K.patas, b = 15.6 * K.patas;
    let v = res(pie, cad), d = lon(v);
    if (d > (a + b) * 0.995) { v = esc(v, ((a + b) * 0.995) / d); pie = sum(cad, v); d = lon(v); }
    d = Math.max(d, 2);
    const u = esc(v, 1 / d), x = limita((a * a - b * b + d * d) / (2 * d), -a, a), h = Math.sqrt(Math.max(0, a * a - x * x));
    let n = [0, 0, -1]; const e = -u[2]; n = res(n, esc(u, e)); n = esc(n, 1 / (lon(n) || 1));
    const tal = sum(cad, sum(esc(u, x), esc(n, h)));
    const lev = limita(P[l].y / 9, 0, 1);
    tubo([cad, mix(cad, tal, 0.55)], [4.2, 2.6], C.vientre, null, -0.5);
    tubo([mix(cad, tal, 0.45), tal, pie], [2.1, 1.6, 1.5], C.patas, null, -0.6);
    for (const q of [-0.6, 0, 0.6]) {
      const largo = q ? 5 : 6.2;
      tubo([pie, sum(pie, [Math.sin(q) * largo, -lev * 4, Math.cos(q) * largo * (1 - lev * 0.3)])], [1.35, 0.9], C.patas, null, -0.4);
    }
  }

  // --- alas ---
  for (const [l, s] of [['alaI', 1], ['alaD', -1]]) {
    const A = P[l], ab = A.abre;
    if (ab < 0.98 && bola < 0.98) {
      const k = 1 - ab;
      elipsoide(pt([7.2 * s, 34.2, -4], [9.4 * s, 33, -2]), [2.7 * k + 0.4, (6 * k + 0.6) * mezcla(1, 1.35, bola), (14.2 * k + 1) * mezcla(1, 0.8, bola)], giroC, C.ala,
        ab < 0.5 ? (sup) => {
          motea(C.motas, 0.9, (m) => m[0] * s > -0.1 || m[1] > 0.4)(sup);
          ctx.strokeStyle = C.puntas; ctx.lineWidth = 2; ctx.globalAlpha = 0.8 * (1 - bola); ctx.lineCap = 'round'; ctx.beginPath();
          let ini = false;
          for (let w = -0.95; w < -0.35; w += 0.12) { const o = sup([0.8 * s * Math.sqrt(1 - w * w), -0.6 * Math.sqrt(1 - w * w), w]); if (o.v > 0) { ini ? ctx.lineTo(o.p[0], o.p[1]) : ctx.moveTo(o.p[0], o.p[1]); ini = true; } }
          ctx.stroke(); ctx.globalAlpha = 1;
        } : null, 0.8);
    }
    if (ab > 0.04) {
      const L = 37 * ab, sub = A.sube;
      // Punto del ala: u a lo largo (0 cuerpo, 1 punta), w a lo ancho (0 delante, 1 detrás)
      const ala = (u, w) => {
        const ancho = mezcla(17, 6, u * u) * Math.min(1, ab * 1.6);
        const y = Math.sin(sub * (0.75 + u * 0.35)) * L * u, x = Math.cos(sub * 0.85) * L * u;
        return px(mundo(cuerpo([(7 + x) * s, 37 + extra + y, 8 - u * u * 9 - w * ancho])));
      };
      const parche = (u0, u1, w0, w1) => {
        ctx.beginPath(); const N = 6; let q;
        for (let i = 0; i <= N; i++) { q = ala(mezcla(u0, u1, i / N), w0); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }
        for (let i = 1; i <= 3; i++) { q = ala(u1, mezcla(w0, w1, i / 3)); ctx.lineTo(q[0], q[1]); }
        for (let i = N; i >= 0; i--) { q = ala(mezcla(u0, u1, i / N), w1 * (1 + (i % 2) * 0.08)); ctx.lineTo(q[0], q[1]); }
        ctx.closePath();
      };
      const med = mundo(cuerpo([(7 + Math.cos(sub) * L * 0.5) * s, 37 + extra + Math.sin(sub) * L * 0.5, 0]));
      piezas.push({
        z: prof(med) + 1,
        borde(gr) { parche(0, 1, 0, 1); ctx.lineJoin = 'round'; ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = gr * 2; ctx.stroke(); ctx.fill(); },
        pinta() {
          ctx.fillStyle = C.puntas; parche(0, 1, 0, 1); ctx.fill();
          ctx.fillStyle = C.vientre; parche(0.42, 0.78, 0.12, 0.62); ctx.fill();
          ctx.fillStyle = C.ala; parche(0, 0.55, 0, 0.72); ctx.fill();
          ctx.fillStyle = luz ? tono(C.lomo, 0.08) : C.lomo; parche(0, 0.72, 0, 0.34); ctx.fill();
        },
      });
    }
  }

  // --- cuello y cabeza ---
  const kc = K.cuello;
  const bc = pt([0, 35.5, 12], [0, 33, 8]);
  const bRef = [0, 35.5 + extra, 12];
  const H0 = [P.cabeza.x, bRef[1] + (P.cabeza.y - 35.5) * (P.cabeza.y > 35.5 ? kc : 1), P.cabeza.z];
  let hc = H0; const alc = 33 * kc, dv = res(hc, bc), dl = lon(dv);
  if (dl > alc) hc = sum(bc, esc(dv, alc / dl));
  const giroH = (d) => gYaw(gPitch(gRoll(d, P.cabeza.roll), P.cabeza.pitch), P.cabeza.yaw);
  const kh = 1.12 * K.cabeza;
  const nuca = sum(hc, giroH([0, -1.5, -2]));
  const tenso = limita(dl / alc, 0.3, 1);
  const c1 = sum(bc, [0, 9 * tenso * (1 - bola), 6]), c2 = sum(nuca, [0, -11 * tenso * (1 - bola), -5 * (1.3 - tenso)]);
  const cu = [], ra = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14, q = 1 - t;
    cu.push([0, 1, 2].map((k) => q * q * q * bc[k] + 3 * q * q * t * c1[k] + 3 * q * t * t * c2[k] + t * t * t * nuca[k]));
    ra.push(mezcla(5.4, 2.7, Math.pow(t, 0.6)) + gala * 1.5 * Math.sin(t * 3));
  }
  tubo(cu, ra, C.cuello, () => {
    for (const s of [1, -1]) {
      const vis = prof(giroM([s, 0, 0])); if (vis < -0.25) continue;
      ctx.strokeStyle = C.banda; ctx.lineCap = 'round';
      for (let i = 3; i < 14; i++) {
        const o = (j) => px(mundo(sum(cu[j], [s * ra[j] * 0.8, 0, -ra[j] * 0.15])));
        const a = o(i), b = o(i + 1); ctx.lineWidth = mezcla(3.3, 1.3, i / 14);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }
    }
  }, 0.4);

  const enH = (p) => sum(hc, giroH(esc(p, kh)));
  // cresta
  if (bola < 0.8) for (const [dx, largo, col] of [[-1, 8, C.banda], [1, 8, C.banda], [0, 9.5, C.galas]]) {
    const al = P.cresta.alza, L = largo * K.cresta;
    tubo([enH([dx * 0.9, 3, 0]), enH([dx * 1.3, 4 + al * 4.5, -L * 0.5]), enH([dx * 1.6, 2.6 + al * 8, -L * (1 - al * 0.25)])], [1.2, 1.0, 0.25], col, null, -0.6, 1);
  }
  // pico
  const pa = P.pico.abre;
  tubo([enH([0, 0.1, 4.2]), enH([0, 0.2 + pa * 1.1, 6.9]), enH([0, -0.9 + pa * 2.4, 9.6])], [1.75, 1.15, 0.3], C.pico, null, 0.5, 1);
  if (pa > 0.05) tubo([enH([0, -1, 3.6]), enH([0, -1.4 - pa * 1.3, 6]), enH([0, -1.8 - pa * 2.6, 8.2])], [1.2, 0.9, 0.3], C.pico, null, 0.2, 1);
  // cabeza
  elipsoide(hc, [3.9 * kh, 3.8 * kh, 5.2 * kh], giroH, C.cabeza, (sup) => {
    for (const s of [1, -1]) {
      const n0 = [0.9 * s, 0.24, 0.24], ln = lon(n0), n = esc(n0, 1 / ln), o = sup(n);
      const at = sup(esc([0.9 * s, 0.05, -0.55], 1 / lon([0.9, 0.05, -0.55])));
      if (at.v > 0.05) { ctx.strokeStyle = C.banda; ctx.globalAlpha = 0.55; ctx.lineWidth = 1; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(o.p[0], o.p[1]); ctx.lineTo(at.p[0], at.p[1]); ctx.stroke(); ctx.globalAlpha = 1; }
      if (o.v < 0.08) continue;
      T.ojo(sup, n0, 2.05 * kh, C.banda, C.ojo);
    }
  }, 0.7);

  // --- galas: el plumaje blanco que el macho eriza durante el cortejo ---
  if (gala > 0.03) for (let i = 0; i < 17; i++) {
    const a = -2.5 + (i / 16) * 5, s = Math.sin(a), c = Math.cos(a), L = gala * (15 + (i % 3) * 3);
    const o = sum(bc, [s * 4, 4 + (i % 2) * 3, c * 3 - 1]);
    tubo([o, sum(o, [s * L * 0.55, L * 0.75, c * L * 0.45]), sum(o, [s * L * 0.95, L * 0.95, c * L * 0.8]), sum(o, [s * L * 1.15, L * 0.62, c * L * 1.05])],
      [2.2, 3.3 * gala, 2.7 * gala, 0.8], i === 2 || i === 14 ? C.banda : C.galas, null, 1.5);
  }

  return { T, cabeza: hc, radio: 21 * g };
}

/** Altura del centro del cuerpo de un cuadrúpedo en pie, y cuánto puede bajar hasta tocar el suelo. */
export function alturas(E) {
  const M = E.medidas, K = E.proporciones, ry = M.cuerpo[1] * K.cuerpo, centro = M.pata * K.patas + ry * 0.32;
  return { centro, baja: centro - ry * 0.93, costado: centro - Math.max(M.cuerpo[0] * K.cuerpo, E.malla ? M.cabeza[1] * K.cabeza : 0) * 0.95, bola: centro - M.bola * K.cuerpo };
}

function cuadrupedo(ctx, P, op, luz) {
  const E = op.especie, C = E.colores, K = E.proporciones, M = E.medidas, R = E.rasgos, bola = P.bola.n;
  const { centro: cy, baja } = alturas(E), yC = P.cuerpo.y - P.cuerpo.baja * baja;
  const T = taller(ctx, P, luz, cy, [0, cy, 0], yC);
  const { piezas, mundo, giroM, giroC, cuerpo, elipsoide, tubo, ojo } = T;
  const [rx, ry, rz] = M.cuerpo.map((v) => v * K.cuerpo), rb = M.bola * K.cuerpo;
  const pelaje = { panda: C.pelo, cabrito: C.pelo, rojo: C.pelo, shiba: C.pelo }[R.patron];

  // --- tronco ---
  elipsoide(cuerpo([0, cy, 0]), [mezcla(rx, rb, bola), mezcla(ry, rb, bola), mezcla(rz, rb, bola)], giroC, pelaje, null, 0, {
    manchas(s) {
      if (R.patron === 'panda') s.mancha(C.oscuro, [0, -0.12, 1], 1.12);
      if (R.patron === 'rojo') s.mancha(C.oscuro, [0, -1, 0.1], 1.02, 1.25);
      if (R.patron === 'shiba') { s.mancha(C.claro, [0, -1, 0.35], 0.95, 1.15); s.mancha(C.claro, [0, -0.5, -1], 0.34); }
      if (R.patron === 'cabrito') { s.mancha(C.oscuro, [0.75, 0.55, -0.35], 0.62, 0.5, 0.4); s.mancha(C.oscuro, [-0.8, 0.35, 0.3], 0.5, 0.42); s.mancha(C.oscuro, [-0.5, 0.6, -0.8], 0.42, 0.36); }
    },
  });
  if (R.patron === 'shiba' && bola < 0.6) elipsoide(cuerpo([0, cy + ry * 0.05, rz * 0.62]), [rx * 0.78, ry * 0.82, rz * 0.42], giroC, C.claro, null, 0.3);

  // --- patas ---
  if (P.patas.visible > 0.05) for (const [l, s, del] of [['pataDI', 1, 1], ['pataDD', -1, 1], ['pataTI', 1, 0], ['pataTD', -1, 0]]) {
    const g = M.grosor * Math.sqrt(K.cuerpo), z0 = (del ? M.zDel : M.zTras) * K.cuerpo, x0 = M.xPata * K.cuerpo * s, alto = M.pata * K.patas;
    const cad = cuerpo([x0, alto, z0]), p = P[l];
    let pie = mix(cad, [x0 + p.x, p.y, z0 + p.z], P.patas.visible);
    const largo = alto * 0.53 * (P.patas.estira ?? 1);
    let v = res(pie, cad), d = lon(v);
    if (d > largo * 1.99) { v = esc(v, (largo * 1.99) / d); pie = sum(cad, v); d = largo * 1.99; }
    d = Math.max(d, 1.5);
    const u = esc(v, 1 / lon(v)), h = Math.sqrt(Math.max(0, largo * largo - d * d / 4));
    // La delantera dobla la muñeca hacia delante; la trasera, el corvejón hacia atrás
    let n = [0, 0, del ? 1 : -1]; n = res(n, esc(u, u[2] * n[2])); n = lon(n) > 0.05 ? esc(n, 1 / lon(n)) : [0, 1, 0];
    const med = sum(mix(cad, pie, 0.5), esc(n, Math.min(h, alto * 0.42)));
    const arr = R.patas === 'calcetin' ? C.pelo : R.patas === 'oscuras' ? C.oscuro : C.pelo, aba = R.patas === 'calcetin' ? C.claro : arr;
    const cur = []; for (let i = 0; i <= 8; i++) { const t = i / 8, q = 1 - t; cur.push(sum(sum(esc(cad, q * q), esc(sum(esc(med, 2), esc(sum(cad, pie), -0.5)), 2 * q * t)), esc(pie, t * t))); }
    tubo(cur, cur.map((_, i) => g * mezcla(1.22, R.pezuna ? 0.78 : 0.95, i / 8)), arr, null, del ? 0.3 : -0.3, 0, aba !== arr ? (i) => (i > 3 ? aba : arr) : null);
    if (R.pezuna) tubo([sum(pie, [0, 2.2, 0]), sum(pie, [0, 0, 1.2])], [g * 0.95, g * 1.15], C.detalle, null, del ? 0.6 : 0);
    else elipsoide(sum(pie, [0, 0.6, g * 0.45]), [g * 1.12, g * 0.72, g * 1.4], (a) => a, aba, (sup) => {
      ctx.strokeStyle = 'rgba(30,18,16,.45)'; ctx.lineWidth = 0.7; ctx.lineCap = 'round';
      for (const q of [-0.33, 0.33]) { const a = sup([q, 0.25, 0.9]), b = sup([q, -0.3, 0.9]); if (a.v > 0.2) { ctx.beginPath(); ctx.moveTo(a.p[0], a.p[1]); ctx.lineTo(b.p[0], b.p[1]); ctx.stroke(); } }
    }, del ? 0.6 : 0.1);
    if (!del && bola < 0.5) { const m = cuerpo([x0 * 1.08, alto + ry * 0.12, z0 + 1]); elipsoide(m, [g * 1.25, g * M.muslo, g * M.muslo * 1.02], giroC, arr === C.oscuro && R.patron === 'rojo' ? C.pelo : arr, null, 0.4); }
  }

  // --- cabeza y cuello ---
  const kh = K.cabeza, rc = M.cabeza.map((v) => v * kh);
  const reposoC = [0, cy + yC + M.cab[0] * mezcla(1, kh, 0.4), M.cab[1] * K.cuerpo], enBola = [0, cy + yC - rb * 0.25, rb * 0.62];
  const bc = cuerpo([0, cy + ry * 0.3, rz * 0.6]);
  let hc = mix(sum(reposoC, [P.cabeza.x, P.cabeza.y, P.cabeza.z]), enBola, bola);
  const max = lon([M.cab[0], M.cab[1] * 0.5]) * 1.45 + 5, dv = res(hc, bc), dl = lon(dv); if (dl > max) hc = sum(bc, esc(dv, max / dl));
  // De perfil gira un poco la cara hacia quien mira, como en los dibujos animados
  const cara = -Math.sin(P.raiz.yaw) * 0.6 * limita(Math.cos(P.raiz.yaw) + 1, 0, 1) * (1 - bola) + P.cabeza.yaw;
  const giroH = (d) => gYaw(gPitch(gRoll(d, P.cabeza.roll), P.cabeza.pitch), cara);
  const enH = (p) => sum(hc, giroH(p));
  if (bola < 0.7) {
    const cu = []; for (let i = 0; i <= 6; i++) cu.push(sum(mix(bc, enH([0, -rc[1] * 0.25, -rc[2] * 0.25]), i / 6), [0, Math.sin(i / 6 * Math.PI) * 0.8, 0]));
    tubo(cu, cu.map((_, i) => M.cuello * mezcla(1.15, 0.95, i / 6)), R.patron === 'panda' ? C.pelo : C.pelo, null, 0.2);
  }
  const vis = 1 - limita((bola - 0.4) * 3, 0, 1);

  // orejas
  if (vis > 0.1) for (const s of [1, -1]) {
    const al = P.orejas.alza, ko = K.orejas;
    if (R.orejas === 'redonda') elipsoide(enH([s * rc[0] * 0.68, rc[1] * (0.8 + al * 0.06), -rc[2] * 0.12]), [3.9 * ko * vis, 3.9 * ko * vis, 2.3 * ko], (d) => giroH(d), C.oscuro, null, -0.8);
    else if (R.orejas === 'lateral') {
      const caer = mezcla(0.42, -0.35, limita(al, 0, 1)) + P.orejas.aleteo * s * 0.5, gg = (d) => giroH(gYaw(gRoll(d, -s * caer), s * 0.35));
      const base = enH([s * rc[0] * 0.8, rc[1] * 0.42, -rc[2] * 0.25]);
      elipsoide(sum(base, gg([s * 5.4 * ko, 0, 0])), [6.2 * ko * vis, 2.3 * ko, 3 * ko], gg, C.oscuro, null, 0.4, { manchas: (q) => q.mancha(C.oreja, [s * 0.1, -0.1, 1], 1, 0.62) });
    } else { // en punta
      const h = (R.patron === 'rojo' ? 7.6 : 8.4) * ko * vis, an = (R.patron === 'rojo' ? 4.4 : 3.7) * ko, ab = (1 - al) * 0.75 + P.orejas.aleteo * s * 0.25;
      const bx = rc[0] * (R.patron === 'rojo' ? 0.66 : 0.56), by = rc[1] * 0.62, dirX = s * (R.patron === 'rojo' ? 0.42 : 0.24) + s * ab * 0.5;
      const dz = s * an * 0.5, A = [s * bx - an, by + (s > 0 ? an * 0.42 : -an * 0.35), -1 + dz], B = [s * bx + an, by + (s > 0 ? -an * 0.35 : an * 0.42), -1 - dz], Pn = [s * bx + dirX * h, by + h * Math.cos(ab), -1 - ab * h * 0.7];
      const med = mix(A, B, 0.5), tri = (k, dz = 0) => [A, B, Pn].map((q) => px(mundo(enH(sum(mix(sum(med, [0, h * 0.28, 0]), q, k), [0, 0, dz])))));
      const N = mundo(enH(med)), fr = prof(giroM(giroH([0, 0, 1])));
      const camino = (q) => { const [a, b, p] = q; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(a[0] + (p[0] - a[0]) * 0.45 - (b[0] - a[0]) * 0.1, a[1] + (p[1] - a[1]) * 0.55 - (b[1] - a[1]) * 0.1, p[0], p[1]); ctx.quadraticCurveTo(b[0] + (p[0] - b[0]) * 0.45 + (b[0] - a[0]) * 0.1, b[1] + (p[1] - b[1]) * 0.55 + (b[1] - a[1]) * 0.1, b[0], b[1]); ctx.closePath(); };
      const grueso = 2.2;
      piezas.push({ z: prof(N) - 0.6,
        borde(gr) { ctx.lineJoin = 'round'; ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = grueso + gr * 2; camino(tri(1)); ctx.stroke(); ctx.fill(); },
        pinta() {
          const ext = R.patron === 'rojo' && fr > 0 ? C.claro : C.pelo;
          ctx.lineJoin = 'round'; ctx.lineWidth = grueso; ctx.fillStyle = ctx.strokeStyle = luz && fr <= 0 ? tono(ext, -0.08) : ext; camino(tri(1)); ctx.fill(); ctx.stroke();
          if (fr > 0.05) { ctx.fillStyle = ctx.strokeStyle = C.oreja; ctx.lineWidth = 0.6; camino(tri(0.6, 0.3)); ctx.fill(); ctx.stroke(); }
        } });
    }
  }
  if (R.cuernos && vis > 0.1) for (const s of [1, -1]) tubo([enH([s * 2.5, rc[1] * 0.82, -0.6]), enH([s * 3.3, rc[1] * 0.82 + 4.6, -2]), enH([s * 3.9, rc[1] * 0.82 + 7.4, -5.6])], [1.75, 1.35, 0.5], C.detalle, null, -0.4, 1);

  // cráneo con su dibujo de la cara
  const [ox, oy, oz] = M.ojo;
  elipsoide(hc, rc, giroH, C.pelo, (sup) => {
    for (const s of [1, -1]) ojo(sup, [ox * s, oy, oz], M.ojoR * kh, C.borde, C.ojo, R.pupila);
  }, 1.2, {
    manchas(q) {
      for (const s of [1, -1]) {
        if (R.patron === 'panda') q.mancha(C.oscuro, [ox * s * 1.05, oy - 0.05, oz], 0.36, 0.47, s * 0.55);
        if (R.patron === 'shiba') { q.mancha(C.claro, [0.62 * s, -0.5, 0.62], 0.56, 0.5, s * 0.4); q.mancha(C.claro, [0.36 * s, 0.62, 0.72], 0.15, 0.1, -s * 0.35); }
        if (R.patron === 'rojo') { q.mancha(C.claro, [0.8 * s, -0.12, 0.6], 0.34, 0.44, s * 0.3); q.mancha(C.claro, [0.42 * s, 0.6, 0.72], 0.22, 0.13, -s * 0.4); q.mancha(C.oscuro, [0.52 * s, -0.42, 0.78], 0.12, 0.34, s * 0.3); }
        if (R.patron === 'cabrito') q.mancha(C.oscuro, [0.8 * s, 0.22, 0.42], 0.52, 0.72, s * 0.15);
      }
      if (R.patron === 'rojo') q.mancha(C.claro, [0, -0.45, 0.95], 0.34, 0.3);
    },
  });
  // hocico, nariz y boca
  const mh = M.hocico, kk = K.hocico * kh, r2 = [mh[0] * kh, mh[1] * kh, mh[2] * kk], ab = P.boca.abre;
  elipsoide(enH([0, mh[3] * kh, rc[2] * 0.72]), r2, giroH, C.hocico, null, 2.6, {
    manchas(q) {
      if (ab > 0.06) { q.mancha('#5a1f24', [0, -0.62, 0.85], 0.42, 0.42 * ab); q.mancha('#e98a8a', [0, -0.78, 0.8], 0.27, 0.24 * ab); }
      else { q.linea(C.borde, 0.85, [[0, 0.25, 1], [0, -0.22, 1]]); for (const s of [1, -1]) q.linea(C.borde, 0.85, [[0, -0.22, 1], [0.2 * s, -0.42, 0.95], [0.42 * s, -0.36, 0.85], [0.52 * s, -0.22, 0.8]]); }
      q.mancha(C.nariz, [0, 0.42, 0.95], M.nariz, M.nariz * 0.68);
      q.mancha('rgba(255,255,255,.5)', [-0.09, 0.56, 0.95], M.nariz * 0.3, M.nariz * 0.16);
    },
  });
  if (R.barba && vis > 0.1) tubo([enH([0, mh[3] - mh[1] * 0.75, rc[2] * 0.95]), enH([0, mh[3] - mh[1] - 2, rc[2] * 0.95]), enH([0, mh[3] - mh[1] - 4.2, rc[2] * 0.8])], [1.7, 1.2, 0.3], C.pelo, null, 1.5, 1);

  // --- cola ---
  const kc = K.cola * (1 - bola * 0.6), A = P.cola, b0 = cuerpo([0, cy + ry * 0.3, -mezcla(rz, rb, bola) * 0.9]);
  if (R.cola === 'bola') elipsoide(sum(b0, giroC([0, 0.5 + A.alza * 1.5, -1.6])), [3.6 * kc, 3.4 * kc, 3.4 * kc], giroC, C.pelo, null, 0);
  else if (R.cola === 'corta') { const w = A.lado * 3; tubo([b0, sum(b0, giroC([w * 0.5, 2.5 + A.alza * 2.5, -3.2 * kc])), sum(b0, giroC([w, 3.5 + A.alza * 6, -5 * kc]))], [2.7, 2.3, 0.9], C.pelo, null, 0, 1); }
  else if (R.cola === 'rosca') {
    const pts = [], rr = [], N = 16;
    for (let i = 0; i <= N; i++) { const t = i / N, a = -1.9 - t * mezcla(3.2, 5.2, A.alza), q = mezcla(6.2, 3.4, t) * kc; pts.push(sum(b0, giroC([1.6 * t + A.lado * 3.4 * Math.sin(t * 2.4), 5.4 * kc + Math.sin(a) * q, 2.2 + Math.cos(a) * q]))); rr.push(mezcla(2.6, 3.5, Math.sin(Math.min(1, t * 1.25) * Math.PI)) * kc); }
    tubo(pts, rr, C.pelo, null, 0.5, 0, (i) => (i > 10 ? C.claro : C.pelo));
  } else {
    const pts = [b0], rr = [2.8 * kc], N = 18, paso = 2.05 * kc; let el = A.alza * 0.75 - 0.42, az = 0, q = b0;
    for (let i = 1; i <= N; i++) {
      el += A.curva / N; az += A.lado * 1.7 / N; const o = Math.sin(A.fase - i * 0.35) * A.onda;
      q = sum(q, [Math.sin(az + o) * paso * Math.cos(el), Math.sin(el) * paso, -Math.cos(az + o) * paso * Math.cos(el)]);
      const ra = mezcla(3, 5, Math.sin(Math.min(1, i / N * 1.35 + 0.12) * Math.PI * 0.62)) * (i > N - 3 ? 1 - (i - N + 3) * 0.17 : 1) * kc;
      if (!P.raiz.roll && !P.raiz.pitch && !P.raiz.y) q[1] = Math.max(q[1], ra * 0.8);
      pts.push(q); rr.push(ra);
    }
    tubo(pts, rr, C.pelo, null, 0, 0, (i) => (i > N - 4 ? C.oscuro : i % 5 > 2 ? C.detalle : C.pelo));
  }
  return { T, cabeza: hc, radio: rz * 1.32 };
}

/** Lo mismo que `alturas`, para el dinosaurio. */
export function alturasDino(E) {
  const M = E.medidas, K = E.proporciones, ry = M.cuerpo[1] * K.cuerpo, centro = M.pata * K.patas + ry * 0.42;
  return { centro, baja: centro - ry * 0.95, costado: centro - M.cuerpo[0] * K.cuerpo, bola: centro - M.bola * K.cuerpo };
}

function dino(ctx, P, op, luz) {
  const E = op.especie, C = E.colores, K = E.proporciones, M = E.medidas, bola = P.bola.n;
  const { centro: cy, baja } = alturasDino(E), yC = P.cuerpo.y - P.cuerpo.baja * baja;
  const T = taller(ctx, P, luz, cy, [0, cy, -2], yC);
  const { mundo, giroM, giroC, cuerpo, elipsoide, tubo, ojo } = T;
  const [rx, ry, rz] = M.cuerpo.map((v) => v * K.cuerpo), rb = M.bola * K.cuerpo, pata = M.pata * K.patas;

  // --- tronco, con la panza clara y rayas en el lomo ---
  elipsoide(cuerpo([0, cy, 1]), [mezcla(rx, rb, bola), mezcla(ry, rb, bola), mezcla(rz, rb, bola)], giroC, C.piel, null, 0, {
    manchas(q) { q.mancha(C.vientre, [0, -1, 0.45], 0.88, 1.2); for (const w of [-0.72, -0.36, 0, 0.36]) q.mancha(C.rayas, [0, Math.sqrt(1 - w * w), w], 0.72, 0.075); },
  });

  // --- cola: gruesa en la base y con las rayas siguiendo su curva ---
  const kc = K.cola * (1 - bola * 0.55), N = 18, paso = 2.15 * kc, pts = [cuerpo([0, cy + ry * 0.12, -mezcla(rz, rb, bola) * 0.62])], rr = [ry * 0.72 * (1 - bola * 0.5)], per = [[1, 0, 0]];
  let el = P.cola.alza - P.cuerpo.pitch * -0.6, az = 0, q0 = pts[0];
  for (let i = 1; i <= N; i++) {
    el += P.cola.curva / N; az += P.cola.lado * 1.8 / N; const o = az + Math.sin(P.cola.fase - i * 0.32) * P.cola.onda, ra = mezcla(rr[0], 0.9, Math.pow(i / N, 0.78));
    q0 = sum(q0, [Math.sin(o) * paso * Math.cos(el), Math.sin(el) * paso, -Math.cos(o) * paso * Math.cos(el)]);
    if (!P.raiz.roll && !P.raiz.pitch && !P.raiz.y) q0[1] = Math.max(q0[1], ra * 0.9);
    pts.push(q0); rr.push(ra); per.push([Math.cos(o), 0, Math.sin(o)]);
  }
  tubo(pts, rr, C.piel, () => {
    ctx.strokeStyle = C.rayas; ctx.lineCap = 'round';
    for (let i = 3; i < N - 1; i += 3) {
      ctx.lineWidth = mezcla(2, 0.9, i / N); ctx.beginPath(); let ab = false;
      for (let a = -1; a <= 1.01; a += 0.25) { const n = sum(esc(per[i], Math.sin(a)), [0, Math.cos(a), 0]); if (prof(giroM(n)) < 0) { ab = false; continue; } const s = px(mundo(sum(pts[i], esc(n, rr[i] * 0.93)))); ab ? ctx.lineTo(s[0], s[1]) : ctx.moveTo(s[0], s[1]); ab = true; }
      ctx.stroke();
    }
  }, -1.5);

  // --- patas ---
  if (P.patas.visible > 0.05) for (const [l, s] of [['pataI', 1], ['pataD', -1]]) {
    const cad = cuerpo([M.xPata * s, pata, -2]), p = P[l];
    let pie = mix(cad, [M.xPata * s + p.x, p.y + 1.4, -1 + p.z], P.patas.visible);
    const a = pata * 0.52, b = pata * 0.6; let v = res(pie, cad), d = lon(v);
    if (d > (a + b) * 0.99) { v = esc(v, (a + b) * 0.99 / d); pie = sum(cad, v); d = lon(v); }
    d = Math.max(d, 2);
    const u = esc(v, 1 / d), x = limita((a * a - b * b + d * d) / (2 * d), -a, a), h = Math.sqrt(Math.max(0, a * a - x * x));
    let n = res([0, 0, -1], esc(u, -u[2])); n = lon(n) > 0.05 ? esc(n, 1 / lon(n)) : [0, 1, 0];
    // El muslo empuja hacia delante y el talón queda atrás
    const tal = sum(cad, sum(esc(u, x), esc(n, h * 0.8))), lev = limita(p.y / 9, 0, 1);
    tubo([mix(cad, tal, 0.4), tal, sum(pie, [0, 0.6, 0])], [4, 2.9, 2.6], C.piel, null, 1.2);
    elipsoide(sum(mix(cad, tal, 0.35), [0.4 * s, 0, 1]), [4.4, 6.6, 6], giroC, C.piel, null, 3.2, { manchas(q) { for (const w of [-0.3, 0.25]) q.mancha(C.rayas, [s, 0.35, w], 0.09, 0.4); } });
    const gp = (d) => gPitch(d, lev * 0.7);
    elipsoide(sum(pie, gp([0, 0, 2])), [3.5, 1.9, 5], gp, C.piel, null, 1.8);
    for (const q of [-0.42, 0, 0.42]) tubo([sum(pie, gp([Math.sin(q) * 5.2, -0.4, 1.6 + Math.cos(q) * 4.4])), sum(pie, gp([Math.sin(q) * 6.6, -0.9, 1.6 + Math.cos(q) * 6.2]))], [1.15, 0.5], C.garras, null, 2.4);
  }

  // --- bracitos ---
  const vis = 1 - limita((bola - 0.4) * 3, 0, 1);
  if (vis > 0.1) for (const [l, s] of [['brazoI', 1], ['brazoD', -1]]) {
    const A = P[l], k = K.brazos, h = cuerpo([rx * 0.74 * s, cy - ry * 0.05, rz * 0.72]);
    const codo = sum(h, giroC([s * (1.2 + A.abre * 2.2) * k, (-2.6 + A.alza * 2.2) * k, 1.4 * k])), mano = sum(codo, giroC([s * (A.abre * 2.6 - 0.8) * k, (0.3 + A.alza * 3.6) * k, (3.6 - A.alza * 1.2) * k]));
    tubo([h, codo, mano], [2, 1.6, 1.25], C.piel, null, 2.2);
    for (const q of [-0.6, 0.6]) tubo([mano, sum(mano, giroC([q * 1.1, -0.5 + A.alza * 0.9, 1.7]))], [0.75, 0.3], C.garras, null, 2.5);
  }

  // --- cuello y cabeza ---
  const kh = K.cabeza * (1 - bola * 0.3), rc = M.cabeza.map((v) => v * kh), rh = M.hocico.map((v) => v * kh);
  const bc = cuerpo([0, cy + ry * 0.3, rz * 0.55]);
  let hc = mix([P.cabeza.x, cy + yC + M.cab[0] + P.cabeza.y, M.cab[1] * K.cuerpo + P.cabeza.z], [0, cy + yC - rb * 0.05, rb * 0.62], bola);
  const max = 23 * K.cuerpo, dv = res(hc, bc), dl = lon(dv); if (dl > max) hc = sum(bc, esc(dv, max / dl));
  const cara = -Math.sin(P.raiz.yaw) * 0.5 * limita(Math.cos(P.raiz.yaw) + 1, 0, 1) * (1 - bola) + P.cabeza.yaw;
  const giroH = (d) => gYaw(gPitch(gRoll(d, P.cabeza.roll), P.cabeza.pitch), cara), enH = (p) => sum(hc, giroH(esc(p, kh)));
  if (bola < 0.7) {
    const cu = []; const fin = enH([0, -2, -2.5]); for (let i = 0; i <= 8; i++) { const t = i / 8; cu.push(sum(mix(bc, fin, t), [0, Math.sin(t * Math.PI) * 0.6, -Math.sin(t * Math.PI) * 1.2])); }
    tubo(cu, cu.map((_, i) => mezcla(ry * 0.72, rc[1] * 0.78, i / 8)), C.piel, null, 0.6);
  }
  const ab = P.boca.abre * (1 - bola), giroJ = (d) => giroH(gPitch(d, 0.05 + ab * 0.8)), eje = enH([0, -2.6, 0.5]);
  const mand = (p) => sum(eje, giroJ(esc(p, kh)));
  if (ab > 0.05) {
    const giroB = (d) => giroH(gPitch(d, ab * 0.4));
    elipsoide(sum(eje, giroB(esc([0, 0.2, 6.4], kh))), [rh[0] * 0.8, 1.2 + ab * 3.6, rh[2] * 0.92], giroB, '#5d1c22', null, 1.6);
    elipsoide(mand([0, 1.5, 6.6]), [rh[0] * 0.5, 1.1, rh[2] * 0.72], giroJ, '#e88585', null, 2.5);
  }
  elipsoide(mand([0, -0.7, 6.6]), [rh[0] * 0.88, 2.5 * kh, rh[2] * 0.98], giroJ, C.vientre, null, 2.1);
  elipsoide(hc, rc, giroH, C.piel, (sup) => { for (const s of [1, -1]) ojo(sup, [M.ojo[0] * s, M.ojo[1], M.ojo[2]], M.ojoR * kh, C.borde, C.ojo, 0.42); }, 1.4, {
    manchas(q) { for (const s of [1, -1]) q.mancha(C.rayas, [M.ojo[0] * s, M.ojo[1] + 0.34, M.ojo[2]], 0.42, 0.12, -s * 0.35); for (const w of [-0.15, -0.55]) q.mancha(C.rayas, [0, Math.sqrt(1 - w * w), w], 0.5, 0.08); },
  });
  elipsoide(enH([0, 0.1, 8.4]), rh, giroH, C.piel, (sup) => {
    // dientes en el borde de arriba
    for (let a = -1.45; a <= 1.46; a += 0.29) {
      const c = 0.9, p = sup([Math.sin(a) * c, -0.43, Math.cos(a) * c]); if (p.v < -0.35) continue;
      const g = (1.05 + (Math.round(a / 0.29) % 2 ? 0.35 : 0)) * kh, w = 0.85 * kh;
      ctx.fillStyle = '#fffdf4'; ctx.strokeStyle = 'rgba(50,30,20,.35)'; ctx.lineWidth = 0.3; ctx.beginPath(); ctx.moveTo(p.p[0] - w, p.p[1] - 0.3); ctx.lineTo(p.p[0], p.p[1] + g * 1.5); ctx.lineTo(p.p[0] + w, p.p[1] - 0.3); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    for (const s of [1, -1]) { const o = sup([0.36 * s, 0.5, 0.79]); if (o.v > 0.1) { ctx.fillStyle = C.borde; ctx.beginPath(); ctx.ellipse(o.p[0], o.p[1], 0.85 * kh, 0.55 * kh, 0, 0, TAU); ctx.fill(); } }
  }, 3);
  return { T, cabeza: hc, radio: rz * 1.45 };
}

const CUERPOS = { ave, cuadrupedo, dino };

/** En la mano o por los aires, el dibujo entero gira y se chafa alrededor del centro del cuerpo. */
const transforma = (L) => (ctx) => { ctx.translate(0, -L.pivote); ctx.scale(L.ex, L.ey); ctx.rotate(L.giro); ctx.scale(L.lx, L.ly); ctx.translate(0, L.pivote); };
/** Dónde acaba un punto del dibujo con esa transformación. */
const llevado = (L, [x, y]) => { if (!L) return [x, y]; const a = x * L.lx, b = (y + L.pivote) * L.ly, c = Math.cos(L.giro), s = Math.sin(L.giro); return [(a * c - b * s) * L.ex, (a * s + b * c) * L.ey - L.pivote]; };

/**
 * Dibuja la mascota con los pies en (0,0) del contexto. 1 unidad = 1 px antes de escalar.
 * op: { especie, contorno:false|color, grosor, sombreado, huesos }
 */
export function dibujar(ctx, P, op) {
  const luz = op.sombreado !== false, C = op.especie.colores;
  const modelo = op.especie.malla && typeof document !== 'undefined' ? pintor(op.especie.malla) : false;
  if (modelo === null) return; // el modelo aún se está cargando
  if (modelo) return conModelo(ctx, P, op, modelo);
  const { T, cabeza: hc, radio } = (CUERPOS[op.especie.cuerpo] ?? ave)(ctx, P, op, luz);
  const { piezas, mundo } = T;
  sombra(ctx, P, radio);

  const L = P.libre; ctx.save(); if (L) transforma(L)(ctx);
  piezas.sort((a, b) => a.z - b.z);
  if (op.contorno) { const gr = op.grosor ?? 2.2; for (const p of piezas) { ctx.fillStyle = op.contorno; p.borde(gr); } }
  if (op.huesos) ctx.globalAlpha = 0.35;
  for (const p of piezas) p.pinta();
  ctx.globalAlpha = 1; ctx.restore();
  efectos(ctx, P, llevado(L, px(mundo(hc))), C);
}

/** Mascota modelada en Blender: misma pose, sombra y efectos; solo cambia cómo se pinta el cuerpo. */
function conModelo(ctx, P, op, modelo) {
  const { F, mundo, cabeza, ojos } = colocarHuesos(modelo.d.huesos, P, op.especie);
  sombra(ctx, P, (op.especie.medidas?.cuerpo[2] ?? 14.5) * op.especie.proporciones.cuerpo * 1.45);
  const L = P.libre; modelo.pintar(ctx, F, mundo, op, P.ojo.abre < 0.35, L && transforma(L));
  ctx.save(); if (L) transforma(L)(ctx);
  if (P.ojo.mareo > 0.5) for (const o of ojos) { // espirales de mareo sobre los ojos que se ven
    const c = mundo(F.cabeza(o)), n = mundo(F.cabeza([o[0] * 1.2, o[1], o[2] + 1]));
    if (prof(n) - prof(c) < 0.35) continue;
    const [x, y] = px(c); ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 0.6; ctx.lineCap = 'round'; ctx.beginPath();
    for (let i = 0; i <= 26; i++) { const a = i * 0.5 + P.fx.fase * 7, r = 0.2 + i * 0.062; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.stroke();
  }
  ctx.restore();
  efectos(ctx, P, llevado(L, px(mundo(cabeza))), op.especie.colores);
}

function sombra(ctx, P, radio) {
  ctx.save();
  const sm = P.sombra.n;
  if (sm > 0.02) {
    const alto = limita(P.raiz.y / 70, 0, 1), rs = radio * (1 - alto * 0.4);
    ctx.globalAlpha = 0.24 * sm * (1 - alto * 0.55); ctx.fillStyle = '#1b130c';
    ctx.save(); ctx.rotate(0); ctx.beginPath();
    const f = Math.abs(Math.sin(P.raiz.yaw));
    ctx.ellipse(3, 1, rs * mezcla(0.72, 1, f), rs * mezcla(0.62, 0.4, f), 0, 0, TAU); ctx.fill(); ctx.restore();
  }
  ctx.restore();
}

function efectos(ctx, P, cab, C) {
  const F = P.fx, t = F.fase;
  ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
  const texto = (s, x, y, tam, giro, a) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(giro); ctx.globalAlpha = a; ctx.font = `800 ${tam}px "Segoe UI",system-ui,sans-serif`; ctx.textAlign = 'center';
    ctx.lineWidth = 3; ctx.strokeStyle = '#fffaf0'; ctx.strokeText(s, 0, 0); ctx.fillStyle = '#2a2220'; ctx.fillText(s, 0, 0); ctx.restore();
  };
  if (F.zzz > 0.02) for (let i = 0; i < 3; i++) { const q = (t * 0.4 + i / 3) % 1; texto('z', cab[0] + 9 + q * 13 + Math.sin(q * 6) * 2, cab[1] - 10 - q * 25, 7 + q * 8, -0.15, F.zzz * Math.sin(q * Math.PI)); }
  if (F.estrellas > 0.02) for (let i = 0; i < 4; i++) {
    const a = t * 5 + i * TAU / 4, x = cab[0] + Math.cos(a) * 15, y = cab[1] - 11 + Math.sin(a) * 5;
    ctx.globalAlpha = F.estrellas; ctx.fillStyle = '#f2b51f'; ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 2; ctx.beginPath();
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 1.7 : 4, q = k * TAU / 10 - Math.PI / 2; ctx.lineTo(x + Math.cos(q) * r, y + Math.sin(q) * r); }
    ctx.closePath(); ctx.stroke(); ctx.fill();
  }
  if (F.amor > 0.02) for (let i = 0; i < 3; i++) { // corazones que suben balanceándose
    const q = (t * 0.55 + i / 3) % 1, k = 2.1 + 1.3 * Math.sin(Math.min(1, q * 3) * Math.PI / 2), x = cab[0] + (i - 1) * 8 + Math.sin(q * 7 + i * 2) * 3, y = cab[1] - 16 - q * 24;
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(q * 7 + i) * 0.2); ctx.globalAlpha = F.amor * Math.min(1, (1 - q) * 2.2) * Math.min(1, q * 6); ctx.scale(k, k);
    ctx.beginPath(); ctx.moveTo(0, 1.25); ctx.bezierCurveTo(-1.9, -0.1, -1.25, -1.5, 0, -0.5); ctx.bezierCurveTo(1.25, -1.5, 1.9, -0.1, 0, 1.25); ctx.closePath();
    ctx.lineWidth = 2.2 / k; ctx.strokeStyle = '#fffaf0'; ctx.stroke(); ctx.fillStyle = '#e2566b'; ctx.fill(); ctx.restore();
  }
  if (F.canto > 0.02) {
    const s = Math.sin(P.raiz.yaw) < 0 ? -1 : 1;
    for (let i = 0; i < 3; i++) { ctx.globalAlpha = F.canto * (1 - i * 0.22); const r = 8 + i * 6 + Math.sin(t * 22 - i) * 0.9;
      for (const [w, c] of [[4.4, '#fffaf0'], [2.2, C.banda ?? '#2a2220']]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(cab[0] + s * (C.banda ? 10 : 16), cab[1], r, s > 0 ? -0.55 : Math.PI - 0.55, s > 0 ? 0.55 : Math.PI + 0.55); ctx.stroke(); } }
  }
  if (F.carga > 0.02) for (let i = 0; i < 8; i++) {
    const a = i * TAU / 8, q = ((t * 1.1 - i / 8) % 1 + 1) % 1; ctx.globalAlpha = F.carga * (0.2 + 0.8 * Math.pow(1 - q, 2));
    const x = cab[0] + Math.cos(a) * 9, y = cab[1] - 23 + Math.sin(a) * 9;
    ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.arc(x, y, 2.9, 0, TAU); ctx.fill(); ctx.fillStyle = C.banda ?? '#2a2220'; ctx.beginPath(); ctx.arc(x, y, 1.8, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
