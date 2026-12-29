import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
import { Controlador } from '../src/motor/controlador.mjs'; import { Libre } from '../src/motor/fisica.mjs'; import { Cosas, EFECTOS } from '../src/motor/cosas.mjs'; import { ESQUELETOS } from '../src/motor/esqueletos.mjs';
import { DE_SERIE } from '../src/mascotas/especies.mjs'; import { OPCIONES } from '../src/menu/opciones.mjs';
const { Papelera, PLAZO } = createRequire(import.meta.url)('../src/main/papelera.js');
const DT = 1 / 60, L = { x: 0, y: 0, w: 1600, h: 900, suelo: 860 }, L2 = { x: 1600, y: 100, w: 1280, h: 720, suelo: 780 };
const dado = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;
function nuevo(id = 'cabrito', { azar = dado(), escala = 1, permitidos = {}, M = [L] } = {}) { const ev = [], c = new Controlador({ especie: DE_SERIE.find((e) => e.id === id), escala, azar, permitidos: { iniciativa: false, ...permitidos }, alEvento: (e, f) => ev.push(e) }); c.limites = M[0]; c.monitores = M; c.mover(800, 500); pasa(c, 0.7); ev.length = 0; return { c, ev }; }
function pasa(c, s, f) { let d; for (let i = 0; i < Math.round(s * 60); i++) { f?.(i * DT, d); d = c.paso(DT); finito(d); } return d; }
const finito = (d) => { const f = (o, k) => { for (const q in o) { if (typeof o[q] === 'number') assert.ok(Number.isFinite(o[q]), `${k}.${q}`); else if (o[q] && typeof o[q] === 'object') f(o[q], `${k}.${q}`); } }; f(d, 'd'); };
/** Lleva el ratón despacio hasta su cuerpo. */
function acerca(c) { const cx = () => c.x, cy = () => c.y - c.S.bulto(c.especie).centro * c.escala; for (let i = 0; i < 240 && !c.encima; i++) { const dx = cx() - c.raton.x, dy = cy() - c.raton.y, d = Math.hypot(dx, dy) || 1, p = Math.min(d, 1.5); c.mover(c.raton.x + dx / d * p, c.raton.y + dy / d * p); c.paso(DT); } assert.ok(c.encima, 'el ratón está encima'); }
function coge(c) { acerca(c); c.pulsar(1); pasa(c, 0.25); assert.ok(c.libre?.mano, 'la tiene en la mano'); }

for (const E of DE_SERIE) test(`${E.id}: se coge, se lanza, rebota sin salirse y vuelve a seguir al ratón`, () => {
  for (const [vx, vy] of [[2600, -900], [-3000, 300], [200, -3500], [900, 2500]]) for (const escala of [0.6, 2]) {
    const { c, ev } = nuevo(E.id, { escala }); coge(c); assert.ok(ev.includes('coger')); assert.ok(!ev.includes('picotazo'), 'al cogerla no da un picotazo');
    const r = { ...c.raton }; pasa(c, 0.12, (t) => c.mover(r.x + vx * t, r.y + vy * t)); c.soltar(1); assert.ok(ev.includes('lanzada'));
    const radio = c.S.bulto(E).r * escala; let t = 0; for (; c.libre && t < 14; t += DT) { const d = c.paso(DT); finito(d); const l = c.libre; if (l) { assert.ok(l.x >= L.x + radio - 1 && l.x <= L.x + L.w - radio + 1, `x ${l.x}`); assert.ok(l.y >= L.y + radio * 0.79 - 1 && l.y <= L.suelo, `y ${l.y}`); } }
    assert.ok(!c.libre, 'acaba levantándose'); assert.ok(ev.includes('golpe')); c.mover(800, 400); pasa(c, 3); assert.ok(Math.hypot(c.x - 800, c.y - 400) < 160 * escala, 'vuelve con el ratón'); assert.equal(c.enMano, false);
  }
});
test('soltarla despacio la posa donde está, sin golpes ni mareo', () => { const { c, ev } = nuevo(); coge(c); const x = c.raton.x; pasa(c, 0.6, () => c.mover(x, 300)); c.soltar(1); pasa(c, 0.8); assert.ok(ev.includes('posada')); assert.ok(!ev.includes('golpe') && !ev.includes('lanzada')); assert.equal(c.libre, null); });
test('un golpe fuerte la deja viendo estrellas un momento', () => { const { c } = nuevo(); coge(c); const r = { ...c.raton }; pasa(c, 0.12, (t) => c.mover(r.x + 3400 * t, r.y)); c.soltar(1); const vistos = new Set(); pasa(c, 9, (_t, d) => d && vistos.add(d.estado)); assert.ok(vistos.has('lanzada') && vistos.has('mareada'), [...vistos].join()); });
test('en la mano, apretarla contra un borde la chafa y suena', () => { const { c, ev } = nuevo(); coge(c); const r = { ...c.raton }; let ex = 1; pasa(c, 0.5, (t, d) => { c.mover(Math.min(L.w - 1, r.x + 2500 * t), r.y); if (d) ex = Math.min(ex, d.pose.libre.ex); }); assert.ok(ev.includes('golpe')); assert.ok(ex < 0.9, `se aplasta: ${ex}`); });
test('un clic corto encima es un toque, y lejos de ella todo sigue igual', () => {
  const { c, ev } = nuevo(); assert.equal(c.atrapa, false); c.pulsar(1); c.soltar(1); assert.deepEqual(ev, ['picotazo']); pasa(c, 1.5); ev.length = 0;
  acerca(c); assert.equal(c.atrapa, true); c.pulsar(1); pasa(c, 0.05); c.soltar(1); assert.ok(ev.includes('picotazo')); assert.ok(!ev.includes('coger')); assert.equal(c.enMano, false);
});
test('usar la rueda encima deja de quedarse con el ratón un momento', () => { const { c } = nuevo(); acerca(c); assert.ok(c.atrapa); c.rueda(1); assert.equal(c.atrapa, false); });
test('desactivado, ni se coge ni abre el menú', () => { const { c, ev } = nuevo('panda', { permitidos: { agarrar: false, menu: false } }); acerca(c); assert.equal(c.atrapa, false); c.pulsar(1); pasa(c, 0.4); c.soltar(1); c.pulsar(2); c.soltar(2); assert.equal(c.libre, null); assert.ok(!ev.includes('menu') && !ev.includes('coger')); });
test('clic derecho encima abre el menú; lejos, el gesto de siempre', () => {
  const { c, ev } = nuevo(); c.pulsar(2); c.soltar(2); assert.deepEqual(ev, ['aletazo']); pasa(c, 2); ev.length = 0; acerca(c); c.pulsar(2); assert.ok(!ev.includes('menu'), 'se abre al soltar'); c.soltar(2); assert.ok(ev.includes('menu')); assert.ok(!ev.includes('aletazo'));
  c.menu = true; const x = c.x; pasa(c, 1, (t) => c.mover(800 + t * 300, 500)); assert.ok(Math.abs(c.x - x) < 3, 'espera quieta con el menú abierto'); c.elegir(null); pasa(c, 2); assert.ok(Math.abs(c.x - x) > 60);
});
test('cada opción del menú que es de la mascota hace algo', () => {
  const app = ['ensayar', 'sonido', 'pausar', 'ajustes'], ids = OPCIONES.filter(Boolean).map((o) => o.id); assert.equal(new Set(ids).size, ids.length);
  for (const id of ids.filter((i) => !app.includes(i))) { const { c, ev } = nuevo('shiba'); c.menu = true; c.elegir(id); pasa(c, 0.5); assert.ok(ev.length || c.siesta, id); assert.equal(c.menu, false); }
});
test('la siesta dura aunque muevas el ratón, y un toque la despierta', () => { const { c, ev } = nuevo(); c.elegir('siesta'); const d = pasa(c, 8, (t) => c.mover(800 + Math.sin(t) * 300, 200)); assert.equal(d.estado, 'dormida'); c.mover(c.x, c.y - 18); pasa(c, 0.1); assert.ok(c.atrapa); c.pulsar(1); c.soltar(1); assert.ok(ev.includes('despertar')); pasa(c, 4); assert.equal(c.siesta, false); });
for (const E of DE_SERIE) test(`${E.id}: juega con la pelota, se cansa y vuelve`, () => { const { c, ev } = nuevo(E.id, { escala: 1.4 }); c.elegir('pelota'); pasa(c, 34, () => { const b = c.cosas.pelota; assert.ok(b.x >= L.x && b.x <= L.w && b.y <= L.suelo && b.y >= L.y); }); assert.ok(ev.filter((e) => e === 'dar-pelota').length >= 3, `golpes: ${ev.filter((e) => e === 'dar-pelota').length}`); assert.equal(c.juego, null); assert.ok(Math.hypot(c.x - 800, c.y - 500) < 250); c.elegir('pelota'); assert.equal(c.cosas.pelota, null); });
test('la pelota se coge y se lanza', () => { const { c } = nuevo(); c.elegir('pelota'); pasa(c, 0.3); const b = c.cosas.pelota; c.mover(b.x, b.y); assert.ok(c.atrapa); c.pulsar(1); assert.ok(b.mano); const r = { ...c.raton }; pasa(c, 0.12, (t) => c.mover(r.x - 1500 * t, r.y - 600 * t)); c.soltar(1); assert.ok(b.vx < -600, `${b.vx}`); assert.ok(c.juego, 'va a por ella'); });

for (const E of DE_SERIE) test(`${E.id}: va a la papelera y la vacía, venga de donde venga`, () => {
  const S = ESQUELETOS[E.cuerpo], ids = S.clips.BASURA(E); assert.ok(ids.length); for (const id of ids) { const A = S.clips.ACCIONES[id]; assert.ok(EFECTOS.includes(A.efecto) && A.golpe < A.dur && A.lejos > 0, id); assert.ok(Math.abs(A.mueve(0)) < 0.01 && Math.abs(A.mueve(A.dur)) < 0.6, `${id} acaba donde empezó: ${A.mueve(A.dur)}`); }
  for (const [x, y] of [[47, 52], [800, 800], [1590, 400]]) for (const escala of [0.8, 2]) { const { c, ev } = nuevo(E.id, { escala }); assert.ok(c.vaciar(x, y)); assert.equal(c.vaciar(x, y), false, 'no empieza dos veces'); pasa(c, 9); assert.ok(ev.some((e) => e.startsWith('basura-')), ev.join()); assert.ok(ids.some((i) => ev.includes(i))); assert.equal(c.escena, null); pasa(c, 5); assert.equal(c.cosas.cubo, null); assert.equal(c.cosas.vivo, false); }
});
test('cada animal tiene su propia animación para la papelera', () => { const v = DE_SERIE.map((E) => ESQUELETOS[E.cuerpo].clips.BASURA(E).join('+')); assert.equal(new Set(v).size, DE_SERIE.length, v.join()); });
test('el cabrito da una cornada o una coz, la mitad de las veces cada una', () => { const n = { cornada: 0, coz: 0 }, { c } = nuevo('cabrito', { azar: Math.random }); for (let i = 0; i < 4000; i++) { c.vaciar(500, 500); n[c.escena.id]++; c.dejarEscena(); c.cosas.cubo = null; } assert.ok(Math.abs(n.cornada - 2000) < 200, JSON.stringify(n)); assert.equal(n.cornada + n.coz, 4000); });
test('se puede coger a mitad de la escena y la papelera se va sola', () => { const { c } = nuevo('panda'); c.vaciar(700, 500); pasa(c, 0.6); c.mover(c.x, c.y - 20); c.paso(DT); c.pulsar(1); pasa(c, 0.3); assert.ok(c.libre?.mano); assert.equal(c.escena, null); pasa(c, 1); assert.equal(c.cosas.cubo, null); c.soltar(1); pasa(c, 6); assert.equal(c.libre, null); });
test('entre dos monitores: se lleva de uno a otro, y si se apaga uno no se pierde', () => {
  const { c } = nuevo('cabrito', { M: [L, L2] }); coge(c); pasa(c, 0.5, (t) => c.mover(800 + 2400 * t, 400)); assert.equal(c.libre.L.x, 1600); c.soltar(1); pasa(c, 0.2); c.monitores = [L]; c.revisarMonitores(); assert.equal(c.libre, null); c.mover(500, 500); pasa(c, 3); assert.ok(c.x < 700);
  const b = nuevo('t-rex', { M: [L, L2] }); b.c.vaciar(2000, 500); pasa(b.c, 9); assert.ok(b.ev.includes('basura-muerde'));
});
test('la física aguanta tirones bruscos y parones del ordenador', () => { const a = dado(3), l = new Libre({ x: 300, y: 300, r: 20, alto: 25, e: 1, L, azar: a }); for (let i = 0; i < 4000; i++) { if (i % 400 < 300) { if (l.fin) { l.fin = false; l.pasa('colgar'); } if (!l.mano) { l.llevar(300, 300); l.pasa('colgar'); } l.llevar(a() * 1600, a() * 900); } else if (l.mano) l.soltar(); l.paso(i % 50 ? DT : 0.1); for (const k of ['x', 'y', 'ang', 'va', 'est', 'ap']) assert.ok(Number.isFinite(l[k]), k); const f = l.forma(25); for (const k of ['ex', 'ey', 'lx', 'ly']) assert.ok(f[k] > 0.4 && f[k] < 1.6, `${k} ${f[k]}`); } });

// ---- darse cuenta de que has vaciado la papelera ----
function vigia(n) { const s = { t: 0, dialogo: false, n, veces: 0, abre: 0 }; const p = new Papelera({ dialogo: () => s.dialogo, contar: async () => s.n, alAbrir: () => s.abre++, alBorrar: () => s.veces++, ahora: () => s.t }); s.pasa = async (ms) => { for (let i = 0; i < ms; i += 200) { s.t += 200; await p.mirar(); } }; return s; }
test('confirmar el borrado avisa una sola vez', async () => { const s = vigia(5); await s.pasa(1000); s.dialogo = true; await s.pasa(1000); assert.equal(s.abre, 1); assert.equal(s.veces, 0, 'aún no ha confirmado'); s.dialogo = false; await s.pasa(400); s.n = 2; await s.pasa(400); s.n = 0; await s.pasa(3000); assert.equal(s.veces, 1); });
test('cancelar, restaurar o borrar otra cosa no avisa', async () => {
  const s = vigia(5); s.dialogo = true; await s.pasa(600); s.dialogo = false; await s.pasa(PLAZO + 1000); s.n = 0; await s.pasa(2000); assert.equal(s.veces, 0, 'canceló, y mucho después restauró');
  const r = vigia(5); await r.pasa(600); r.n = 0; await r.pasa(3000); assert.equal(r.veces, 0, 'restaurar no pide confirmación');
  const v = vigia(0); v.dialogo = true; await v.pasa(600); v.dialogo = false; await v.pasa(3000); assert.equal(v.veces, 0, 'ya estaba vacía'); const m = vigia(2); m.dialogo = true; await m.pasa(600); m.dialogo = false; m.n = 3; await m.pasa(3000); assert.equal(m.veces, 0, 'mandó algo a la papelera');
});
test('si no se puede contar, no pasa nada', async () => { const s = vigia(null); s.dialogo = true; await s.pasa(600); s.dialogo = false; await s.pasa(2000); assert.equal(s.veces, 0); });

// ---- el icono real del escritorio ----
const { preparar, colocar } = createRequire(import.meta.url)('../src/main/fondo.js');
for (const E of DE_SERIE) test(`${E.id}: juega con el icono real y lo devuelve a su sitio`, () => {
  for (const [x, y] of [[47, 52], [800, 500], [1550, 850]]) for (const lleno of [true, false]) {
    const { c, ev } = nuevo(E.id, { escala: 2 }), casa = { x, y, e: 1.7, img: { cx: 24, base: 45, lado: 48 }, parche: { x: x - 47, y: y - 50, w: 94, h: 117 }, lleno }; assert.ok(c.vaciar(x, y, casa));
    const q = () => c.cosas.lista().find((o) => o.c === 'cubo'); let d = c.paso(DT); assert.deepEqual([q().x, q().y, q().h, q().k, q().llena], [x, y, 0, 1, 1], 'empieza encima del de verdad'); assert.equal(d.cosas[0].c, 'parche');
    let fin = null, vacio = false; pasa(c, 14, () => { const u = q(); if (u) { fin = u; vacio ||= !u.llena; assert.ok(u.x > -40 && u.x < 1640, u.x); assert.ok(c.cosas.lista().some((o) => o.c === 'parche')); } });
    assert.ok(ev.some((e) => e.startsWith('basura-')) && vacio); assert.equal(c.cosas.cubo, null); assert.deepEqual([fin.x, fin.y, fin.h, fin.ang, fin.llena], [x, y, 0, 0, lleno ? 1 : 0], 'acaba donde estaba'); assert.ok(Math.abs(fin.sy - 1) < 0.05);
  }
});
test('si la coges a mitad, el icono vuelve solo a su sitio', () => { const { c } = nuevo('cabrito', { escala: 2 }), casa = { x: 47, y: 52, e: 1.7, img: { cx: 24, base: 45, lado: 48 }, parche: null, lleno: true }; c.vaciar(47, 52, casa); pasa(c, 0.7); c.coger(); let fin; pasa(c, 2, () => { fin = c.cosas.lista().find((o) => o.c === 'cubo') ?? fin; }); assert.equal(c.cosas.cubo, null); assert.deepEqual([fin.x, fin.y, fin.llena], [47, 52, 1]); });
test('la imagen de fondo se coloca igual que Windows', () => {
  const R = { l: 100, t: 0, r: 2020, b: 1080 }; assert.deepEqual(colocar(4, 960, 540, R), { sx: 2, sy: 2, x: 100, y: 0 }); assert.deepEqual(colocar(3, 1080, 1080, R), { sx: 1, sy: 1, x: 520, y: 0 }); assert.deepEqual(colocar(0, 920, 80, R), { sx: 1, sy: 1, x: 600, y: 500 }); assert.deepEqual(colocar(2, 192, 108, R), { sx: 10, sy: 10, x: 100, y: 0 }); assert.equal(colocar(4, 1080, 1080, R).y, -420);
});
test('reconstruye el fondo de detrás del icono y sabe dónde está', () => {
  const lado = 16, C = { x: 10, y: 6, ancho: 40, alto: 44 }, W = 120, H = 90, p = Buffer.alloc(W * H * 4), f = (x, y) => [(x * 2) % 256, (y * 2) % 256, 90]; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const [r, g, b] = f(x, y); p.set([b, g, r, 255], (y * W + x) * 4); }
  const icono = (v) => { const b = Buffer.alloc(lado * lado * 4); for (let j = 2; j < 15; j++) for (let i = 3; i < 13; i++) b.set([v, (i * 37 + j * 91) % 256, 255 - v, 255], (j * lado + i) * 4); return b; }, lleno = icono(240), vacio = icono(20);
  const cap = Buffer.alloc(C.ancho * C.alto * 4); for (let j = 0; j < C.alto; j++) for (let i = 0; i < C.ancho; i++) { let c = f(C.x + i, C.y + j); const X = i - 13, Y = j - 5; if (X >= 0 && Y >= 0 && X < lado && Y < lado && vacio[(Y * lado + X) * 4 + 3]) c = [...vacio.subarray((Y * lado + X) * 4, (Y * lado + X) * 4 + 3)]; cap.set([...c, 0], (j * C.ancho + i) * 4); }
  const b = (x) => x.toString('base64'), d = { x: C.x + 12, y: C.y + 2, lado, celda: C, lleno: b(lleno), vacio: b(vacio), captura: b(cap), fondo: { ruta: 'x', pos: 2, color: 0, rect: { l: 0, t: 0, r: W, b: H } } };
  const r = preparar(d, () => ({ w: W, h: H, p })); assert.equal(r.estado, 'vacio'); assert.deepEqual([r.icono.x, r.icono.y, r.icono.base, r.icono.cx, r.icono.alto], [C.x + 13, C.y + 5, 15, 8, 13]);
  for (let j = 0; j < C.alto; j++) for (let i = 0; i < C.ancho; i++) { const e = f(C.x + i, C.y + j), k = (j * C.ancho + i) * 4; for (let c = 0; c < 3; c++) assert.ok(Math.abs(r.parche[k + c] - e[c]) <= 1); }
  // Un fondo que no tiene nada que ver no se usa: mejor sin tapar que con un parche raro
  const q = Buffer.alloc(p.length); for (let k = 0; k < q.length; k += 4) q.set([(k * 7) % 256, 255 - (k % 200), 10, 255], k); assert.equal(preparar(d, () => ({ w: W, h: H, p: q })).parche, null); assert.equal(preparar({ ...d, fondo: null }, () => null).parche, null); assert.equal(preparar(null), null); assert.equal(preparar({ x: 1, y: 2 }), null);
});
test('clic derecho en la pelota también abre el menú, para poder guardarla', () => { const { c, ev } = nuevo(); c.elegir('pelota'); pasa(c, 0.4); const b = c.cosas.pelota; c.mover(b.x, b.y); assert.ok(c.atrapa); ev.length = 0; c.pulsar(2); c.soltar(2); assert.deepEqual(ev, ['menu']); c.elegir('pelota'); assert.equal(c.cosas.pelota, null); assert.equal(c.juego, null); });
