import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
const { Puntero } = createRequire(import.meta.url)('../src/main/puntero.js');
const nuevo = () => { const s = { flecha: true, lupa: true, cambios: 0 }; const p = new Puntero({ ocultar() { s.flecha = false; s.cambios++; return true; }, restaurar() { s.flecha = true; s.cambios++; return true; }, mostrarTodo(v) { s.lupa = v; return true; } }); p.listo = true; p.guardian = {}; p.fijar(true); return { p, s, visible: () => s.flecha && s.lupa }; };
test('Alt+Tab devuelve el puntero y al cerrarlo se vuelve a ocultar', () => { const { p, visible } = nuevo(); assert.equal(visible(), false); p.tapar(true); assert.equal(visible(), true); p.tapar(false); assert.equal(visible(), false); });
test('Alt+Tab con el ratón sobre la barra también lo devuelve', () => { const { p, visible } = nuevo(); p.enBarra(true); p.tapar(true); p.enBarra(true); assert.equal(visible(), true); });
test('no repite llamadas mientras nada cambia', () => { const { p, s } = nuevo(); p.tapar(true); const n = s.cambios; for (let i = 0; i < 50; i++) p.tapar(true); assert.equal(s.cambios, n); });
test('pausar durante Alt+Tab deja el puntero visible', () => { const { p, visible } = nuevo(); p.tapar(true); p.fijar(false); p.tapar(false); assert.equal(visible(), true); p.fijar(true); assert.equal(visible(), false); });
test('desbloquear el PC con algo delante no lo oculta', () => { const { p, visible } = nuevo(); p.tapar(true); p.reaplicar(); assert.equal(visible(), true); });
