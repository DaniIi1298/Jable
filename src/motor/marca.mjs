// Señal que indica el punto exacto del clic, centrada en (0,0).
// Cada parte: [x, y, radio x, radio y, giro]
const HUELLAS = {
  ave: [[0, 5, 2.3, 5, 0], [-6, 8.6, 2, 4.2, -0.62], [6, 8.6, 2, 4.2, 0.62], [0, 14.2, 2.7, 2.5, 0]],
  zarpa: [[0, 3.3, 2.2, 3.3, -0.1], [5.4, 3.7, 2.2, 3.3, 0.15], [-4.7, 7.2, 2, 2.9, -0.45], [9.9, 8, 2, 2.9, 0.5], [2.6, 11.6, 5, 4, 0]],
  pezuna: [[0, 6, 2.5, 6, 0.1], [6, 6, 2.5, 6, -0.1]],
};
/** Hasta dónde llega la marca más grande desde el punto del clic, a tamaño 1. */
export const ALCANCE = 20;
export function dibujarMarca(ctx, tipo, color, k = 1, especie = null) {
  if (tipo === 'ninguna') return;
  ctx.save(); ctx.scale(k, k); ctx.lineCap = ctx.lineJoin = 'round';
  if (tipo === 'punto') {
    ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.arc(0, 0, 5.4, 0, 7); ctx.fill();
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, 7); ctx.fill();
  } else {
    // La huella de cada animal. La punta de un dedo, en (0,0), marca el sitio exacto.
    ctx.rotate(-0.5);
    const partes = HUELLAS[especie?.rasgos?.pezuna ? 'pezuna' : especie?.cuerpo === 'cuadrupedo' ? 'zarpa' : 'ave'];
    for (const [g, c] of [[1.7, '#fffaf0'], [0, color]]) for (const [x, y, a, b, r] of partes) {
      ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, a + g, b + g, r, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
}
