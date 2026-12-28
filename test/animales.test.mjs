import { test } from 'node:test'; import assert from 'node:assert/strict';
import { Controlador } from '../src/motor/controlador.mjs'; import { DE_SERIE, validarMascota } from '../src/mascotas/especies.mjs'; import { dibujar } from '../src/motor/rig.mjs';
// Lienzo de mentira que falla si le llega un número no válido
const lienzo = () => { const g = { addColorStop() {} }; return new Proxy({}, { get: (o, k) => (k in o ? o[k] : (...a) => { for (const x of a) if (typeof x === 'number') assert.ok(Number.isFinite(x), String(k)); if (k === 'ellipse' || k === 'arc') assert.ok(a[2] >= 0); return g; }), set: (o, k, v) => { if (typeof v === 'number') assert.ok(Number.isFinite(v), String(k)); o[k] = v; return true; } }); };
const D = 1 / 60;
for (const E of DE_SERIE) test(`${E.nombre}: recorre todos los estados y se dibuja sin errores`, () => {
  const c = new Controlador({ especie: E, permitidos: { iniciativa: false } }), v = new Set(), ctx = lienzo(); c.limites = { x: 0, y: 0, w: 1920, h: 1080 }; c.mover(900, 500);
  const corre = (s, f) => { for (let i = 0; i < s / D; i++) { f?.(i * D); const d = c.paso(D); v.add(d.estado); if (i % 3 === 0) dibujar(ctx, d.pose, { especie: E, contorno: '#ffffff' }); } };
  corre(0.4); c.mover(1000, 560); corre(1); c.mover(1300, 700); corre(2); c.mover(100, 100); corre(4);
  for (const a of ['picotazo', 'aletazo', 'salto', 'canto', 'cortejo', 'caida', 'despertar']) { assert.ok(c.lanzar(a), a); corre(4.2); }
  c.rueda(1); c.rueda(1); corre(1.5); c.pulsar(1); corre(1, (t) => c.mover(100 + t * 300, 200)); c.soltar(1); c.ocupado = true; corre(2); c.ocupado = false; corre(14);
  for (const e of ['pasea', 'vuelo', 'quieta', 'sentada', 'dormida', 'bola', 'carga', 'picotazo', 'cortejo', 'caida']) assert.ok(v.has(e), `${E.id}: falta ${e}`);
});
test('cambiar de animal en plena acción no rompe nada', () => { const c = new Controlador({ especie: DE_SERIE[0] }), ctx = lienzo(); c.mover(500, 500); for (let i = 0; i < 40; i++) { const E = DE_SERIE[i % DE_SERIE.length]; c.poner(E); c.lanzar('cortejo'); for (let k = 0; k < 5; k++) dibujar(ctx, c.paso(D).pose, { especie: E, contorno: null }); } });
test('una mascota puede partir de cualquier animal de serie', () => { const m = validarMascota({ formato: 1, id: 'mi-shiba', nombre: 'Kuro', base: 'shiba', colores: { pelo: '#222222' } }); assert.equal(m.cuerpo, 'cuadrupedo'); assert.equal(m.colores.pelo, '#222222'); assert.deepEqual(validarMascota(JSON.parse(JSON.stringify(m))), m); assert.throws(() => validarMascota({ formato: 1, id: 'xx', nombre: 'a', base: 'dragon' }), /base/); assert.throws(() => validarMascota({ formato: 1, id: 'panda', nombre: 'a' }), /reservado/); });
