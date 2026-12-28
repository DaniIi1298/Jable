// Recuerda en qué monitores hay un juego o un vídeo a pantalla completa.
// Espera a verlo dos veces seguidas: así un cambio de ventana no hace parpadear a la mascota.
class Completa {
  constructor(veces = 2) { this.veces = veces; this.cuenta = new Map(); this.si = new Set(); }
  /** `vistas`: por cada monitor, si ahora está ocupado. Devuelve true si algo ha cambiado. */
  revisar(vistas) {
    let cambia = false;
    vistas.forEach((v, i) => {
      if (v === this.si.has(i)) { this.cuenta.set(i, 0); return; }
      const n = (this.cuenta.get(i) ?? 0) + 1; this.cuenta.set(i, n);
      if (n >= this.veces) { this.cuenta.set(i, 0); v ? this.si.add(i) : this.si.delete(i); cambia = true; }
    });
    return cambia;
  }
  olvidar() { const habia = this.si.size > 0; this.si.clear(); this.cuenta.clear(); return habia; }
}
module.exports = { Completa };
