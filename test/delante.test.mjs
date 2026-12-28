import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
const { Delante } = createRequire(import.meta.url)('../src/main/delante.js');
// Pila de ventanas de atrás hacia delante; las de `banda` siempre quedan arriba (como Inicio)
const escena = (pila, banda = []) => { const e = { pila, t: 0, subidas: 0 }; const win = { porEncima: (h, mias) => [...e.pila.slice(e.pila.indexOf(h) + 1), ...banda].filter((x) => !mias.includes(x)) }; const d = new Delante(win, () => e.t);
  e.paso = (ms = 60) => { e.t += ms; d.revisar([{ h: 1, subir() { e.subidas++; e.pila = [...e.pila.filter((x) => x !== 1), 1]; } }]); }; return e; };
test('sube por delante de un desplegable nuevo', () => { const e = escena([5, 1, 7]); e.paso(); assert.equal(e.pila.at(-1), 1); e.paso(); assert.equal(e.subidas, 1); });
test('reabrir el desplegable varias veces sigue funcionando', () => { const e = escena([5, 1]); for (let i = 0; i < 12; i++) { e.pila = [5, 1, 7]; e.paso(); assert.equal(e.pila.at(-1), 1, 'vez ' + i); e.paso(1700); } });
test('no insiste contra lo que no se puede superar', () => { const e = escena([5, 1], [9]); for (let i = 0; i < 100; i++) e.paso(); assert.ok(e.subidas <= 3, String(e.subidas)); });
test('aunque Inicio esté abierto, supera a un menú normal', () => { const e = escena([5, 1], [9]); e.paso(); e.pila = [5, 1, 7]; e.paso(); assert.equal(e.pila.at(-1), 1); });
test('no pelea sin fin con otra app siempre visible', () => { const e = escena([1, 8]); for (let i = 0; i < 100; i++) { e.pila = [1, 8]; e.paso(); } assert.ok(e.subidas < 20, String(e.subidas)); });
