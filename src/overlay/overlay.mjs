import { dibujar } from '../motor/rig.mjs';
import { Controlador } from '../motor/controlador.mjs';
import { Sonidos } from '../motor/sonidos.mjs';
import { dibujarMarca } from '../motor/marca.mjs';
import { Polvo, dibujarPolvo } from '../motor/polvo.mjs';
import { Ritmo, ritmoDe, medirHz } from '../motor/ritmo.mjs';

const ARRIBA = 150, ABAJO = 45, MEDIO = 105; // espacio alrededor de los pies, en unidades
const lienzo = document.getElementById('mascota'), ctx = lienzo.getContext('2d');
const lMarca = document.getElementById('marca'), cMarca = lMarca.getContext('2d');
const lPolvo = document.getElementById('polvo'), cPolvo = lPolvo.getContext('2d'), polvo = new Polvo();
let A = null, capa = null, ultimo = null;
const son = new Sonidos();
const ctl = new Controlador({ alEvento: (id) => { if (capa?.lider) son.tocar(id, ctl.especie); } });

function dimensionar() {
  if (!A) return;
  const e = A.tamano, r = devicePixelRatio, w = MEDIO * 2 * e, h = (ARRIBA + ABAJO) * e;
  lienzo.width = Math.ceil(w * r); lienzo.height = Math.ceil(h * r); lienzo.style.width = w + 'px'; lienzo.style.height = h + 'px';
  lMarca.width = lMarca.height = Math.ceil(48 * r); lMarca.style.width = lMarca.style.height = '48px';
  cMarca.setTransform(r, 0, 0, r, 24 * r, 24 * r); cMarca.clearRect(-24, -24, 48, 48);
  dibujarMarca(cMarca, A.marca, A.marcaColor, A.marcaTamano, A.especie);
}
jable.oir('ajustes', (a) => {
  A = a; ctl.poner(a.especie); ctl.escala = a.tamano; ctl.permitidos = a.gestos; son.ajustar(a);
  A.pintada = { ...a.especie, colores: { ...a.especie.colores, ...a.colores } }; dimensionar(); despierta();
});
jable.oir('capa', (c) => { hz = null; muestras = []; if (capa?.lider && !c.lider) { for (const l of [lienzo, lPolvo]) l.style.visibility = 'hidden'; ctl.soltar(1); } capa = c; despierta(); }); // al ceder el mando se borra lo que había dibujado
jable.oir('raton', (x, y) => {
  if (!capa) return;
  tMov = performance.now(); if (ctl.tranquilo || ctl.parada) despierta();
  if (capa.lider) { const p = capa.pantallas.find((d) => x >= d.x && x < d.x + d.width && y >= d.y - 80 && y < d.y + d.height + 80); if (p) ctl.limites = { x: p.x, y: p.y, w: p.width, h: p.height }; ctl.mover(x, y); }
  const mx = x - capa.limites.x, my = y - capa.limites.y;
  lMarca.style.visibility = A?.marca !== 'ninguna' ? 'visible' : 'hidden';
  lMarca.style.transform = `translate(${mx - 24}px,${my - 24}px)`;
});
jable.oir('entrada', (tipo, dato) => {
  tMov = performance.now(); despierta();
  if (tipo === 'probar') { if (dato === 'propio') ctl.gestoPropio(); else if (dato === 'rodar') { ctl.rueda(1); ctl.rueda(1); ctl.rueda(1); } else ctl.lanzar(dato); }
  else if (tipo === 'ocupado') ctl.ocupado = dato;
  else if (['pulsar', 'soltar', 'rueda', 'volumen'].includes(tipo)) ctl[tipo](dato);
});
jable.oir('dibujo', (d) => { pintar(d); pintarPolvo(d.polvo); });

function pintar(d) {
  if (!A || !capa) return;
  const e = A.tamano, x = d.x - capa.limites.x, y = d.y - capa.limites.y, L = capa.limites;
  if (x < -MEDIO * e || y < -ABAJO * e || x > L.width + MEDIO * e || y > L.height + ARRIBA * e) { lienzo.style.visibility = 'hidden'; return; }
  const k = devicePixelRatio * e;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, lienzo.width, lienzo.height);
  ctx.setTransform(k, 0, 0, k, MEDIO * k, ARRIBA * k);
  dibujar(ctx, d.pose, { especie: A.pintada, contorno: A.contorno, grosor: A.grosor, sombreado: A.sombreado });
  lienzo.style.transform = `translate(${x - MEDIO * e}px,${y - ARRIBA * e}px)`; lienzo.style.visibility = 'visible';
}
/** El polvo se queda en el suelo mientras la mascota se va: tiene su propio lienzo, que solo existe cuando hace falta. */
function pintarPolvo(lista) {
  if (!A || !capa) return;
  if (!lista?.length) { lPolvo.style.visibility = 'hidden'; return; }
  const r = devicePixelRatio, L = capa.limites, b = Polvo.prototype.caja.call({ lista });
  const x0 = Math.max(0, Math.floor(b.x - L.x)), y0 = Math.max(0, Math.floor(b.y - L.y)), w = Math.min(L.width, Math.ceil(b.x + b.w - L.x)) - x0, h = Math.min(L.height, Math.ceil(b.y + b.h - L.y)) - y0;
  if (w <= 0 || h <= 0) { lPolvo.style.visibility = 'hidden'; return; }
  // Crece a saltos para no pedir memoria en cada dibujo, y vuelve a encoger si sobra mucho
  const W = Math.ceil(w * r / 128) * 128, H = Math.ceil(h * r / 64) * 64;
  if (lPolvo.width < W || lPolvo.height < H || lPolvo.width > W * 3) { lPolvo.width = W; lPolvo.height = H; lPolvo.style.width = W / r + 'px'; lPolvo.style.height = H / r + 'px'; }
  cPolvo.setTransform(1, 0, 0, 1, 0, 0); cPolvo.clearRect(0, 0, lPolvo.width, lPolvo.height);
  cPolvo.setTransform(r, 0, 0, r, -(x0 + L.x) * r, -(y0 + L.y) * r); dibujarPolvo(cPolvo, lista, A.tamano);
  lPolvo.style.transform = `translate(${x0}px,${y0}px)`; lPolvo.style.visibility = 'visible';
}
const ritmo = new Ritmo();
let siesta = 0, cuadro = 0, tMov = 0, fuera = false;
const trabaja = () => capa?.lider && A?.activa;
/** Vuelve a dibujar en el próximo refresco, aunque estuviera descansando. */
function despierta() {
  if (siesta) { clearTimeout(siesta); siesta = 0; }
  if (!cuadro && trabaja()) cuadro = requestAnimationFrame(bucle);
}
/** ¿Toca la mascota alguno de los otros monitores? */
const enOtro = (d) => { const e = A.tamano; return capa.pantallas.slice(1).some((p) => d.x > p.x - MEDIO * e && d.x < p.x + p.width + MEDIO * e && d.y > p.y - ABAJO * e && d.y < p.y + p.height + ARRIBA * e); };
// Los hercios se miden de verdad, no solo se preguntan: cada ventana sigue a su monitor y el usuario puede cambiarlos
let hz = null, muestras = [], tMedida = -1e9;
function medir(t) {
  if (!muestras) { if (t - tMedida < 60000) return false; muestras = []; }
  muestras.push(t); if (muestras.length < 40) return true;
  let m = medirHz(muestras);
  if (m) { if (capa.hz && Math.abs(m - capa.hz) / capa.hz < 0.08) m = capa.hz; if (m !== hz) jable.hz(m); hz = globalThis.__hz = m; } // casi igual a lo que dice Windows: se usa ese, que es exacto
  muestras = null; tMedida = t; return false;
}
function bucle(t) {
  cuadro = 0;
  if (!trabaja()) { ultimo = null; return; }
  // Entre dibujo y dibujo no se pide ningún refresco: en un monitor de 240 Hz eran 180 despertares de más por segundo
  const R = ritmoDe(hz ?? capa.hz, A.ahorro), calma = polvo.vivo ? R.activa : ctl.tranquilo ? R.tranquila : ctl.parada && t - tMov > 1000 ? R.quieta : R.activa;
  if (ritmo.paso(t, calma, hz ?? capa.hz)) {
    const dt = Math.min(0.1, ultimo === null ? 0.016 : (t - ultimo) / 1000), d = ctl.paso(dt); ultimo = t;
    if (d) {
      ctl.tranquilo = d.tranquilo; ctl.parada = d.estado === 'quieta' && !ctl.mimo; pintar(d);
      const habia = polvo.vivo; polvo.paso(dt, d, ctl.especie, ctl.escala);
      if (habia || polvo.vivo) pintarPolvo(polvo.lista);
      // A las demás ventanas solo se les manda mientras se vea allí, y una vez más para que la borren
      if (capa.pantallas.length > 1) { const o = enOtro(d) || polvo.lista.some((p) => enOtro(p)); if (o || fuera) jable.dibujo({ x: d.x, y: d.y, pose: d.pose, polvo: polvo.lista }); fuera = o; }
      globalThis.__estado = d.estado; globalThis.__mimo = ctl.mimo; globalThis.__cuadros = (globalThis.__cuadros ?? 0) + 1;
    }
  }
  const midiendo = medir(t), s = ritmo.espera(t);
  if (s > 4 && !midiendo) siesta = setTimeout(() => { siesta = 0; cuadro = requestAnimationFrame(bucle); }, s); else cuadro = requestAnimationFrame(bucle);
}
