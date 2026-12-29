import { dibujar } from '../motor/rig.mjs';
import { Controlador } from '../motor/controlador.mjs';
import { dibujarMarca } from '../motor/marca.mjs';
import { Polvo, dibujarPolvo } from '../motor/polvo.mjs';
import { Ritmo, ritmoDe } from '../motor/ritmo.mjs';
import { texto, palabra, nombreAnimal, nombreGesto, nombreEntrada } from '../idiomas.mjs';

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const ACCIONES = ['picotazo', 'aletazo', 'salto', 'canto', 'rodar', 'cortejo', 'caida', 'propio'];
// Cada entrada y lo que provoca
const GESTOS = [['clic', 'picotazo'], ['clicDerecho', 'aletazo'], ['clicCentral', 'salto'], ['arrastre', 'arrastre'], ['rueda', 'bola'], ['volumen', 'canto'], ['sacudidaSuave', 'cortejo'], ['sacudidaFuerte', 'cae'], ['carga', 'espera'], ['dormir', 'duerme'], ['iniciativa', 'gestos'], ['caricias', 'acariciar'], ['agarrar', 'coger'], ['menu', 'abrir'], ['papelera', 'vaciar']];

let P = null, A = null, montado = null, idioma = null;
const t = (clave, datos) => texto(idioma, clave, datos), nombre = (id) => nombreGesto(idioma, A.pintada, id);
const cambia = (c) => jable.cambiar(c);

// ---- controles ----
for (const id of ACCIONES) { const b = document.createElement('button'); b.type = 'button'; b.dataset.accion = id; b.onclick = () => { id === 'rodar' ? [1, 1, 1].forEach((d) => ctl.rueda(d)) : id === 'propio' ? ctl.gestoPropio() : ctl.lanzar(id); jable.probar(id); }; $('#acciones').append(b); }
for (const [k] of GESTOS) { const l = document.createElement('label'), s = document.createElement('span'), i = document.createElement('input'); l.className = 'fila'; i.type = 'checkbox'; i.dataset.gesto = k; i.onchange = () => cambia({ gestos: { ...A.gestos, [k]: i.checked } }); l.append(s, i); $('#gestos').append(l); }
/** Pone en su idioma los textos fijos de la ventana. */
function traducir() {
  document.documentElement.lang = idioma;
  for (const e of $$('[data-t]')) e.textContent = t(e.dataset.t);
  for (const e of $$('[data-t-aria]')) e.setAttribute('aria-label', t(e.dataset.tAria));
  $('#aviso').textContent = '';
}
/** Colores y nombres propios del animal elegido; solo se rehace al cambiar de animal o de idioma. */
function montarAnimal(m) {
  $('#plumajes').replaceChildren(...m.variantes.map(([n, c]) => { const b = document.createElement('button'); b.type = 'button'; b.title = palabra(idioma, n); b.setAttribute('aria-label', b.title); b.dataset.c = JSON.stringify(c); b.onclick = () => cambia({ colores: c }); return b; }));
  $('#colores').replaceChildren(...m.editables.map(([k, n]) => { const l = document.createElement('label'), i = document.createElement('input'); i.type = 'color'; i.dataset.color = k; i.oninput = () => cambia({ colores: { ...A.colores, [k]: i.value } }); l.append(i, palabra(idioma, n)); return l; }));
  for (const b of $$('[data-accion]')) b.textContent = nombre(b.dataset.accion);
  $$('#gestos span').forEach((s, i) => { const [k, r] = GESTOS[i]; s.textContent = `${nombreEntrada(idioma, k)}: ${nombre(r).toLowerCase()}`; });
  ctl.poner(m);
}
// La respuesta a cada cambio llega un poco tarde. Si pisara la barra que se está moviendo, daría saltos atrás
let movida = null, tMovida = 0; const enMano = (i) => i === movida && performance.now() - tMovida < 600;
for (const i of $$('input[type=range]')) i.addEventListener('input', () => { movida = i; tMovida = performance.now(); });
for (const i of $$('input[data-k]')) i.addEventListener(i.type === 'checkbox' ? 'change' : 'input', () => cambia({ [i.dataset.k]: i.type === 'checkbox' ? i.checked : i.type === 'range' ? +i.value : i.value }));
for (const g of $$('.opciones')) for (const b of g.children) b.onclick = () => cambia({ [g.dataset.k]: b.dataset.v });
$('#mascota').onchange = (e) => cambia({ mascota: e.target.value, colores: {} });
$('#conContorno').onchange = (e) => cambia({ contorno: e.target.checked ? $('#contorno').value : null });
$('#contorno').oninput = (e) => cambia({ contorno: e.target.value });
$('#idioma').onchange = (e) => cambia({ idioma: e.target.value });
$('#pausa').onclick = () => cambia({ activa: !A.activa });

const nombreAtajo = (a) => a.replace('CommandOrControl', 'Ctrl').replaceAll('+', ' + ') || t('sinAtajo');
const at = $('#atajo'); let oye = false;
at.onclick = () => { oye = !oye; at.classList.toggle('oye', oye); at.textContent = oye ? t('pulsaTeclas') : nombreAtajo(A.atajo); };
addEventListener('keydown', (e) => {
  if (!oye) return; e.preventDefault();
  if (e.key === 'Escape') return at.onclick();
  const k = e.code.match(/^(?:Key([A-Z])|Digit(\d)|(F\d{1,2}))$/); if (!k || !(e.ctrlKey || e.altKey || e.metaKey)) return;
  const v = [e.ctrlKey || e.metaKey ? 'CommandOrControl' : '', e.altKey ? 'Alt' : '', e.shiftKey ? 'Shift' : '', k[1] ?? k[2] ?? k[3]].filter(Boolean).join('+');
  oye = false; at.classList.remove('oye'); cambia({ atajo: v }); if (v === A.atajo) at.textContent = nombreAtajo(v);
});

async function anadir(f) { if (!f) return; const r = await jable.anadir(await f.text()), a = $('#aviso'); a.className = 'aviso' + (r.ok ? '' : ' mal'); a.textContent = r.ok ? t('anadida', { nombre: r.nombre }) : r.error; }
$('#elegir').onclick = () => $('#archivo').click();
$('#archivo').onchange = (e) => { anadir(e.target.files[0]); e.target.value = ''; };
addEventListener('dragover', (e) => { e.preventDefault(); $('#soltar').classList.add('encima'); });
addEventListener('dragleave', (e) => { if (!e.relatedTarget) $('#soltar').classList.remove('encima'); });
addEventListener('drop', (e) => { e.preventDefault(); $('#soltar').classList.remove('encima'); anadir(e.dataTransfer.files[0]); });

function recibir(p) {
  P = p; A = p.ajustes; const m = p.mascotas.find((x) => x.id === A.mascota) ?? p.mascotas[0];
  A.pintada = { ...m, colores: { ...m.colores, ...A.colores } };
  if (idioma !== p.idioma) { idioma = p.idioma; montado = null; traducir(); }
  if (montado !== m.id) { montado = m.id; montarAnimal(m); }
  $('#idioma').value = A.idioma;
  $('#mascota').replaceChildren(...p.mascotas.map((x) => new Option(nombreAnimal(idioma, x), x.id, false, x.id === m.id)));
  for (const b of $$('#plumajes button')) { const c = JSON.parse(b.dataset.c), t = { ...m.colores, ...c }; b.style.background = `linear-gradient(135deg, ${t[m.editables[0][0]]} 50%, ${t.cuello ?? t[m.editables[1][0]]} 50%)`; b.setAttribute('aria-pressed', b.dataset.c === JSON.stringify(A.colores)); }
  for (const i of $$('[data-color]')) i.value = A.pintada.colores[i.dataset.color];
  for (const i of $$('input[data-k]')) { const v = enMano(i) ? +i.value : A[i.dataset.k]; if (i.type === 'checkbox') i.checked = v; else { if (!enMano(i)) i.value = v; const o = i.nextElementSibling; if (o?.tagName === 'OUTPUT') o.textContent = t('porcentaje', { n: Math.round(v * 100) }); } }
  for (const g of $$('.opciones')) for (const b of g.children) b.setAttribute('aria-pressed', A[g.dataset.k] === b.dataset.v);
  for (const i of $$('[data-gesto]')) i.checked = A.gestos[i.dataset.gesto] !== false;
  $('#conContorno').checked = !!A.contorno; if (A.contorno) $('#contorno').value = A.contorno; $('#contorno').disabled = !A.contorno;
  $('[data-v=sustituir]').disabled = !p.puedeOcultar; $('#notaPuntero').textContent = t(p.puedeOcultar ? 'notaPuntero' : 'soloWindows');
  const hz = [...new Set(p.monitores.map((m) => m.hz).filter(Boolean))]; $('#notaHz').textContent = hz.length ? t('monitores', { lista: hz.map((h) => t('monitor', { hz: Math.round(h), n: Math.round(ritmoDe(h, p.ahorro).activa) })).join(t('y')) }) + (p.ahorro ? t('conBateria') : '') : '';
  $('#notaGestos').hidden = p.gestosGlobales; $('#notaAtajo').hidden = p.atajoOk; if (!oye) at.textContent = nombreAtajo(A.atajo);
  $('#pausa').textContent = t(A.activa ? 'pausar' : 'reanudar'); $('#pausa').setAttribute('aria-pressed', !A.activa); $('#version').textContent = p.version;
}
jable.oir('paquete', recibir); jable.paquete().then(recibir);

// ---- vista previa: la mascota mira al ratón dentro de su duna ----
const polvo = new Polvo(), ritmo = new Ritmo();
const c = $('#vista'), x = c.getContext('2d'); let W = 0, H = 0, ant = 0;
const ctl = new Controlador({ escala: 1, permitidos: { sacudidaSuave: false, sacudidaFuerte: false, dormir: false } });
new ResizeObserver(() => { W = c.clientWidth; H = c.clientHeight; c.width = W * devicePixelRatio; c.height = H * devicePixelRatio; }).observe(c);
function duna(y, a, l, f, col) { x.fillStyle = col; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= W + 8; i += 8) x.lineTo(i, y + Math.sin(i / l + f) * a + Math.sin(i / l * 2.3 + f) * a * 0.3); x.lineTo(W, H); x.fill(); }
function cuadro(t) {
  requestAnimationFrame(cuadro); if (!A || !W) return;
  const hz = P.monitores[0]?.hz || 60; if (!ritmo.paso(t, ritmoDe(hz, P.ahorro).activa, hz)) return; // el mismo ritmo que la mascota
  const dt = Math.min(0.05, (t - ant) / 1000); ant = t;
  x.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); x.clearRect(0, 0, W, H);
  duna(H * 0.47, 14, 120, 1, '#dcc698'); duna(H * 0.55, 18, 170, 3.4, '#d3b57e'); duna(H * 0.66, 9, 210, 0.4, '#caa669');
  const k = Math.min(W / 215, H / 330) * (0.8 + A.tamano * 0.2), px = W * 0.47, py = H * 0.71;
  ctl.mover(ctl.guia.x, -ctl.guia.y); const d = ctl.paso(dt); if (!d) return;
  polvo.paso(dt, d, A.pintada, 1); x.save(); x.translate(px, py); x.scale(k, k); x.translate(-d.x, -d.y); dibujarPolvo(x, polvo.lista); x.restore();
  x.save(); x.translate(px, py); x.scale(k, k); dibujar(x, d.pose, { especie: A.pintada, contorno: A.contorno, grosor: A.grosor, sombreado: A.sombreado }); x.restore();
  x.save(); x.translate(px + ctl.guia.x * k * 1.12, py - ctl.guia.y * k * 0.98); x.scale(1.5, 1.5); dibujarMarca(x, A.marca, A.marcaColor, A.marcaTamano, A.pintada); x.restore();
}
requestAnimationFrame(cuadro);
