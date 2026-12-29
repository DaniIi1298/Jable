const fs = require('node:fs');
const path = require('node:path');

const DEFECTO = Object.freeze({
  mascota: 'hubara', tamano: 1, contorno: '#fffaf0', grosor: 2.2, sombreado: true, colores: {},
  puntero: 'acompanar', marca: 'huella', marcaColor: '#d9622b', marcaTamano: 1,
  sonido: false, volumen: 0.4, gestos: {},
  atajo: 'CommandOrControl+Alt+J', ocultarEnCapturas: true, arrancarConSistema: false, activa: true, ocultarEnCompleta: true, ahorroBateria: true,
  idioma: 'auto',
});
const HEX = /^#[0-9a-f]{6}$/i;
const num = (a, b) => (v) => typeof v === 'number' && v >= a && v <= b;
const bool = (v) => typeof v === 'boolean';
const REGLAS = {
  mascota: (v) => typeof v === 'string' && /^[a-z0-9-]{2,40}$/.test(v),
  tamano: num(0.6, 2), contorno: (v) => v === null || HEX.test(v), grosor: num(1, 4), sombreado: bool,
  colores: (v) => v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).every((c) => HEX.test(c)),
  puntero: (v) => ['acompanar', 'sustituir'].includes(v), marca: (v) => ['huella', 'punto', 'ninguna'].includes(v),
  marcaColor: (v) => HEX.test(v), marcaTamano: num(0.6, 2), sonido: bool, volumen: num(0, 1),
  gestos: (v) => v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).every(bool),
  atajo: (v) => typeof v === 'string' && v.length < 60, ocultarEnCapturas: bool, arrancarConSistema: bool, activa: bool, ocultarEnCompleta: bool, ahorroBateria: bool,
  idioma: (v) => ['auto', 'es', 'en'].includes(v),
};
/** Se queda solo con las claves conocidas y con valores válidos. */
function limpiar(d) {
  const r = {};
  for (const k in REGLAS) if (d && Object.hasOwn(d, k) && REGLAS[k](d[k])) r[k] = d[k];
  return r;
}
class Ajustes {
  constructor(dir) { this.archivo = path.join(dir, 'ajustes.json'); let d = {}; try { d = JSON.parse(fs.readFileSync(this.archivo, 'utf8')); } catch {} this.datos = { ...DEFECTO, ...limpiar(d) }; }
  cambiar(c) {
    this.datos = { ...this.datos, ...limpiar(c) };
    fs.mkdirSync(path.dirname(this.archivo), { recursive: true });
    fs.writeFileSync(this.archivo + '.tmp', JSON.stringify(this.datos, null, 2)); fs.renameSync(this.archivo + '.tmp', this.archivo);
    return this.datos;
  }
}
module.exports = { Ajustes, DEFECTO, limpiar };
