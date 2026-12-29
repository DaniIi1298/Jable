import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { createRequire } from 'node:module';
import { IDIOMAS, TEXTOS, GESTOS, ANIMALES, PALABRAS, resolver, texto, palabra, nombreAnimal, nombreGesto, nombreEntrada, textoFallo } from '../src/idiomas.mjs';
import { DE_SERIE, validarMascota } from '../src/mascotas/especies.mjs';
const require = createRequire(import.meta.url), { Ajustes, limpiar } = require('../src/main/ajustes.js'), { Mascotas } = require('../src/main/mascotas.js');
const lee = (f) => fs.readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const html = lee('ajustes/ajustes.html'), ventana = lee('ajustes/ajustes.mjs'), principal = lee('main/main.js'), opciones = lee('menu/opciones.mjs');
const huecos = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const claves = (o) => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? claves(v).map((x) => `${k}.${x}`) : [k])).sort();

test('los dos idiomas tienen los mismos textos, con los mismos huecos y ninguno vacío', () => {
  assert.deepEqual(claves(TEXTOS.en), claves(TEXTOS.es)); assert.deepEqual(claves(GESTOS.en), claves(GESTOS.es));
  for (const k in TEXTOS.es) { assert.deepEqual(huecos(TEXTOS.en[k]), huecos(TEXTOS.es[k]), k); for (const l of IDIOMAS) assert.ok(TEXTOS[l][k].trim(), `${l}.${k}`); }
});
test('en inglés no queda ningún texto en español', () => {
  const todo = [...Object.values(TEXTOS.en), ...Object.values(GESTOS.en).flatMap((g) => Object.values(g)), ...Object.values(ANIMALES), ...Object.values(PALABRAS)];
  for (const s of todo) assert.doesNotMatch(s.replace(/"\w+"/g, ''), /[áéíóúñ¿¡]|\b(el|la|los|las|de|del|con|que|una?|para|ratón|mascota)\b/i, s);
});
test('todo lo que pide el código existe, y no sobra ningún texto', () => {
  const usadas = new Set([...html.matchAll(/data-t(?:-aria)?="(\w+)"/g)].map((m) => m[1]));
  for (const s of [ventana, principal, opciones]) for (const [, dentro] of s.matchAll(/\bt\(([^()]*)/g)) for (const [, k] of dentro.matchAll(/'(\w+)'/g)) usadas.add(k);
  for (const f of ['mascotas/especies.mjs', 'main/mascotas.js']) for (const [, k] of lee(f).matchAll(/fallo\('(\w+)'/g)) usadas.add(k);
  assert.deepEqual([...usadas].sort(), Object.keys(TEXTOS.es).sort());
});
test('la ventana de ajustes no lleva textos escritos a mano', () => {
  const suelto = html.replace(/<title>.*?<\/title>|<h1>Jable<\/h1>|<option value="(es|en)".*?<\/option>/g, '').replace(/<[^>]+>/g, ' ').replace(/[\s.]+/g, '');
  assert.equal(suelto, ''); assert.doesNotMatch(html, /\s(aria-label|title|placeholder|alt)="/);
});
test('todos los animales, aspectos y colores tienen nombre en inglés', () => {
  for (const E of DE_SERIE) { assert.ok(ANIMALES[E.id], E.id); for (const n of [...E.variantes.map((v) => v[0]), ...E.editables.map((v) => v[1])]) assert.ok(Object.hasOwn(PALABRAS, n), `${E.id}: ${n}`); }
  assert.equal(palabra('en', 'Lomo'), 'Back'); assert.equal(palabra('es', 'Lomo'), 'Lomo');
});
test('todos los gestos de la ventana tienen nombre en cada animal e idioma', () => {
  const entradas = [...ventana.match(/const GESTOS = (.*);/)[1].matchAll(/\['(\w+)', '(\w+)'\]/g)], acciones = [...ventana.match(/const ACCIONES = (.*);/)[1].matchAll(/'(\w+)'/g)].map((m) => m[1]);
  assert.equal(entradas.length, 15); assert.equal(acciones.length, 8);
  for (const l of IDIOMAS) for (const E of DE_SERIE) { for (const a of [...acciones, ...entradas.map((e) => e[2])]) assert.ok(nombreGesto(l, E, a), `${l} ${E.id} ${a}`); for (const e of entradas) assert.ok(nombreEntrada(l, e[1]), `${l} ${e[1]}`); }
});
test('en automático se usa el idioma de Windows, y lo elegido manda', () => {
  assert.equal(resolver('auto', ['es-ES', 'en-US']), 'es'); assert.equal(resolver('auto', ['es-MX']), 'es'); assert.equal(resolver('auto', ['en-GB', 'es-ES']), 'en');
  assert.equal(resolver('auto', ['ca-ES', 'es-ES']), 'es'); assert.equal(resolver('auto', ['fr-FR']), 'en'); assert.equal(resolver('auto', []), 'en'); assert.equal(resolver(undefined, ['es']), 'es');
  assert.equal(resolver('en', ['es-ES']), 'en'); assert.equal(resolver('es', ['en-US']), 'es');
});
test('el idioma se guarda, y unos ajustes de la versión anterior siguen valiendo', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jable-'));
  try {
    fs.writeFileSync(path.join(dir, 'ajustes.json'), '{"mascota":"shiba","tamano":1.5}');
    const a = new Ajustes(dir); assert.equal(a.datos.idioma, 'auto'); assert.equal(a.datos.mascota, 'shiba'); a.cambiar({ idioma: 'en' });
    const b = new Ajustes(dir); assert.equal(b.datos.idioma, 'en'); assert.equal(b.datos.tamano, 1.5);
  } finally { fs.rmSync(dir, { recursive: true }); }
  for (const idioma of ['fr', '', null, 1]) assert.deepEqual(limpiar({ idioma }), {});
});
test('los errores al añadir una mascota salen en el idioma elegido', async () => {
  const base = { formato: 1, id: 'mia', nombre: 'Mía' }, falla = (d) => { try { validarMascota(d); } catch (e) { return e; } assert.fail('tenía que fallar'); };
  const casos = [[{}, 'errFormato'], [{ ...base, id: 'A' }, 'errId'], [{ ...base, id: 'panda' }, 'errReservado'], [{ ...base, base: 'x' }, 'errBase'], [{ ...base, nombre: '' }, 'errNombre'], [{ ...base, colores: { lomo: 'rojo' } }, 'errColor'], [{ ...base, proporciones: { cola: 9 } }, 'errProporcion']];
  for (const [d, k] of casos) { const e = falla(d); assert.equal(e.clave, k); assert.equal(textoFallo('es', e), e.message); assert.notEqual(textoFallo('en', e), e.message); for (const l of IDIOMAS) assert.doesNotMatch(textoFallo(l, e), /undefined|\{/); }
  assert.equal(textoFallo('en', falla({ ...base, id: 'panda' })), 'The id "panda" is reserved.');
  const m = new Mascotas(os.tmpdir());
  await assert.rejects(m.anadir('{'), (e) => e.clave === 'errJson'); await assert.rejects(m.anadir('x'.repeat(50001)), (e) => e.clave === 'errGrande');
  assert.equal(textoFallo('en', new Error('EACCES')), 'EACCES');
});
test('las mascotas del usuario conservan su nombre', () => {
  const m = validarMascota({ formato: 1, id: 'rojo', nombre: 'Rojo', base: 'panda-rojo' });
  assert.equal(nombreAnimal('en', m), 'Rojo'); assert.equal(nombreAnimal('en', DE_SERIE[3]), 'Red panda'); assert.equal(nombreAnimal('es', DE_SERIE[3]), 'Panda rojo');
  assert.equal(texto('en', 'anadida', { nombre: '$& {k}' }), '$& {k} is now on your desktop.');
});
