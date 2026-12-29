// Prepara el icono real de la papelera para que la mascota juegue con él: dónde está exactamente, si está lleno, y el trozo
// de fondo de pantalla que hay detrás, para tapar el de verdad mientras el dibujo anda por ahí. No cambia nada del escritorio.
/** Cómo coloca Windows la imagen de fondo en el rectángulo R: escala y origen. `pos`: 0 centro, 1 mosaico, 2 estirar, 3 ajustar, 4 rellenar, 5 expandir. */
function colocar(pos, w, h, R) {
  const W = R.r - R.l, H = R.b - R.t; if (pos === 1) return { sx: 1, sy: 1, x: R.l, y: R.t }; if (pos === 2) return { sx: W / w, sy: H / h, x: R.l, y: R.t };
  const s = pos === 0 ? 1 : pos === 3 ? Math.min(W / w, H / h) : Math.max(W / w, H / h); return { sx: s, sy: s, x: R.l + (W - w * s) / 2, y: R.t + (H - h * s) / 2 };
}
/** Fondo de una celda del escritorio en RGBA, muestreando la imagen. Fuera de ella, el color liso. `I`: { w, h, p } en BGRA, o null. */
function muestrear(I, C, C0, color) {
  const n = C.ancho * C.alto, r = Buffer.alloc(n * 4); let k = 0;
  for (let j = 0; j < C.alto; j++) for (let i = 0; i < C.ancho; i++, k += 4) {
    let x = I ? (C.x + i + 0.5 - C0.x) / C0.sx - 0.5 : -9, y = I ? (C.y + j + 0.5 - C0.y) / C0.sy - 0.5 : -9; r[k + 3] = 255;
    if (!I || x < -0.5 || y < -0.5 || x > I.w - 0.5 || y > I.h - 0.5) { for (let c = 0; c < 3; c++) r[k + c] = (color >> (8 * c)) & 255; continue; }
    // Media de los píxeles que caen dentro (al reducir) con mezcla en los bordes (al ampliar)
    const mx = Math.max(1, 1 / C0.sx), my = Math.max(1, 1 / C0.sy); let S = 0, a = 0, b = 0, d = 0;
    for (let v = Math.floor(y - my) + 1; v < y + my; v++) for (let u = Math.floor(x - mx) + 1; u < x + mx; u++) { const g = (1 - Math.abs(u - x) / mx) * (1 - Math.abs(v - y) / my), q = (Math.min(I.h - 1, Math.max(0, v)) * I.w + Math.min(I.w - 1, Math.max(0, u))) * 4; if (g <= 0) continue; S += g; a += I.p[q + 2] * g; b += I.p[q + 1] * g; d += I.p[q] * g; }
    r[k] = a / S; r[k + 1] = b / S; r[k + 2] = d / S;
  }
  return r;
}
const mediana = (v) => v.sort((a, b) => a - b)[v.length >> 1] ?? 0;
/** ¿Se parece el fondo calculado a lo que se ve? Admite el sombreado de un icono seleccionado. */
function parecido(ve, calc) {
  let n = 0, a = 0, b = 0, aa = 0, bb = 0, ab = 0; const dif = [];
  for (let k = 0; k < ve.length; k += 4) { const x = ve[k] + ve[k + 1] + ve[k + 2], y = calc[k] + calc[k + 1] + calc[k + 2]; n++; a += x; b += y; aa += x * x; bb += y * y; ab += x * y; dif.push((Math.abs(ve[k] - calc[k]) + Math.abs(ve[k + 1] - calc[k + 1]) + Math.abs(ve[k + 2] - calc[k + 2])) / 3); }
  const va = aa / n - (a / n) ** 2, vb = bb / n - (b / n) ** 2, cor = va > 4 && vb > 4 ? (ab / n - a * b / n / n) / Math.sqrt(va * vb) : 0, m = mediana(dif); return { cor, m, vale: m < 40 || (cor > 0.75 && m < 80) };
}
/** Busca dónde está pintado el icono dentro de la celda y si es el lleno o el vacío. */
function encontrar(ve, fondo, C, iconos, lado, dx, dy) {
  let mejor = null; const alcance = Math.max(4, Math.round(lado / 6));
  for (const estado of ['lleno', 'vacio']) { const I = iconos[estado]; if (!I) continue;
    for (let oy = -2; oy <= alcance; oy++) for (let ox = -3; ox <= 3; ox++) {
      let d = 0, n = 0; for (let j = 0; j < lado; j += 2) for (let i = 0; i < lado; i += 2) { const X = i + dx + ox, Y = j + dy + oy; if (X < 0 || Y < 0 || X >= C.ancho || Y >= C.alto) continue; const k = (j * lado + i) * 4, q = (Y * C.ancho + X) * 4, a = I[k + 3] / 255; n++; for (let c = 0; c < 3; c++) d += Math.abs(ve[q + c] - (I[k + c] * a + fondo[q + c] * (1 - a))); }
      d /= Math.max(1, n) * 3; if (n && (!mejor || d < mejor.d)) mejor = { estado, x: dx + ox, y: dy + oy, d };
    } }
  return mejor;
}
/** Parte del icono que no es transparente: centro, base y alto, en píxeles. */
function contorno(I, lado) { let a = lado, b = lado, c = -1, d = -1; for (let j = 0; j < lado; j++) for (let i = 0; i < lado; i++) if (I[(j * lado + i) * 4 + 3] > 90) { a = Math.min(a, i); c = Math.max(c, i); b = Math.min(b, j); d = Math.max(d, j); } return c < 0 ? null : { cx: (a + c + 1) / 2, base: d + 1, alto: d + 1 - b }; }

/** `d`: lo que devuelve icono-papelera.js. `abrir(ruta)`: imagen { w, h, p } en BGRA, o null. Devuelve null si no se puede usar el icono. */
function preparar(d, abrir) {
  if (!d?.vacio && !d?.lleno) return null;
  const L = (s) => (s ? Buffer.from(s, 'base64') : null), C = d.celda, lado = d.lado, iconos = { lleno: L(d.lleno) ?? L(d.vacio), vacio: L(d.vacio) ?? L(d.lleno) }, dx = d.x - C.x, dy = d.y - C.y, ve = L(d.captura), F = d.fondo; let parche = null, sitio = { estado: null, x: dx, y: dy + Math.round(lado * 5 / 48) };
  if (ve && F) {
    let I = null; if (F.ruta) I = abrir(F.ruta) ?? (F.reserva ? abrir(F.reserva) : null);
    if (I || !F.ruta) {
      const calc = muestrear(I, C, I && colocar(F.pos, I.w, I.h, F.rect), F.color ?? 0), p = parecido(ve, calc);
      if (p.vale) {
        const m = encontrar(ve, calc, C, iconos, lado, dx, dy); if (m && m.d < 30) sitio = m;
        // En el borde se usa lo que se ve de verdad, para que no se note la junta. Dentro no: quedaría rastro del nombre
        const orilla = (k) => { const X = k / 4 % C.ancho, Y = Math.floor(k / 4 / C.ancho); return Math.min(X, Y, C.ancho - 1 - X, C.alto - 1 - Y) < 2; };
        parche = calc; for (let k = 0; k < calc.length; k += 4) if (orilla(k) && Math.max(Math.abs(ve[k] - calc[k]), Math.abs(ve[k + 1] - calc[k + 1]), Math.abs(ve[k + 2] - calc[k + 2])) < 14) { calc[k] = ve[k]; calc[k + 1] = ve[k + 1]; calc[k + 2] = ve[k + 2]; }
      }
    }
  }
  const B = contorno(iconos.vacio, lado); if (!B || B.alto < lado / 4) return null;
  return { ...iconos, parche, estado: sitio.estado, lado, celda: C, icono: { x: C.x + sitio.x, y: C.y + sitio.y, ...B } };
}
module.exports = { preparar, colocar, muestrear, parecido, encontrar, contorno };
