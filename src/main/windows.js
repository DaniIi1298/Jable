// Llamadas directas a user32.dll. En otros sistemas `cargar()` devuelve null.
function cargar() {
  if (process.platform !== 'win32') return null;
  const koffi = require('koffi');
  const u = koffi.load('user32.dll');
  koffi.struct('PUNTO', { x: 'int32', y: 'int32' });
  const INFO = koffi.struct('INFOCURSOR', { cbSize: 'uint32', flags: 'uint32', hCursor: 'intptr', pt: 'PUNTO' });
  const CreateCursor = u.func('intptr __stdcall CreateCursor(intptr, int, int, int, int, void *, void *)');
  const SetSystemCursor = u.func('int __stdcall SetSystemCursor(intptr, uint32)');
  const SystemParametersInfoW = u.func('int __stdcall SystemParametersInfoW(uint32, uint32, void *, uint32)');
  const LoadCursorW = u.func('intptr __stdcall LoadCursorW(intptr, intptr)');
  const GetCursorInfo = u.func('int __stdcall GetCursorInfo(_Inout_ INFOCURSOR *)');
  const WindowFromPoint = u.func('intptr __stdcall WindowFromPoint(PUNTO)');
  const GetAncestor = u.func('intptr __stdcall GetAncestor(intptr, uint32)');
  const GetForegroundWindow = u.func('intptr __stdcall GetForegroundWindow()');
  const GetWindow = u.func('intptr __stdcall GetWindow(intptr, uint32)');
  const IsWindowVisible = u.func('int __stdcall IsWindowVisible(intptr)');
  koffi.struct('RECTANGULO', { l: 'int32', t: 'int32', r: 'int32', b: 'int32' });
  const GetWindowRect = u.func('int __stdcall GetWindowRect(intptr, _Out_ RECTANGULO *)');
  koffi.struct('INFOMONITOR', { cbSize: 'uint32', monitor: 'RECTANGULO', trabajo: 'RECTANGULO', flags: 'uint32' });
  const MonitorFromWindow = u.func('intptr __stdcall MonitorFromWindow(intptr, uint32)');
  const GetMonitorInfoW = u.func('int __stdcall GetMonitorInfoW(intptr, _Inout_ INFOMONITOR *)');
  const GetWindowLongW = u.func('int32 __stdcall GetWindowLongW(intptr, int)');
  const GetClassNameW = u.func('int __stdcall GetClassNameW(intptr, void *, int)');
  const GetWindowThreadProcessId = u.func('uint32 __stdcall GetWindowThreadProcessId(intptr, _Out_ uint32 *)');
  const IsWindowEnabled = u.func('int __stdcall IsWindowEnabled(intptr)'), GetAsyncKeyState = u.func('int16 __stdcall GetAsyncKeyState(int)');
  const k = koffi.load('kernel32.dll'), OpenProcess = k.func('intptr __stdcall OpenProcess(uint32, int, uint32)'), CloseHandle = k.func('int __stdcall CloseHandle(intptr)');
  const QueryFullProcessImageNameW = k.func('int __stdcall QueryFullProcessImageNameW(intptr, uint32, void *, _Inout_ uint32 *)');
  const PAPELERA = koffi.struct('INFOPAPELERA', { cbSize: 'uint32', tamano: 'int64', elementos: 'int64' });
  const SHQueryRecycleBinW = koffi.load('shell32.dll').func('int __stdcall SHQueryRecycleBinW(void *, _Inout_ INFOPAPELERA *)');
  /** ¿Es una ventana del Explorador de archivos (y del escritorio)? */
  const delExplorador = (h) => { const p = [0]; GetWindowThreadProcessId(h, p); const a = p[0] && OpenProcess(0x1000 /* solo consultar */, 0, p[0]); if (!a) return false; try { const b = Buffer.alloc(1024), n = [512]; return !!QueryFullProcessImageNameW(a, 0, b, n) && /\\explorer\.exe$/i.test(b.toString('utf16le', 0, n[0] * 2)); } finally { CloseHandle(a); } };
  let vista = { h: 0, si: false };
  const clase = (h) => { const b = Buffer.alloc(256), n = GetClassNameW(h, b, 128); return b.toString('utf16le', 0, n * 2); };
  const info = () => { const i = { cbSize: tam, flags: 0, hCursor: 0, pt: { x: 0, y: 0 } }; return GetCursorInfo(i) ? i : null; };

  // Barra de tareas, iconos ocultos (Windows 11 y 10) y menús emergentes de la propia barra
  const DE_LA_BARRA = /^(Shell_(Secondary)?TrayWnd|TopLevelWindowForOverflowXamlIsland|NotifyIconOverflowWindow|Xaml_WindowedPopupClass)$/;
  // Alt+Tab, Vista de tareas, Inicio y Buscar: viven en una capa a la que una app normal no llega
  const INALCANZABLE = /CoreWindow|XamlExplorerHost|MultitaskingViewFrame|TaskSwitcher/;
  // El escritorio también ocupa todo el monitor, pero no es un juego
  const ESCRITORIO = /^(Progman|WorkerW|SysListView32|#32769)$/;
  // La barra de tareas no usa los punteros que cambia SetSystemCursor. Ahí se oculta con la API de Lupa.
  let lupa; // undefined: sin cargar; null: no disponible
  const cargarLupa = () => {
    if (lupa !== undefined) return lupa;
    lupa = null;
    try {
      const m = koffi.load('Magnification.dll');
      const iniciar = m.func('int __stdcall MagInitialize()'), mostrar = m.func('int __stdcall MagShowSystemCursor(int)');
      if (iniciar()) lupa = mostrar;
    } catch {}
    return lupa;
  };
  // Solo flecha, mano y espera. El de texto y los de redimensionar se dejan: sin ellos se trabaja a ciegas.
  const OCULTAR = [32512, 32649, 32514, 32650];
  const espera = [LoadCursorW(0, 32514), LoadCursorW(0, 32650)].map(Number);
  const tam = koffi.sizeof(INFO);
  return {
    ocultar() {
      const and = Buffer.alloc(128, 0xff), xor = Buffer.alloc(128, 0);
      // SetSystemCursor se queda con el cursor que recibe, así que hace falta uno por cada id
      return OCULTAR.every((id) => { const c = CreateCursor(0, 0, 0, 32, 32, and, xor); return c && SetSystemCursor(c, id); });
    },
    restaurar() { return !!SystemParametersInfoW(0x57 /* SPI_SETCURSORS */, 0, null, 0); },
    mostrarTodo(si) { return !!cargarLupa()?.(si ? 1 : 0); },
    /** Barra de tareas, o desplegable suyo, que hay bajo el puntero; si no, null. Con Inicio o Buscar abiertos no cuenta: tapan a la mascota. */
    barra() {
      const i = info(); if (!i) return null;
      const h = GetAncestor(WindowFromPoint(i.pt), 2 /* GA_ROOT */);
      if (!h || !DE_LA_BARRA.test(clase(h))) return null;
      return INALCANZABLE.test(clase(GetForegroundWindow())) ? null : h;
    },
    /** Ventanas visibles y con tamaño que hay por delante de la nuestra. */
    porEncima(nuestra, propias) {
      const r = []; let h = nuestra;
      for (let n = 0; n < 400 && (h = GetWindow(h, 3)); n++) {
        if (propias.includes(Number(h)) || !IsWindowVisible(h)) continue;
        const q = {}; if (GetWindowRect(h, q) && q.r - q.l > 1 && q.b - q.t > 1) r.push(Number(h));
      }
      return r;
    },
    /** ¿Hay algo bajo el puntero que tapa a la mascota sin remedio? Ante la duda, sí: así nunca falta el puntero. */
    tapado(propias) {
      if (INALCANZABLE.test(clase(GetForegroundWindow()))) return true;
      const i = info(); if (!i) return true;
      const h = GetAncestor(WindowFromPoint(i.pt), 2);
      if (!h || propias.includes(Number(h))) return false;
      return INALCANZABLE.test(clase(h)) || !propias.some((p) => this.encima(p, h));
    },
    /** ¿Está nuestra ventana por encima de esa barra? */
    encima(nuestra, barra) {
      let h = barra;
      for (let n = 0; n < 400 && (h = GetWindow(h, 3 /* GW_HWNDPREV */)); n++) if (Number(h) === nuestra) return true;
      return false;
    },
    /** ¿Hay un programa a pantalla completa en el monitor de esa ventana nuestra? */
    completa(nuestra) {
      const m = { cbSize: koffi.sizeof('INFOMONITOR'), monitor: { l: 0, t: 0, r: 0, b: 0 }, trabajo: { l: 0, t: 0, r: 0, b: 0 }, flags: 0 };
      if (!GetMonitorInfoW(MonitorFromWindow(nuestra, 2 /* el más cercano */), m)) return false;
      const M = m.monitor, h = GetAncestor(WindowFromPoint({ x: (M.l + M.r) >> 1, y: (M.t + M.b) >> 1 }), 2), q = {};
      if (!h || Number(h) === nuestra || !IsWindowVisible(h) || !GetWindowRect(h, q)) return false;
      if (q.l > M.l || q.t > M.t || q.r < M.r || q.b < M.b) return false;
      const c = clase(h); if (ESCRITORIO.test(c) || INALCANZABLE.test(c)) return false;
      // Con la barra de tareas oculta, una ventana maximizada también cubre el monitor. Se distingue porque
      // conserva la barra de título y sobresale un poco por los bordes
      const titulo = (GetWindowLongW(h, -16 /* GWL_STYLE */) & 0xc00000) === 0xc00000, justa = q.l === M.l && q.t === M.t && q.r === M.r && q.b === M.b;
      return !titulo || justa;
    },
    /** ¿Tiene delante el Explorador una ventana que pide confirmación? */
    dialogo() {
      const h = Number(GetForegroundWindow()); if (h === vista.h) return vista.si;
      const c = h ? clase(h) : '', d = h ? GetWindow(h, 4 /* GW_OWNER */) : 0;
      vista = { h, si: !!h && c !== 'OperationStatusWindow' && (c === '#32770' || (!!Number(d) && !IsWindowEnabled(d))) && delExplorador(h) }; return vista.si;
    },
    /** ¿Se ve el escritorio en todos esos puntos, sin ventanas delante? */
    escritorio(puntos) { return puntos.every(([x, y]) => { const h = GetAncestor(WindowFromPoint({ x: Math.round(x), y: Math.round(y) }), 2); return !!h && /^(Progman|WorkerW)$/.test(clase(h)); }); },
    /** Promesa con cuántos elementos hay en la papelera, o null si no se sabe. */
    papelera() { return new Promise((f) => { const i = { cbSize: koffi.sizeof(PAPELERA), tamano: 0, elementos: 0 }; try { SHQueryRecycleBinW.async(null, i, (e, r) => f(e || r !== 0 ? null : Number(i.elementos))); } catch { f(null); } }); },
    /** ¿Hay algún botón del ratón pulsado ahora mismo? */
    boton() { return [1, 2].some((n) => GetAsyncKeyState(n) < 0); },
    ocupado() { const i = info(); return !!i && (i.flags & 1 /* visible */) === 1 && !!Number(i.hCursor) && espera.includes(Number(i.hCursor)); },
  };
}
module.exports = { cargar };
