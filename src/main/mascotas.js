const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const especies = () => import(pathToFileURL(path.join(__dirname, '../mascotas/especies.mjs')).href);
const idiomas = () => import(pathToFileURL(path.join(__dirname, '../idiomas.mjs')).href);

/** Mascotas añadidas por el usuario, guardadas como JSON en su carpeta de datos. */
class Mascotas {
  constructor(dir) { this.dir = path.join(dir, 'mascotas'); this.lista = []; }
  async cargar() {
    const { DE_SERIE, validarMascota } = await especies();
    const r = [...DE_SERIE];
    for (const f of await fs.readdir(this.dir).catch(() => [])) {
      if (!f.endsWith('.jable')) continue;
      try { const m = validarMascota(JSON.parse(await fs.readFile(path.join(this.dir, f), 'utf8'))); if (!r.some((x) => x.id === m.id)) r.push(m); } catch {}
    }
    return (this.lista = r);
  }
  async anadir(texto) {
    const { validarMascota } = await especies(), { fallo } = await idiomas();
    if (typeof texto !== 'string' || texto.length > 50000) throw fallo('errGrande');
    let d; try { d = JSON.parse(texto); } catch { throw fallo('errJson'); }
    const m = validarMascota(d);
    await fs.mkdir(this.dir, { recursive: true });
    await fs.writeFile(path.join(this.dir, m.id + '.jable'), JSON.stringify(m, null, 2));
    await this.cargar(); return m;
  }
  buscar(id) { return this.lista.find((m) => m.id === id) ?? this.lista[0]; }
}
module.exports = { Mascotas };
