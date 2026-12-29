import { dibujar } from '../motor/rig.mjs';
import { Controlador } from '../motor/controlador.mjs';
import { Sonidos } from '../motor/sonidos.mjs';
import { dibujarMarca, ALCANCE } from '../motor/marca.mjs';
import { Polvo, dibujarPolvo } from '../motor/polvo.mjs';
import { cajaCosas, dibujarCosas } from '../motor/cosas.mjs';
import { Ritmo, ritmoDe, medirHz } from '../motor/ritmo.mjs';

const ARRIBA = 150, ABAJO = 45, MEDIO = 105; // espacio alrededor de los pies, en unidades
const lienzo = document.getElementById('mascota'), ctx = lienzo.getContext('2d');
const lMarca = document.getElementById('marca'), cMarca = lMarca.getContext('2d');
const lPolvo = document.getElementById('polvo'), cPolvo = lPolvo.getContext('2d'), polvo = new Polvo();
const lCosas = document.getElementById('cosas'), cCosas = lCosas.getContext('2d');
let A = null, capa = null, ultimo = null, visto = null; // `visto`: lo último que se ha dibujado
const son = new Sonidos();
const ctl = new Controlador({ alEvento: (id, f) => { if (!capa?.lider) return; if (id === 'menu') { ctl.menu = true; jable.menu({ pelota: !!ctl.cosas.pelota, siesta: ctl.siesta }); } son.tocar(id, ctl.especie, f); } });

function dimensionar() {
  if (!A) return;
  const e = A.tamano, r = devicePixelRatio, w = MEDIO * 2 * e, h = (ARRIBA + ABAJO) * e;
  // Cambiar el tamaño de un lienzo lo borra: solo se hace si de verdad cambia
  const W = Math.ceil(w * r), H = Math.ceil(h * r); if (lienzo.width !== W || lienzo.height !== H) { lienzo.width = W; lienzo.height = H; } lienzo.style.width = w + 'px'; lienzo.style.height = h + 'px';
  // El lienzo de la marca crece con ella, y el margen deja su centro en el punto del clic
  const m = Math.ceil(ALCANCE * A.marcaTamano); lMarca.width = lMarca.height = Math.ceil(2 * m * r); lMarca.style.width = lMarca.style.height = 2 * m + 'px'; lMarca.style.margin = `${-m}px`;
  cMarca.setTransform(r, 0, 0, r, m * r, m * r); cMarca.clearRect(-m, -m, 2 * m, 2 * m);
  dibujarMarca(cMarca, A.marca, A.marcaColor, A.marcaTamano, A.especie);
}
jable.oir('ajustes', (a) => {
  const cuerpo = A?.especie.cuerpo; A = a; ctl.poner(a.especie); ctl.escala = a.tamano; ctl.permitidos = a.gestos; son.ajustar(a);
  A.pintada = { ...a.especie, colores: { ...a.especie.colores, ...a.colores } }; dimensionar(); repinta = true;
  // Se rehace en el acto: al arrastrar el tamaño o un color, esperar al próximo dibujo la hacía desaparecer. Si no se veía, no hay nada que rehacer
  if (visto && lienzo.style.visibility === 'visible') { if (cuerpo === a.especie.cuerpo) pintar(visto); else lienzo.style.visibility = 'hidden'; }
  if (!a.activa) soltarTodo(); despierta();
});
/** Suelta lo que tuviera en la mano, por si el aviso del ratón no llega. */
function soltarTodo() { ctl.presa = null; ctl.pideMenu = false; ctl.menu = false; ctl.soltar(1); atrapa(); }
jable.oir('capa', (c) => { hz = null; muestras = []; if (capa?.lider && !c.lider) { for (const l of [lienzo, lPolvo, lCosas]) l.style.visibility = 'hidden'; soltarTodo(); } capa = c; ctl.monitores = c.pantallas.map((p) => ({ x: p.x, y: p.y, w: p.width, h: p.height, suelo: p.suelo })); ctl.revisarMonitores(); atrapado = 0; repinta = true; despierta(); }); // al ceder el mando se borra lo que había dibujado
jable.oir('raton', (x, y) => {
  if (!capa) return;
  tMov = performance.now(); if (ctl.tranquilo || ctl.parada) despierta();
  if (capa.lider) { const p = capa.pantallas.find((d) => x >= d.x && x < d.x + d.width && y >= d.y - 80 && y < d.y + d.height + 80); if (p) ctl.limites = { x: p.x, y: p.y, w: p.width, h: p.height }; ctl.mover(x, y); atrapa(); }
  const mx = x - capa.limites.x, my = y - capa.limites.y;
  lMarca.style.visibility = A?.marca !== 'ninguna' ? 'visible' : 'hidden';
  lMarca.style.transform = `translate(${mx}px,${my}px)`;
});
jable.oir('entrada', (tipo, dato) => {
  tMov = performance.now(); despierta();
  if (tipo === 'probar') { if (dato === 'propio') ctl.gestoPropio(); else if (dato === 'rodar') { ctl.rueda(1); ctl.rueda(1); ctl.rueda(1); } else ctl.lanzar(dato); }
  else if (tipo === 'ocupado') ctl.ocupado = dato;
  else if (tipo === 'cursor') document.documentElement.className = ['', 'encima', 'cogida'][dato];
  else if (tipo === 'menu') ctl.elegir(dato);
  else if (tipo === 'vaciar') iconosListos.then(() => { ctl.vaciar(dato.x, dato.y, iconos ? dato.casa : null); despierta(); });
  else if (tipo === 'queda') { const c = ctl.cosas.cubo?.casa; if (c) c.lleno = dato; }
  else if (['pulsar', 'soltar', 'rueda', 'volumen'].includes(tipo)) { ctl[tipo](dato); atrapa(); }
});
addEventListener('contextmenu', (e) => e.preventDefault());
// Los dibujos del icono real de la papelera llegan a todas las ventanas: la mascota puede ir de un monitor a otro
let iconos = null, iconosListos = Promise.resolve();
jable.oir('icono', (d) => {
  const im = (b, w, h) => (b ? createImageBitmap(new ImageData(new Uint8ClampedArray(b), w, h), { premultiplyAlpha: 'premultiply' }) : null);
  iconosListos = d ? Promise.all([im(d.lleno, d.lado, d.lado), im(d.vacio, d.lado, d.lado), im(d.parche, d.ancho, d.alto)]).then(([lleno, vacio, parche]) => { iconos = { lleno, vacio, parche }; }, (e) => { iconos = null; console.error('Icono de la papelera:', e.message); }) : Promise.resolve(void (iconos = null));
});
jable.oir('dibujo', (d) => { pintar(d); pintarPolvo(d.polvo); pintarCosas(d.cosas); });
/** Avisa de si hay que quedarse con los clics: 0 no, 1 ratón encima, 2 en la mano. */
let atrapado = 0, repinta = false;
function atrapa() { if (!capa?.lider) return; const n = !A?.activa ? 0 : ctl.enMano ? 2 : ctl.atrapa ? 1 : 0; if (n !== atrapado) { atrapado = n; jable.atrapar(n); } }

function pintar(d) {
  if (!A || !capa) return; visto = d;
  const e = A.tamano, x = d.x - capa.limites.x, y = d.y - capa.limites.y, L = capa.limites;
  if (x < -MEDIO * e || y < -ABAJO * e || x > L.width + MEDIO * e || y > L.height + ARRIBA * e) { lienzo.style.visibility = 'hidden'; return; }
  const k = devicePixelRatio * e;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, lienzo.width, lienzo.height);
  ctx.setTransform(k, 0, 0, k, MEDIO * k, ARRIBA * k);
  dibujar(ctx, d.pose, { especie: A.pintada, contorno: A.contorno, grosor: A.grosor, sombreado: A.sombreado });
  lienzo.style.transform = `translate(${x - MEDIO * e}px,${y - ARRIBA * e}px)`; lienzo.style.visibility = 'visible';
}
/** El polvo se queda en el suelo mientras la mascota se va: tiene su propio lienzo, que solo existe cuando hace falta. */
const pintarPolvo = (lista) => suelto(lPolvo, cPolvo, lista, (l) => Polvo.prototype.caja.call({ lista: l }), (c, l) => dibujarPolvo(c, l, A.tamano));
/** La pelota, la papelera y sus papeles. */
const pintarCosas = (lista) => suelto(lCosas, cCosas, lista, cajaCosas, (c, l) => dibujarCosas(c, l, iconos));
function suelto(l, c, lista, caja, dibuja) {
  if (!A || !capa) return;
  if (!lista?.length) { l.style.visibility = 'hidden'; return; }
  const r = devicePixelRatio, L = capa.limites, b = caja(lista);
  const x0 = Math.max(0, Math.floor(b.x - L.x)), y0 = Math.max(0, Math.floor(b.y - L.y)), w = Math.min(L.width, Math.ceil(b.x + b.w - L.x)) - x0, h = Math.min(L.height, Math.ceil(b.y + b.h - L.y)) - y0;
  if (w <= 0 || h <= 0) { l.style.visibility = 'hidden'; return; }
  // Crece a saltos para no pedir memoria en cada dibujo, y vuelve a encoger si sobra mucho
  const W = Math.ceil(w * r / 128) * 128, H = Math.ceil(h * r / 64) * 64;
  if (l.width < W || l.height < H || l.width > W * 3 || l.height > H * 6) { l.width = W; l.height = H; l.style.width = W / r + 'px'; l.style.height = H / r + 'px'; }
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, l.width, l.height);
  c.setTransform(r, 0, 0, r, -(x0 + L.x) * r, -(y0 + L.y) * r); dibuja(c, lista);
  l.style.transform = `translate(${x0}px,${y0}px)`; l.style.visibility = 'visible';
}
const ritmo = new Ritmo();
let nCosas = 0, siesta = 0, cuadro = 0, tMov = 0, fuera = false;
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
  const R = ritmoDe(hz ?? capa.hz, A.ahorro), calma = polvo.vivo || ctl.ajetreo ? R.activa : ctl.tranquilo ? R.tranquila : ctl.parada && t - tMov > 1000 ? R.quieta : R.activa;
  if (ritmo.paso(t, calma, hz ?? capa.hz)) {
    const dt = Math.min(0.1, ultimo === null ? 0.016 : (t - ultimo) / 1000), habiaCosas = ctl.cosas.vivo, d = ctl.paso(dt); ultimo = t; atrapa();
    if (d) {
      ctl.tranquilo = d.tranquilo; ctl.parada = d.estado === 'quieta' && !ctl.mimo; pintar(d);
      const habia = polvo.vivo; polvo.paso(dt, d, ctl.especie, ctl.escala);
      if (habia || polvo.vivo) pintarPolvo(polvo.lista);
      const cosas = d.cosas, seMueven = habiaCosas || ctl.cosas.vivo; if (seMueven || repinta || cosas.length !== nCosas) { pintarCosas(cosas); repinta = false; nCosas = cosas.length; }
      // A las demás ventanas solo se les manda mientras se vea allí, y una vez más para que la borren
      if (capa.pantallas.length > 1) { const o = enOtro(d) || polvo.lista.some((p) => enOtro(p)) || (seMueven && cosas.some((p) => enOtro(p))); if (o || fuera) jable.dibujo({ x: d.x, y: d.y, pose: d.pose, polvo: polvo.lista, cosas }); fuera = o; }
      globalThis.__estado = d.estado; globalThis.__mimo = ctl.mimo; globalThis.__cuadros = (globalThis.__cuadros ?? 0) + 1;
    }
  }
  const midiendo = medir(t), s = ritmo.espera(t);
  if (s > 4 && !midiendo) siesta = setTimeout(() => { siesta = 0; cuadro = requestAnimationFrame(bucle); }, s); else cuadro = requestAnimationFrame(bucle);
}
