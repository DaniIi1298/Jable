const { spawn } = require('node:child_process');
const path = require('node:path');

/** Oculta y devuelve el puntero de Windows. Nunca lo oculta sin un guardián vivo. */
class Puntero {
  constructor(win) { this.win = win; this.oculto = false; this.quiere = false; }
  get disponible() { return !!this.win; }
  fijar(oculto) {
    this.quiere = !!oculto && this.disponible;
    if (!this.quiere) return this.devolver();
    if (this.oculto) return;
    if (this.listo) return this.aplicar();
    if (!this.guardian) this.arrancarGuardian();
  }
  arrancarGuardian() {
    const g = spawn(process.execPath, [path.join(__dirname, 'guardian.js')], { env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' }, stdio: ['pipe', 'pipe', 'ignore'], detached: true, windowsHide: true });
    this.guardian = g;
    g.stdout.once('data', () => { this.listo = true; if (this.quiere) this.aplicar(); });
    g.stdin.on('error', () => {});
    const caido = () => { if (this.guardian !== g) return; this.guardian = null; this.listo = false; this.devolver(); };
    g.on('exit', caido); g.on('error', caido);
  }
  aplicar() { this.oculto = true; this.tapada = false; if (!this.win.ocultar()) this.devolver(); }
  /** Sobre la barra de tareas hace falta ocultarlo de otra forma, y solo mientras se está en ella. */
  enBarra(si) {
    const v = !!si && this.oculto && !this.tapada; if (v === !!this.lupa) return;
    if (v) this.lupa = this.win.mostrarTodo(false); else { this.lupa = false; this.win.mostrarTodo(true); }
  }
  /** Con algo por delante de la mascota (Alt+Tab, Inicio…) se devuelve el puntero normal hasta que se quite. */
  tapar(si) {
    if (!this.oculto || !!si === !!this.tapada) return;
    if (si) { this.enBarra(false); this.tapada = true; this.win.restaurar(); }
    else { this.tapada = false; if (!this.win.ocultar()) this.devolver(); }
  }
  reaplicar() { if (this.oculto && !this.tapada) this.win.ocultar(); }
  devolver() { this.oculto = this.tapada = false; try { if (this.lupa) this.enBarra(false); } catch {} try { this.win?.restaurar(); } catch {} }
  cerrar() { this.quiere = false; this.devolver(); this.guardian?.stdin.end(); }
}
module.exports = { Puntero };
