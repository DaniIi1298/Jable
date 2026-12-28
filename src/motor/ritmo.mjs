// Reparte los dibujos en el tiempo según los hercios del monitor.
/**
 * Imágenes por segundo en cada situación. La base es siempre una división exacta de los hercios (entre 50 y 99),
 * para que todos los dibujos duren lo mismo en pantalla y no vaya a tirones: 60 → 60, 75 → 75, 144 → 72, 165 → 55, 240 → 60.
 */
export function ritmoDe(hz, ahorro = false) {
  const h = hz >= 20 && hz <= 1000 ? hz : 60, base = h / Math.max(1, Math.floor(h / 49.5)) / (ahorro ? 2 : 1);
  return { activa: base, quieta: base / 2, tranquila: base / 3 };
}
/** Hercios reales a partir de los instantes (ms) de varios refrescos seguidos. Usa la mediana: un tirón suelto no cuenta. */
export function medirHz(t) {
  const d = t.slice(1).map((x, i) => x - t[i]).filter((x) => x > 0.5).sort((a, b) => a - b); if (d.length < 8) return null;
  const c = d.slice(Math.floor(d.length * 0.25), Math.ceil(d.length * 0.75)); return 1000 / (c.reduce((a, b) => a + b, 0) / c.length);
}

export class Ritmo {
  constructor() { this.toca = null; }
  /** Dice si en el instante `t` (ms) hay que dibujar para no pasar de `porSegundo`. */
  paso(t, porSegundo, hz = 60) {
    const cada = 1000 / porSegundo;
    // Algo de margen: los avisos del monitor no llegan exactos y se perderían imágenes
    if (this.toca !== null && t < this.toca - Math.min(2, cada * 0.12, 450 / hz) && this.toca - t <= cada) return false;
    // Se cuenta desde la hora prevista para mantener la media; tras una parada se empieza de nuevo
    this.toca = this.toca === null || Math.abs(t - this.toca) > cada ? t + cada : this.toca + cada;
    return true;
  }
  /** Milisegundos que se puede dormir antes de volver a mirar, dejando margen para el siguiente refresco. */
  espera(t) { return this.toca === null ? 0 : Math.max(0, this.toca - t - 5); }
}
