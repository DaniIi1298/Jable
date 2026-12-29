// La ventana de la mascota con un navegador de mentira: cambiar un ajuste no puede dejarla sin dibujo
import test from 'node:test'; import assert from 'node:assert/strict'; import { Controlador } from '../src/motor/controlador.mjs'; import { dibujarMarca, ALCANCE } from '../src/motor/marca.mjs'; import { DE_SERIE } from '../src/mascotas/especies.mjs';
const nada = () => new Proxy(function () {}, { get: (_o, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'a' ? 1 : nada()), apply: () => nada(), set: () => true });
function lienzo() {
  const l = { style: {}, pintado: 0, veces: 0, _w: 0, _h: 0, addEventListener() {} };
  for (const [k, p] of [['width', '_w'], ['height', '_h']]) Object.defineProperty(l, k, { get: () => l[p], set: (v) => { l[p] = v; l.pintado = 0; } }); // como en un navegador: tocar el tamaño lo borra
  const c = new Proxy({}, { get: (_o, k) => (k === 'fill' || k === 'stroke' || k === 'drawImage' ? () => { l.pintado++; l.veces++; } : k === 'clearRect' ? () => { l.pintado = 0; } : k === 'getTransform' ? () => ({ a: 1, e: 0, f: 0 }) : () => nada()), set: () => true });
  l.getContext = (t) => (t === '2d' ? c : null); return l;
}
const L = {}, oye = {}; let cuadros = [], t = 0;
Object.assign(globalThis, { devicePixelRatio: 1, addEventListener() {}, requestAnimationFrame: (f) => cuadros.push(f), jable: new Proxy({}, { get: (_o, k) => (k === 'oir' ? (c, f) => { oye[c] = f; } : () => {}) }), document: { getElementById: (id) => (L[id] ??= lienzo()), createElement: () => lienzo(), documentElement: {} } });
const quejas = console.error; console.error = () => {}; // sin WebGL usa el dibujo de reserva, y lo dice
await import('../src/overlay/overlay.mjs');
const refresca = (n) => { for (let i = 0; i < n; i++) { t += 16.7; const c = cuadros; cuadros = []; for (const f of c) f(t); } };
const pon = (E, tamano, mas = {}) => oye.ajustes({ activa: true, especie: E, tamano, colores: {}, gestos: {}, contorno: null, grosor: 2.2, sombreado: true, marca: 'huella', marcaColor: '#d9622b', marcaTamano: 1, sonido: false, volumen: 0, ...mas });
const pantalla = (x) => ({ x, y: 0, width: 1600, height: 900, suelo: 860 });
const espera = async () => { for (let i = 0; i < 12; i++) { refresca(6); await new Promise((f) => setTimeout(f, 15)); } };

test('al arrastrar el tamaño la mascota no desaparece y mide lo que se pide', async () => {
  oye.capa({ lider: true, hz: 60, limites: pantalla(0), pantallas: [pantalla(0)] });
  for (const E of DE_SERIE) {
    pon(E, 1); oye.raton(800, 450); await espera(); const m = L.mascota; assert.ok(m.pintado && m.style.visibility === 'visible', E.id);
    for (const e of [0.6, 1.35, 2, 1.95, 0.75, 1]) { pon(E, e); assert.ok(m.pintado, `${E.id} se borra al ${e}`); assert.equal(m.style.height, 195 * e + 'px'); assert.equal(m.width, Math.ceil(210 * e)); }
    pon(E, 1, { colores: { borde: '#112233' } }); assert.ok(m.pintado, E.id + ' se borra al cambiar un color');
  }
});
test('cambiar a un animal de otro cuerpo no falla y se dibuja enseguida', async () => { for (const id of ['hubara', 't-rex', 'panda', 'hubara']) { pon(DE_SERIE.find((e) => e.id === id), 1.5); await espera(); assert.ok(L.mascota.pintado && L.mascota.style.visibility === 'visible', id); } });
test('en el monitor donde ya no está, agrandarla no deja una copia', () => {
  oye.capa({ lider: false, hz: 60, limites: pantalla(1600), pantallas: [pantalla(1600), pantalla(0)] }); const E = DE_SERIE[1]; pon(E, 1);
  const pose = globalThis.__pose, m = L.mascota; assert.equal(pose, undefined); m.style.visibility = 'hidden'; const antes = m.veces; pon(E, 2); assert.equal(m.style.visibility, 'hidden'); assert.equal(m.veces, antes); console.error = quejas;
});
test('la pelota cambia de tamaño con la mascota, sin hundirse en el suelo', () => {
  const c = new Controlador({ escala: 0.6, permitidos: { iniciativa: false } }), M = { x: 0, y: 0, w: 1600, h: 900, suelo: 860 }; c.monitores = [M]; c.limites = M; c.poner(DE_SERIE[1]); c.mover(800, 450); const pasa = (s) => { for (let i = 0; i < s * 60; i++) c.paso(1 / 60); };
  pasa(0.5); c.elegir('pelota'); pasa(45); const b = c.cosas.pelota, r = b.r; assert.ok(Math.abs(b.y + r - 860) < 0.6);
  c.escala = 1.8; pasa(0.2); assert.ok(Math.abs(b.r / r - 3) < 1e-9); pasa(3); assert.ok(Math.abs(b.y + b.r - 860) < 0.6, 'se hunde'); c.escala = 0.6; pasa(3); assert.ok(Math.abs(b.r - r) < 1e-9 && Math.abs(b.y + b.r - 860) < 0.6, 'flota');
});
test('la marca del cursor cabe entera en su lienzo, sea cual sea su tamaño', () => {
  for (const E of DE_SERIE) for (const tipo of ['huella', 'punto']) for (const k of [0.6, 1, 1.4, 2]) {
    let esc = 0, lejos = 0; const apunta = (x, y, r) => { lejos = Math.max(lejos, (Math.hypot(x, y) + r) * esc); };
    dibujarMarca({ save() {}, restore() {}, rotate() {}, beginPath() {}, fill() {}, scale: (v) => { esc = v; }, arc: (x, y, r) => apunta(x, y, r), ellipse: (x, y, a, b) => apunta(x, y, Math.max(a, b)) }, tipo, '#d9622b', k, E);
    pon(E, 1, { marca: tipo, marcaTamano: k }); const l = L.marca, medio = parseFloat(l.style.width) / 2; assert.ok(lejos > 0 && lejos <= medio, `${E.id} ${tipo} ${k}: llega a ${lejos} y caben ${medio}`); assert.ok(l.width >= medio * 2 && medio >= ALCANCE * k); assert.equal(parseFloat(l.style.margin), -medio);
  }
});
