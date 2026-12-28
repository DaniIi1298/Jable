import { test } from 'node:test'; import assert from 'node:assert/strict';
import { Ritmo, ritmoDe, medirHz } from '../src/motor/ritmo.mjs';
// Dibujos de 10 segundos en un monitor de `hz`, con avisos que bailan un poco
const pasos = (hz, max) => { const r = new Ritmo(), l = []; for (let i = 0; i < hz * 10; i++) if (r.paso(i * 1000 / hz + Math.sin(i * 7.3) * Math.min(0.6, 60 / hz), max, hz)) l.push(i); return l; };
for (const [hz, base] of [[50, 50], [60, 60], [59.94, 59.94], [75, 75], [90, 90], [100, 50], [120, 60], [144, 72], [165, 55], [180, 60], [240, 60], [360, 51.43], [500, 50]]) test(`${hz} Hz: dibuja a ${base}, siempre a intervalos iguales`, () => {
  const R = ritmoDe(hz); assert.ok(Math.abs(R.activa - base) < 0.1, String(R.activa));
  for (const max of [R.activa, R.quieta]) { const l = pasos(hz, max), d = l.slice(1).map((x, i) => x - l[i]).slice(5), n = Math.round(hz / max); assert.ok(d.filter((x) => x === n).length / d.length > 0.98, `${max}: ${[...new Set(d)]}`); }
});
test('con batería gasta la mitad', () => { for (const hz of [60, 144, 240]) assert.equal(ritmoDe(hz, true).activa, ritmoDe(hz).activa / 2); });
test('si no se conocen los hercios supone 60', () => { for (const x of [0, undefined, null, NaN, 5000]) assert.equal(ritmoDe(x).activa, 60); });
test('mide los hercios aunque haya tirones', () => { for (const hz of [60, 75, 143.98, 239.76]) { let t = 0; const l = [0]; for (let i = 0; i < 40; i++) l.push(t += 1000 / hz * (i % 13 === 5 ? 3 : 1) + Math.sin(i * 3) * 0.2); assert.ok(Math.abs(medirHz(l) - hz) / hz < 0.03, `${hz} -> ${medirHz(l)}`); } assert.equal(medirHz([1, 2]), null); });
test('al despertar responde enseguida', () => { const r = new Ritmo(); r.paso(0, 20); assert.equal(r.paso(7, 20), false); assert.equal(r.paso(17, 60), true); });
test('tras una pausa larga no recupera dibujos de golpe', () => { const r = new Ritmo(); r.paso(0, 60); let n = 0; for (let t = 60000; t < 60100; t += 4) if (r.paso(t, 60)) n++; assert.ok(n <= 8, String(n)); });
