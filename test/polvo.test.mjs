import { test } from 'node:test'; import assert from 'node:assert/strict';
import { DE_SERIE } from '../src/mascotas/especies.mjs'; import { Controlador } from '../src/motor/controlador.mjs'; import { Polvo, MAXIMO } from '../src/motor/polvo.mjs'; import { esqueleto } from '../src/motor/esqueletos.mjs'; import { colocarHuesos } from '../src/motor/malla.mjs';
const D = 1 / 60;
/** Corre a la derecha y de golpe el ratón vuelve a la izquierda. */
const carrera = (E, vuelve = true, escala = 1) => { const ev = [], c = new Controlador({ especie: E, escala, alEvento: (e) => ev.push(e) }), p = new Polvo(); c.limites = { x: 0, y: 0, w: 3000, h: 1400 }; c.mover(300, 500); const est = []; let mx = 300, max = 0;
  for (let i = 0; i < 200; i++) { const t = i * D; mx = t < 1 ? 300 + t * 560 * escala : vuelve ? Math.max(350, 860 - (t - 1) * 1900) : mx; c.mover(mx, 500); const d = c.paso(D); p.paso(D, d, E, escala); est.push(d.estado); max = Math.max(max, p.lista.length); for (const q of p.lista) assert.ok([q.x, q.y, q.h, q.r].every(Number.isFinite)); } return { ev, est, p, c, max }; };
for (const E of DE_SERIE) {
  test(`${E.nombre}: derrapa una vez al dar la vuelta y sigue corriendo`, () => { const r = carrera(E); assert.equal(r.ev.filter((e) => e === 'derrape').length, 1); const n = r.est.filter((e) => e === 'derrape').length * D; assert.ok(n > 0.25 && n < 0.8, 'dura ' + n); assert.ok(r.est.slice(r.est.lastIndexOf('derrape')).includes('corre')); assert.ok(r.max > 5 && r.max <= MAXIMO); });
  test(`${E.nombre}: no derrapa si solo se detiene`, () => assert.ok(!carrera(E, false).ev.includes('derrape')));
  if (E.malla) {
    const { default: m } = await import(`../src/mascotas/mallas/${E.malla}.mjs`), K = esqueleto(E).clips;
    test(`${E.nombre}: sentada, dormida y frenando apoya en el suelo sin hundirse`, () => { for (const [n, p] of [['sentada', K.sentada(1, E)], ['dormida', K.dormida(1, E)], ['frenazo', K.frenazo(1, 1)]]) { const { F, mundo } = colocarHuesos(m.huesos, p, E); for (const h in m.huesos) if (/^(pata|del|tras)3|^cola|^cabeza/.test(h)) for (const q of m.huesos[h]) { const y = mundo(F[h](q))[1]; assert.ok(y > -2.5, `${n} ${h} ${y}`); } const pies = Object.keys(m.huesos).filter((h) => /^(pata|del|tras)3/.test(h)).map((h) => mundo(F[h](m.huesos[h][0]))[1]); assert.ok(Math.min(...pies) < 6, n + ' ' + pies); } });
  }
}
test('el polvo desaparece del todo y no se acumula', () => { const { p } = carrera(DE_SERIE[0]); for (let i = 0; i < 120; i++) p.paso(D, null); assert.equal(p.vivo, false); });
