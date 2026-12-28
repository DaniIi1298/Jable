import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
import { DE_SERIE } from '../src/mascotas/especies.mjs'; import { Controlador } from '../src/motor/controlador.mjs'; import { espejo } from '../src/motor/pose.mjs'; import { esqueleto } from '../src/motor/esqueletos.mjs'; import { colocarHuesos } from '../src/motor/malla.mjs';
const { Completa } = createRequire(import.meta.url)('../src/main/completa.js'), D = 1 / 60;
const nuevo = (E, permitidos = {}) => { let s = 7; const ev = [], c = new Controlador({ especie: E, permitidos, alEvento: (e) => ev.push(e), azar: () => (s = (s * 16807) % 2147483647) / 2147483647 }); c.limites = { x: 0, y: 0, w: 1920, h: 1080 }; c.ev = ev; c.mover(900, 500); return c; };
const corre = (c, seg, f) => { const v = []; for (let i = 0; i < seg / D; i++) { f?.(i * D); const d = c.paso(D); v.push(d.estado); for (const g in d.pose) for (const k in d.pose[g]) assert.ok(Number.isFinite(d.pose[g][k]), `${d.estado} ${g}.${k}`); } return v; };
const cuerpo = (c) => [c.x, c.y - (c.especie.cuerpo === 'ave' ? 30 : 22)];
/** Mueve el ratón poco a poco hasta (x, y). */
const llevar = (c, x, y, vel) => { while (Math.hypot(x - c.raton.x, y - c.raton.y) > 1) { const dx = x - c.raton.x, dy = y - c.raton.y, l = Math.hypot(dx, dy), p = Math.min(l, vel * D); c.mover(c.raton.x + dx / l * p, c.raton.y + dy / l * p); c.paso(D); } };
for (const E of DE_SERIE) {
  const propios = [...new Set([...esqueleto(E).clips.PROPIOS(E, false), ...esqueleto(E).clips.PROPIOS(E, true)])];
  test(`${E.nombre}: hace gestos, se sienta a los 5 s y duerme hacia los 11, siempre`, () => {
    const vistos = new Set();
    for (let k = 0; k < 12; k++) { const c = nuevo(E); for (let q = 0; q < k; q++) c.azar(); const v = corre(c, 45), sienta = v.indexOf('sentada') * D, duerme = v.indexOf('dormida') * D, antes = v.slice(0, v.indexOf('dormida')); assert.ok(sienta > 4.9 && sienta < 9.8, 'se sienta ' + sienta); assert.ok(duerme > 10.9 && duerme < 12, 'duerme ' + duerme); const g = propios.filter((p) => antes.includes(p)); assert.ok(g.length >= 1, antes.at(-1)); g.forEach((x) => vistos.add(x)); assert.ok(v.includes('sonar'), 'no sueña'); assert.ok(v.slice(v.indexOf('dormida')).every((x) => x === 'dormida' || x === 'sonar')); }
    assert.ok(vistos.size >= 4, [...vistos].join());
  });
  test(`${E.nombre}: aunque el PC diga que sigue ocupado, acaba durmiéndose`, () => { const c = nuevo(E); c.ocupado = true; const v = corre(c, 25); assert.ok(v.includes('carga')); assert.equal(v.at(-1) === 'dormida' || v.at(-1) === 'sonar', true, v.at(-1)); c.mover(1200, 500); corre(c, 3); c.ocupado = false; corre(c, 0.2); c.ocupado = true; assert.ok(corre(c, 5).includes('carga')); });
  test(`${E.nombre}: si mueves el ratón deja el gesto y te sigue`, () => { const c = nuevo(E); corre(c, 1); assert.ok(c.gestoPropio()); corre(c, 0.6); c.mover(1400, 500); const v = corre(c, 0.5); assert.ok(v.includes('corre') || v.includes('pasea') || v.includes('vuelo'), v.at(-1)); });
  test(`${E.nombre}: se puede desactivar`, () => { const c = nuevo(E, { iniciativa: false, caricias: false }), v = new Set(corre(c, 14)); assert.ok(!propios.some((p) => v.has(p))); assert.ok(v.has('dormida')); });
  test(`${E.nombre}: se deja acariciar despacio, y se aparta si no`, () => {
    const c = nuevo(E); corre(c, 1); let [x, y] = cuerpo(c); llevar(c, x, y, 150); const x0 = c.x; corre(c, 1.6, (t) => c.mover(x + Math.sin(t * 7) * 9, y)); assert.ok(c.mimo > 0.9, 'mimo ' + c.mimo); assert.ok(c.ev.includes('mimo')); assert.ok(!c.ev.includes('cortejo'), 'cree que lo sacuden'); assert.ok(Math.abs(c.x - x0) < 3);
    corre(c, 3.5); assert.equal(c.mimo, 0); assert.ok(Math.hypot(c.x - x0, 0) > 8, 'no se aparta'); // ratón parado encima
    const f = nuevo(E); corre(f, 1); [x, y] = cuerpo(f); for (let i = 0; i < 30; i++) { f.mover(x - 300 + i * 40, y); f.paso(D); } assert.equal(f.mimo, 0); // al pasar deprisa no cuenta
  });
  test(`${E.nombre}: distingue acariciar de sacudir`, () => {
    for (const [amp, hz] of [[12, 1.2], [18, 1.6], [22, 1.8]]) { const c = nuevo(E, { iniciativa: false }); corre(c, 1); const [x, y] = cuerpo(c); llevar(c, x, y, 150); corre(c, 3, (t) => c.mover(x + Math.sin(t * hz * 6.283) * amp, y)); assert.ok(c.ev.includes('mimo') && !c.ev.includes('cortejo') && !c.ev.includes('caida'), `caricia ${amp}/${hz}: ${c.ev}`); }
    for (const [amp, hz] of [[40, 2.4], [60, 2.4], [90, 1.8]]) { const c = nuevo(E, { iniciativa: false }); corre(c, 1); corre(c, 1.9, (t) => c.mover(900 + Math.sin(t * hz * 6.283) * amp, 500)); assert.ok(c.ev.includes('cortejo'), `sacudida ${amp}/${hz}: ${c.ev}`); }
  });
  test(`${E.nombre}: un clic corta las caricias`, () => { const c = nuevo(E); corre(c, 1); const [x, y] = cuerpo(c); llevar(c, x, y, 150); corre(c, 1, (t) => c.mover(x + Math.sin(t * 7) * 9, y)); c.pulsar(1); c.soltar(1); corre(c, 1); assert.ok(c.mimo < 0.1); });
  if (E.malla) { const { default: m } = await import(`../src/mascotas/mallas/${E.malla}.mjs`), K = esqueleto(E).clips; test(`${E.nombre}: sus gestos no rompen el modelo`, () => { for (const n of [...propios, 'sonar']) for (const g of [0, 1]) for (let t = 0; t < K.ACCIONES[n].dur; t += 0.07) { let p = K.quieta(t); p = g ? espejo(K.ACCIONES[n].pose(t, espejo(p), { especie: E })) : K.ACCIONES[n].pose(t, p, { especie: E }); const { F, mundo } = colocarHuesos(m.huesos, p, E); for (const h in m.huesos) for (const q of m.huesos[h]) { const w = mundo(F[h](q)); assert.ok(w.every(Number.isFinite), n + h); assert.ok(w[1] > -4, `${n} ${h} ${t.toFixed(2)} ${w[1]}`); } } }); }
}
test('mirarse dos veces en el espejo no cambia nada', () => { for (const E of DE_SERIE) { const p = esqueleto(E).clips.marcha(0.3, 0.5, 1); assert.deepEqual(JSON.stringify(espejo(espejo(p))).replaceAll('-0', '0'), JSON.stringify(p).replaceAll('-0', '0')); } });
test('pantalla completa: espera a verlo dos veces y cada monitor va por su lado', () => { const c = new Completa(); assert.equal(c.revisar([true, false]), false); assert.equal(c.revisar([true, false]), true); assert.deepEqual([...c.si], [0]); assert.equal(c.revisar([false, false]), false); assert.equal(c.revisar([true, false]), false); assert.equal(c.revisar([false, false]), false); assert.equal(c.revisar([false, false]), true); assert.equal(c.si.size, 0); });
