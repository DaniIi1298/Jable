// Windows coloca por delante cada menú nuevo que se abre. Esto devuelve la mascota arriba del todo.
const DESCANSO = 3000, INTENTOS = 5, VENTANA = 1500;

class Delante {
  constructor(win, ahora = Date.now) { this.win = win; this.ahora = ahora; this.vistas = new Map(); }
  /** `propias`: [{ h, subir() }]; `otras`: ventanas nuestras que sí pueden ir por delante, como el menú. */
  revisar(propias, otras = []) {
    const t = this.ahora(), nuestras = [...propias.map((p) => p.h), ...otras];
    for (const [h, v] of this.vistas) if (t > v.hasta && t - v.desde > VENTANA) this.vistas.delete(h);
    for (const p of propias) {
      const tapan = this.win.porEncima(p.h, nuestras).filter((h) => !(this.vistas.get(h)?.hasta > t));
      if (!tapan.length) continue;
      p.subir();
      const siguen = new Set(this.win.porEncima(p.h, nuestras));
      for (const h of tapan) {
        const v = this.vistas.get(h) ?? { n: 0, desde: t, hasta: 0 }; v.n++;
        // Inicio y similares no se pueden superar, y otra app puede pelear por el sitio: no se insiste sin parar
        if (siguen.has(h) || v.n >= INTENTOS) { v.hasta = t + DESCANSO; v.n = 0; }
        this.vistas.set(h, v);
      }
    }
  }
}
module.exports = { Delante };
