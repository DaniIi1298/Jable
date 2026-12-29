const { app, session, BrowserWindow, screen, ipcMain, Tray, Menu, nativeImage, globalShortcut, powerMonitor } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { Ajustes } = require('./ajustes.js');
const { Mascotas } = require('./mascotas.js');
const { Puntero } = require('./puntero.js');
const { Delante } = require('./delante.js');
const { escuchar } = require('./raton.js');
const { Vigia } = require('./vigia.js');
const { Completa } = require('./completa.js');
const { Papelera, buscarIcono } = require('./papelera.js');
const { preparar } = require('./fondo.js');

if (!app.requestSingleInstanceLock()) { console.log('Jable ya está abierta. Ciérrala antes de volver a arrancarla.'); app.quit(); }
app.setAppUserModelId('com.jable.app');
// Nada de descargas de fondo de Chromium: la app no se conecta a internet
for (const x of ['disable-component-update', 'disable-background-networking', 'disable-domain-reliability']) app.commandLine.appendSwitch(x);
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

const ICONO = path.join(__dirname, '../../build/icon.png');
let ajustes, mascotas, puntero, bandeja, ventanaAjustes, raton, win = null, atajoOk = true;
const MIDE = !app.isPackaged && process.argv.includes('--medir'); // npm run medir
let capas = []; // una ventana transparente por monitor; la que manda calcula, las demás solo dibujan
const completa = new Completa(); // monitores con un juego o un vídeo a pantalla completa
let bateria = false, ocupado = false;
let I; // src/idiomas.mjs
const idioma = () => I.resolver(ajustes.datos.idioma, app.getPreferredSystemLanguages());

const estado = () => ({ ...ajustes.datos, ahorro: bateria && ajustes.datos.ahorroBateria, especie: mascotas.buscar(ajustes.datos.mascota) });
const paraCapas = (canal, ...a) => { for (const c of capas) if (!c.v.isDestroyed()) c.v.webContents.send(canal, ...a); };
// Manda el monitor principal, salvo que esté ocupado por algo a pantalla completa
const mando = () => capas.findIndex((_c, i) => !completa.si.has(i));
const lider = () => capas[mando()]?.v;
/** Reparte los papeles entre los monitores libres. Los ocupados se quedan fuera. */
function repartir() {
  setImmediate(() => paraCapas('entrada', 'ocupado', ocupado));
  const m = mando(), libres = capas.filter((_c, i) => !completa.si.has(i)).map((c) => c.pantalla);
  atrapar(0);
  capas.forEach((c, i) => { if (!c.v.isDestroyed()) c.v.webContents.send('capa', { lider: i === m, limites: c.b, hz: c.hz, pantallas: [c.pantalla, ...libres.filter((p) => p !== c.pantalla)] }); });
}
/** ¿Está el ratón en un monitor ocupado? Ahí la mascota ni sale ni estorba. */
const enOcupado = (p) => capas.some((c, i) => completa.si.has(i) && p.x >= c.b.x && p.x < c.b.x + c.b.width && p.y >= c.b.y && p.y <= c.b.y + c.b.height);
const alLider = (...a) => {
  // Soltar un botón se avisa siempre y a todas: si se perdiera, creerían que sigue pulsado
  if (a[0] === 'soltar') return paraCapas('entrada', ...a);
  if (enOcupado(ult)) return; const l = lider(); if (l && !l.isDestroyed() && ajustes.datos.activa) l.webContents.send('entrada', ...a); };

// ---- tocar la mascota ----
// Las ventanas dejan pasar los clics. Solo se los quedan con el ratón encima de la mascota (1) o mientras la tienes cogida (2)
let atrapado = 0, pedido = 0, sueltos = 0;
function atrapar(n) {
  pedido = n; if (!raton?.ok || !ajustes.datos.activa || enMenu()) n = 0; // dentro del menú los clics son del menú, aunque la mascota esté debajo
  if (n === atrapado) return; const cambia = !n !== !atrapado; atrapado = n; sueltos = 0;
  if (cambia) capas.forEach((c, i) => { if (!c.v.isDestroyed()) c.v.setIgnoreMouseEvents(!n || completa.si.has(i)); });
  paraCapas('entrada', 'cursor', n);
}
/** Si Windows no avisó de que soltaste el botón (pasa con programas de administrador), se suelta igual. */
function vigilarBoton() { if (atrapado !== 2 || !win) return; sueltos = win.boton() ? 0 : sueltos + 1; if (sueltos >= 3) { sueltos = 0; for (const b of [1, 2]) paraCapas('entrada', 'soltar', b); } }

// ---- menú de la mascota ----
let menuV = null, menuEn = null;
const menuAbierto = () => !!menuV && !menuV.isDestroyed() && menuV.isVisible();
/** ¿Está el ratón dentro del menú? */
const enMenu = () => { if (!menuAbierto()) return false; const p = screen.getCursorScreenPoint(), b = menuV.getBounds(); return p.x >= b.x && p.x < b.x + b.width && p.y >= b.y && p.y < b.y + b.height; };
const asa = (v) => Number(v.getNativeWindowHandle().readBigUInt64LE());
function abrirMenu(datos) {
  const d = ajustes.datos; menuEn = screen.getCursorScreenPoint();
  const manda = () => { if (!menuV.isDestroyed()) menuV.webContents.send('menu', { idioma: idioma(), especie: mascotas.buscar(d.mascota), sonido: d.sonido, pelota: !!datos?.pelota, siesta: !!datos?.siesta }); };
  if (menuV && !menuV.isDestroyed()) return manda();
  menuV = new BrowserWindow({ width: 320, height: 420, show: false, frame: false, transparent: true, hasShadow: false, resizable: false, movable: false, minimizable: false, maximizable: false, fullscreenable: false, skipTaskbar: true, title: 'Jable', backgroundColor: '#00000000', webPreferences: { preload: path.join(__dirname, 'preload.js'), spellcheck: false } });
  menuV.setAlwaysOnTop(true, 'screen-saver'); menuV.on('blur', () => cerrarMenu()); menuV.webContents.on('did-finish-load', manda); menuV.loadFile(path.join(__dirname, '../menu/menu.html'));
}
function colocarMenu({ w, h }) {
  if (!menuEn || !menuV || !(w > 0 && w < 800 && h > 0 && h < 1200)) return;
  const a = screen.getDisplayNearestPoint(menuEn).workArea, sitio = (p, t, ini, fin) => Math.round(p + t <= fin ? p : p - t >= ini ? p - t : Math.max(ini, fin - t)); // si no cabe hacia un lado, hacia el otro
  menuV.setContentProtection(ajustes.datos.ocultarEnCapturas); menuV.setBounds({ x: sitio(menuEn.x, w, a.x, a.x + a.width), y: sitio(menuEn.y, h, a.y, a.y + a.height), width: Math.round(w), height: Math.round(h) }); menuV.show(); menuV.moveTop(); atrapar(pedido);
}
function cerrarMenu(id = null) { menuEn = null; if (menuAbierto()) { menuV.hide(); atrapar(pedido); } const l = lider(); if (l && !l.isDestroyed()) l.webContents.send('entrada', 'menu', id); }
function elegir(id) {
  const deLaApp = { sonido: () => cambiar({ sonido: !ajustes.datos.sonido }), pausar: () => cambiar({ activa: false }), ajustes: abrirAjustes, ensayar: () => irAPapelera(buscarIcono(), true) }[id];
  cerrarMenu(deLaApp ? null : id); deLaApp?.();
}

// ---- la papelera ----
let icono = null, vecesPapelera = 0;
const abrirImagen = (ruta) => { try { const i = nativeImage.createFromBuffer(fs.readFileSync(ruta)); if (i.isEmpty()) return null; const { width: w, height: h } = i.getSize(); return { w, h, p: i.toBitmap() }; } catch { return null; } };
/** Manda a la mascota a jugar con el icono real de la papelera. Si no se ve en el escritorio, saca una dibujada cerca del ratón. */
async function irAPapelera(donde, ensayo = false) {
  const vez = ++vecesPapelera, d = await Promise.race([donde, new Promise((f) => setTimeout(f, 2500, null))]), l = lider(); if (!l || l.isDestroyed() || !ajustes.datos.activa) return;
  let P = null; try { P = preparar(d, abrirImagen); } catch (e) { console.error('Icono de la papelera:', e.message); }
  let sitio = null;
  if (P) {
    const I = P.icono, C = P.celda, a = screen.screenToDipPoint({ x: I.x, y: I.y }), k = screen.getDisplayNearestPoint(a).scaleFactor || 1, c = screen.screenToDipPoint({ x: C.x, y: C.y });
    const base = { x: a.x + I.cx / k, y: a.y + I.base / k };
    // Con una ventana delante no se ve el icono de verdad, así que no hay nada que tapar
    const visible = !win?.escritorio || win.escritorio([[I.x + I.cx, I.y + I.base - I.alto / 2], [C.x + 3, C.y + 3], [C.x + C.ancho - 3, C.y + C.alto - 3]]);
    sitio = { ...base, casa: { ...base, e: I.alto / k / 24.5, img: { cx: I.cx / k, base: I.base / k, lado: P.lado / k }, parche: visible && P.parche ? { x: c.x, y: c.y, w: C.ancho / k, h: C.alto / k } : null, lleno: ensayo && P.estado === 'lleno' } };
  }
  const r = screen.getCursorScreenPoint(); if (!sitio || enOcupado(sitio)) sitio = { x: r.x - 150, y: r.y + 60, casa: null }; if (enOcupado(sitio)) return;
  if (sitio.casa) paraCapas('icono', { lleno: P.lleno, vacio: P.vacio, parche: P.parche, lado: P.lado, ancho: P.celda.ancho, alto: P.celda.alto });
  l.webContents.send('entrada', 'vaciar', sitio);
  // Si solo borraste una parte, el icono vuelve lleno
  if (!ensayo && win) setTimeout(async () => { const n = await win.papelera(); if (vez === vecesPapelera && n !== null) paraCapas('entrada', 'queda', n > 0); }, 2600);
}

function crearCapas() {
  cerrarMenu();
  for (const c of capas) c.v.destroy();
  completa.olvidar();
  const pral = screen.getPrimaryDisplay().id;
  const pantallas = screen.getAllDisplays().sort((a, b) => (b.id === pral) - (a.id === pral));
  capas = pantallas.map((d) => {
    // Un píxel menos de alto: así Windows no la toma por una app a pantalla completa
    const b = { ...d.bounds, height: d.bounds.height - 1 };
    const v = new BrowserWindow({
      ...b, transparent: true, frame: false, hasShadow: false, resizable: false, movable: false, focusable: false,
      skipTaskbar: true, show: false, fullscreenable: false, backgroundColor: '#00000000',
      webPreferences: { preload: path.join(__dirname, 'preload.js'), spellcheck: false, backgroundThrottling: false },
    });
    v.setAlwaysOnTop(true, 'screen-saver'); v.setIgnoreMouseEvents(true);
    if (process.platform !== 'win32') v.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    v.loadFile(path.join(__dirname, '../overlay/overlay.html'));
    v.webContents.on('did-finish-load', () => {
      if (v.isDestroyed()) return; v.setBounds(b);
      repartir();
      v.webContents.send('ajustes', estado());
      if (ajustes.datos.activa && !completa.si.has(capas.findIndex((c) => c.v === v))) v.showInactive();
      mandarRaton(true);
    });
    v.webContents.on('render-process-gone', () => { puntero.fijar(false); setTimeout(crearCapas, 500); });
    // `suelo`: donde bota lo que se lanza, encima de la barra de tareas
    return { v, b, pantalla: { ...d.bounds, suelo: d.workArea.y + d.workArea.height - 2 }, hz: d.displayFrequency };
  });
  aplicarCaptura();
}

let ult = { x: NaN, y: NaN };
const vigia = new Vigia();
function mandarRaton(forzar) {
  if (!ajustes.datos.activa) return false;
  const p = screen.getCursorScreenPoint(); if (MIDE) return false;
  if (!forzar && p.x === ult.x && p.y === ult.y) return false;
  if (menuAbierto()) atrapar(pedido);
  // La primera capa siempre necesita la posición; las demás, solo mientras el ratón está o acaba de estar en su monitor
  const en = (b, q) => q.x >= b.x - 40 && q.x < b.x + b.width + 40 && q.y >= b.y - 40 && q.y < b.y + b.height + 40;
  if (enOcupado(p)) { ult = p; return true; } // en un juego no se la persigue: espera donde estaba
  const m = mando(); capas.forEach((c, i) => { if (!c.v.isDestroyed() && !completa.si.has(i) && (forzar || i === m || en(c.b, p) || en(c.b, ult))) c.v.webContents.send('raton', p.x, p.y); });
  ult = p; vigia.enviado(); vigia.actividad(); return true;
}
let envio = null;
/** Aviso de Windows de que el ratón se ha movido. */
function ratonMovido() {
  if (envio) return; const falta = vigia.faltaEnvio();
  if (!falta) return void mandarRaton();
  envio = setTimeout(() => { envio = null; mandarRaton(); }, falta);
}
function consultarRaton() { if (!envio && mandarRaton() && raton?.ok) vigia.perdido(); setTimeout(consultarRaton, vigia.esperaRaton(raton?.ok)); }
// Mantiene la mascota por delante de barra, menús y desplegables. Sobre la barra y los suyos, el
// puntero solo se oculta si nuestra ventana ha quedado encima y se ve la marca.
let delante;
function vigilarCapas() {
  let ok = false;
  if (ajustes.datos.activa) {
    const propias = capas.filter(({ v }) => !v.isDestroyed() && v.isVisible()).map(({ v, b }) => ({ b, h: Number(v.getNativeWindowHandle().readBigUInt64LE()), subir: () => v.moveTop() }));
    delante.revisar(propias, menuAbierto() ? [asa(menuV)] : []);
    if (menuAbierto() && propias.some((p) => !win.encima(asa(menuV), p.h))) menuV.moveTop(); // el menú, siempre por delante de la mascota
    if (puntero.oculto) puntero.tapar(enOcupado(screen.getCursorScreenPoint()) || win.tapado(propias.map((p) => p.h)));
    const barra = win.barra();
    if (barra) {
      const p = screen.getCursorScreenPoint();
      const c = propias.find(({ b }) => p.x >= b.x && p.x < b.x + b.width && p.y >= b.y && p.y <= b.y + b.height);
      ok = !!c && win.encima(c.h, barra);
    }
  }
  puntero.enBarra(ok);
}
/** Quita la mascota de los monitores con algo a pantalla completa y la devuelve cuando termina. */
function mirarCompleta() {
  const d = ajustes.datos; if (!d.activa) return;
  let cambia = false;
  if (!d.ocultarEnCompleta) cambia = completa.olvidar();
  else try { cambia = completa.revisar(capas.map(({ v }) => !v.isDestroyed() && win.completa(Number(v.getNativeWindowHandle().readBigUInt64LE())))); } catch (e) { console.error('Pantalla completa:', e.message); }
  if (!cambia) return;
  capas.forEach((c, i) => { if (!c.v.isDestroyed()) completa.si.has(i) ? c.v.hide() : c.v.isVisible() || c.v.showInactive(); });
  repartir(); mandarRaton(true);
}
const aplicarCaptura = () => { for (const c of capas) c.v.setContentProtection(ajustes.datos.ocultarEnCapturas); };

function aplicar(antes = {}) {
  const d = ajustes.datos;
  if (!d.activa) { atrapar(0); cerrarMenu(); }
  if (d.activa !== antes.activa) capas.forEach((c, i) => (d.activa && !completa.si.has(i) ? c.v.showInactive() : c.v.hide()));
  puntero.fijar(!MIDE && d.activa && d.puntero === 'sustituir');
  if (d.ocultarEnCapturas !== antes.ocultarEnCapturas) aplicarCaptura();
  if (d.atajo !== antes.atajo) {
    globalShortcut.unregisterAll();
    try { atajoOk = !d.atajo || globalShortcut.register(d.atajo, () => cambiar({ activa: !ajustes.datos.activa })); } catch { atajoOk = false; }
  }
  if (d.arrancarConSistema !== antes.arrancarConSistema && app.isPackaged) app.setLoginItemSettings({ openAtLogin: d.arrancarConSistema, args: ['--oculta'], path: process.env.PORTABLE_EXECUTABLE_FILE ?? process.execPath });
  paraCapas('ajustes', estado()); menuBandeja(); mandarRaton(true);
}
function cambiar(c) { const antes = ajustes.datos; ajustes.cambiar(c); aplicar(antes); avisarAjustes(); }
const paquete = () => ({ idioma: idioma(), ahorro: bateria && ajustes.datos.ahorroBateria, ajustes: ajustes.datos, mascotas: mascotas.lista, version: app.getVersion(), monitores: capas.map((c) => ({ hz: c.hz, principal: c === capas[0] })), puedeOcultar: puntero.disponible, gestosGlobales: raton?.ok ?? false, atajoOk });
const avisarAjustes = () => { if (ventanaAjustes && !ventanaAjustes.isDestroyed()) ventanaAjustes.webContents.send('paquete', paquete()); };

function abrirAjustes() {
  if (ventanaAjustes && !ventanaAjustes.isDestroyed()) { ventanaAjustes.show(); return ventanaAjustes.focus(); }
  ventanaAjustes = new BrowserWindow({ width: 980, height: 700, minWidth: 760, minHeight: 540, title: 'Jable', icon: ICONO, autoHideMenuBar: true, backgroundColor: '#efe3cb', webPreferences: { preload: path.join(__dirname, 'preload.js'), spellcheck: false } });
  ventanaAjustes.removeMenu();
  ventanaAjustes.loadFile(path.join(__dirname, '../ajustes/ajustes.html'));
}
function menuBandeja() {
  if (!bandeja) return;
  const d = ajustes.datos, l = idioma(), t = (clave) => I.texto(l, clave);
  bandeja.setToolTip(d.activa ? 'Jable' : t('enPausa'));
  bandeja.setContextMenu(Menu.buildFromTemplate([
    { label: t(d.activa ? 'pausar' : 'reanudar'), click: () => cambiar({ activa: !d.activa }) },
    { label: t('sonido'), type: 'checkbox', checked: d.sonido, click: () => cambiar({ sonido: !d.sonido }) },
    { label: t('abrirAjustes'), click: abrirAjustes }, { type: 'separator' }, { label: t('salir'), click: () => app.quit() },
  ]));
}

for (const s of ['uncaughtException', 'unhandledRejection']) process.on(s, (e) => { console.error(e); puntero?.cerrar(); app.exit(1); });

app.on('second-instance', abrirAjustes);
app.on('window-all-closed', () => {}); // vive en la bandeja
app.on('web-contents-created', (_e, c) => { c.setWindowOpenHandler(() => ({ action: 'deny' })); c.on('will-navigate', (e) => e.preventDefault()); });
app.on('will-quit', () => { globalShortcut.unregisterAll(); raton?.parar(); puntero?.cerrar(); });

app.whenReady().then(async () => {
  session.defaultSession.setSpellCheckerLanguages?.([]); session.defaultSession.setSpellCheckerEnabled(false);
  I = await import(pathToFileURL(path.join(__dirname, '../idiomas.mjs')).href);
  const dir = app.getPath('userData');
  ajustes = new Ajustes(dir); mascotas = new Mascotas(dir); await mascotas.cargar();
  try { win = require('./windows.js').cargar(); } catch (e) { console.error('Sin funciones de Windows:', e.message); }
  puntero = new Puntero(win); puntero.devolver(); // por si la última vez acabó mal

  bandeja = new Tray(nativeImage.createFromPath(ICONO).resize({ width: 32, height: 32 }));
  bandeja.on('click', abrirAjustes);

  ipcMain.handle('paquete', () => paquete());
  ipcMain.on('cambiar', (_e, c) => cambiar(c));
  ipcMain.handle('anadir', async (_e, texto) => { try { const m = await mascotas.anadir(texto); cambiar({ mascota: m.id, colores: {} }); return { ok: true, nombre: m.nombre }; } catch (e) { return { ok: false, error: I.textoFallo(idioma(), e) }; } });
  ipcMain.on('dibujo', (e, d) => { capas.forEach((c, i) => { if (!c.v.isDestroyed() && !completa.si.has(i) && c.v.webContents !== e.sender) c.v.webContents.send('dibujo', d); }); });
  // La ventana mide los hercios reales; lo que dice Windows sirve mientras tanto
  ipcMain.on('hz', (e, n) => { const c = capas.find((x) => !x.v.isDestroyed() && x.v.webContents === e.sender); if (c && n > 20 && n < 1000 && Math.round(n) !== Math.round(c.hz)) { c.hz = n; avisarAjustes(); } });
  ipcMain.on('atrapar', (e, n) => { if (e.sender === lider()?.webContents) atrapar(n === 2 ? 2 : n ? 1 : 0); });
  ipcMain.on('menu', (e, d) => { if (e.sender === lider()?.webContents) abrirMenu(d); });
  ipcMain.on('menu-listo', (_e, t) => colocarMenu(t));
  ipcMain.on('elegir', (_e, id) => elegir(id === null ? null : String(id)));
  ipcMain.on('probar', (_e, id) => alLider('probar', String(id)));

  bateria = powerMonitor.isOnBatteryPower();
  crearCapas(); aplicar();
  const vigilar = () => {
    consultarRaton();
    if (win) { delante = new Delante(win); const mirar = () => { vigilarCapas(); setTimeout(mirar, vigia.esperaVentanas()); }; mirar(); }
    if (win && !MIDE) setInterval(mirarCompleta, 400);
    if (win) setInterval(() => { const n = !!ajustes.datos.activa && win.ocupado(); if (n !== ocupado) { ocupado = n; if (!MIDE) paraCapas('entrada', 'ocupado', n); } }, 200);
    if (win && !MIDE) {
      setInterval(vigilarBoton, 60);
      const papelera = new Papelera({ dialogo: () => win.dialogo(), contar: () => win.papelera(), alAbrir: () => { icono = buscarIcono(); }, alBorrar: () => irAPapelera(icono) });
      setInterval(() => { if (ajustes.datos.activa && ajustes.datos.gestos.papelera !== false) papelera.mirar().catch((e) => console.error('Papelera:', e.message)); }, 200);
    }
  };
  if (MIDE) return require('../../herramientas/medir.js')({ lider, enviar: (...a) => { if (a[0] === 'raton') vigia.actividad(); paraCapas(...a); }, estado: () => ({ ...estado(), especie: mascotas.buscar('cabrito'), colores: {} }), pantallas: capas.map((c) => ({ bounds: c.b })), vigilar: () => { raton = { ok: true, parar() {} }; vigilar(); } });
  raton = escuchar((tipo, dato) => { if (tipo === 'mover') return ratonMovido(); vigia.actividad(); mandarRaton();
    if (menuAbierto() && tipo !== 'soltar') { if (enMenu()) return; if (tipo === 'pulsar') cerrarMenu(); }
    alLider(tipo, dato); });
  if (!raton.ok) console.error('Sin gestos globales:', raton.error?.message);
  vigilar();

  let re; const rehacer = () => { clearTimeout(re); re = setTimeout(crearCapas, 400); };
  for (const e of ['display-added', 'display-removed', 'display-metrics-changed']) screen.on(e, rehacer);
  for (const [e, si] of [['on-battery', true], ['on-ac', false]]) powerMonitor.on(e, () => { bateria = si; paraCapas('ajustes', estado()); avisarAjustes(); });
  for (const e of ['resume', 'unlock-screen']) powerMonitor.on(e, () => puntero.reaplicar());
  if (!process.argv.includes('--oculta')) abrirAjustes();
});
