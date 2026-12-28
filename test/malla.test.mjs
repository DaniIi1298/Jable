import { test } from 'node:test'; import assert from 'node:assert/strict';
import { DE_SERIE } from '../src/mascotas/especies.mjs'; import { colocarHuesos, colorDe } from '../src/motor/malla.mjs'; import { esqueleto } from '../src/motor/esqueletos.mjs';
const cerca = (a, b, m) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < m;
for (const base of DE_SERIE.filter((E) => E.malla)) {
  const { default: d } = await import(`../src/mascotas/mallas/${base.malla}.mjs`), K = esqueleto(base).clips, patas = Object.keys(d.huesos).filter((n) => /1\.[LR]$/.test(n));
  test(`${base.nombre}: todos los materiales tienen color`, () => { for (const v of base.variantes) for (const m of d.materiales) assert.match(colorDe(m, { ...base.colores, ...v[1] }), /^#[0-9a-f]{6}$/, m); });
  test(`${base.nombre}: en reposo los huesos quedan donde se modelaron`, () => { const { F } = colocarHuesos(d.huesos, K.reposo(), base); for (const n in d.huesos) if (!/[2-9]\./.test(n) && !/^(cola|cresta|gala|abierta)/.test(n)) assert.ok(cerca(F[n](d.huesos[n][0]), d.huesos[n][0], 1.5), n + ' ' + d.huesos[n][0] + ' -> ' + F[n](d.huesos[n][0])); });
  test(`${base.nombre}: ningún movimiento ni proporción rompe el modelo ni separa las patas`, () => {
    const poses = [K.quieta(1), K.sentada(1, base), K.dormida(1, base), K.carga(1, base), K.bola(1, 0, base), K.vuelo(0.2, 30)];
    for (let i = 0; i < 20; i++) poses.push(K.marcha(i / 20, 0, 1), K.marcha(i / 20, 1, 1));
    for (const n in K.ACCIONES) for (let t = 0; t < K.ACCIONES[n].dur; t += 0.1) poses.push(K.ACCIONES[n].pose(t, K.quieta(1), { especie: base, mira: null }));
    for (const k of [0.6, 1, 1.5]) {
      const E = { ...base, proporciones: Object.fromEntries(Object.keys(base.proporciones).map((x) => [x, k])) };
      for (const p of poses) {
        const { F, mundo } = colocarHuesos(d.huesos, p, E);
        for (const n in d.huesos) for (const q of d.huesos[n]) assert.ok(mundo(F[n](q)).every(Number.isFinite), n);
        for (const n of patas) { const r = d.huesos[n.replace('1.', '2.')]?.[0]; if (r) assert.ok(cerca(F[n](r), F[n.replace('1.', '2.')](r), 0.05), n); }
      }
    }
  });
}
