// Se entera de que has borrado algo de la papelera: Windows pide confirmación y, al cerrarse esa ventana, quedan menos
// elementos que antes. Restaurar un archivo no pide nada, así que no cuenta. Aquí solo se mira: nunca se borra nada.
const { execFile } = require('node:child_process');
const path = require('node:path');
const PLAZO = 12000; // ms tras cerrarse la ventana en los que se espera que baje la cuenta

class Papelera {
  /** `dialogo()`: ¿está delante una confirmación del Explorador?; `contar()`: promesa con cuántos elementos hay, o null. */
  constructor({ dialogo, contar, alAbrir = () => {}, alBorrar, ahora = Date.now }) { Object.assign(this, { dialogo, contar, alAbrir, alBorrar, ahora, abierto: false, base: null, hasta: 0, contando: false, vez: 0 }); }
  async mirar() {
    const t = this.ahora(), d = this.dialogo();
    if (d && !this.abierto) {
      this.abierto = true; this.base = null; this.hasta = 0; const vez = ++this.vez; this.alAbrir();
      const n = await this.contar(); if (vez === this.vez) this.base = n; return;
    }
    if (d) return;
    if (this.abierto) { this.abierto = false; this.hasta = t + PLAZO; }
    if (t >= this.hasta || !this.base || this.contando) return;
    this.contando = true; const vez = this.vez, n = await this.contar(); this.contando = false;
    if (vez === this.vez && n !== null && n < this.base) { this.hasta = 0; this.alBorrar(); }
  }
}
/** Promesa con el sitio del icono en el escritorio, en píxeles físicos, o null si no se ve o tarda demasiado. */
const buscarIcono = () => new Promise((f) => { try { execFile(process.execPath, [path.join(__dirname, 'icono-papelera.js')], { env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' }, timeout: 4000, windowsHide: true, maxBuffer: 3e7 }, (_e, s) => { try { const r = JSON.parse(s); f(r?.celda ? r : null); } catch { f(null); } }); } catch { f(null); } });
module.exports = { Papelera, buscarIcono, PLAZO };
