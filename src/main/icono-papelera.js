// Proceso aparte: dice dónde está el icono de la papelera en el escritorio, en píxeles físicos, o null.
// Se lo pregunta al Explorador con sus interfaces públicas (IFolderView). Va aparte para que un fallo no afecte a la app.
const PAPELERA = '::{645FF040-5081-101B-9F08-00AA002F954E}';
/** Añade los dibujos. La celda del icono incluye su nombre; `lado` es lo que mide el icono en píxeles físicos. */
function completar(koffi, d, fondo) {
  try {
    const dpi = koffi.load('user32.dll').func('uint32 __stdcall GetDpiForSystem()')(), lado = Math.round(d.icono * dpi / 96), x = d.x - Math.round((d.ancho - lado) / 2), y = d.y - 2;
    return { ...d, lado, celda: { x, y, ancho: d.ancho, alto: d.alto }, fondo: fondo(d), ...require('./icono-dibujo.js')(koffi, { x, y, ancho: d.ancho, alto: d.alto, lado }) };
  } catch (e) { process.stderr.write(e.message + '\n'); return d; }
}
function buscar() {
  const koffi = require('koffi'), ole = koffi.load('ole32.dll'), sh = koffi.load('shell32.dll'), u = koffi.load('user32.dll'), lw = koffi.load('shlwapi.dll');
  const P = koffi.struct('PT', { x: 'int32', y: 'int32' }), num = 'int64';
  const guid = (s) => { const h = s.replace(/-/g, ''), b = Buffer.from(h, 'hex'); b.subarray(0, 4).reverse(); b.subarray(4, 6).reverse(); b.subarray(6, 8).reverse(); return b; };
  const CoInitializeEx = ole.func('int __stdcall CoInitializeEx(void *, uint32)'), CoCreateInstance = ole.func('int __stdcall CoCreateInstance(void *, void *, uint32, void *, _Out_ int64 *)');
  const ILFree = sh.func('void __stdcall ILFree(int64)'), ClientToScreen = u.func('int __stdcall ClientToScreen(int64, _Inout_ PT *)'), IsWindowVisible = u.func('int __stdcall IsWindowVisible(int64)'), StrRetToBufW = lw.func('int __stdcall StrRetToBufW(void *, int64, void *, uint32)');
  const protos = new Map(), vivos = [];
  /** Llama al método número `i` de un objeto COM. */
  const llama = (o, i, tipos, ...a) => {
    const k = tipos.join(); if (!protos.has(k)) protos.set(k, koffi.proto(`int __stdcall M${protos.size}(${[num, ...tipos].join(', ')})`));
    const tabla = koffi.decode(koffi.as ? BigInt(o) : o, num); return koffi.call(koffi.decode(BigInt(tabla) + BigInt(i * 8), num), protos.get(k), o, ...a);
  };
  const bien = (hr, que) => { if (hr < 0) throw new Error(`${que}: 0x${(hr >>> 0).toString(16)}`); };
  const pide = (que, f) => { const s = [0]; bien(f(s), que); if (!s[0]) throw new Error(que + ': vacío'); vivos.push(s[0]); return s[0]; };
  const interfaz = (o, id, que) => pide(que, (s) => llama(o, 0, ['void *', '_Out_ int64 *'], guid(id), s));
  CoInitializeEx(null, 2);
  try {
    const W = pide('ShellWindows', (s) => CoCreateInstance(guid('9BA05972-F6A8-11CF-A442-00A0C90A8F39'), null, 5, guid('85CB6900-4D95-11CF-960C-0080C7F4EE85'), s));
    const nada = Buffer.alloc(24), hw = [0]; // VARIANT vacío
    const D = pide('Escritorio', (s) => llama(W, 15, ['void *', 'void *', 'int', '_Out_ int *', 'int', '_Out_ int64 *'], nada, nada, 8 /* SWC_DESKTOP */, hw, 1 /* SWFO_NEEDDISPATCH */, s));
    const SP = interfaz(D, '6D5140C1-7436-11CE-8034-00AA006009FA', 'IServiceProvider');
    const B = pide('IShellBrowser', (s) => llama(SP, 3, ['void *', 'void *', '_Out_ int64 *'], guid('4C96BE40-915C-11CF-99D3-00AA004AE837'), guid('000214E2-0000-0000-C000-000000000046'), s));
    const V = pide('IShellView', (s) => llama(B, 15, ['_Out_ int64 *'], s)), F = interfaz(V, 'CDE725B0-CCC9-4519-917E-325D72FAB4CE', 'IFolderView');
    const C = pide('IShellFolder', (s) => llama(F, 5, ['void *', '_Out_ int64 *'], guid('000214E6-0000-0000-C000-000000000046'), s));
    const v = [0]; bien(llama(V, 3, ['_Out_ int64 *'], v), 'GetWindow'); if (!IsWindowVisible(v[0])) return null; // iconos del escritorio ocultos
    const n = [0]; bien(llama(F, 7, ['uint32', '_Out_ int *'], 2 /* SVGIO_ALLVIEW */, n), 'ItemCount');
    const tamano = () => { try { const F2 = interfaz(V, '1AF3A467-214F-4298-908E-06B03E0B39F9', 'IFolderView2'), m = [0], t = [0]; return llama(F2, 36, ['_Out_ int *', '_Out_ int *'], m, t) >= 0 && t[0] >= 16 && t[0] <= 256 ? t[0] : 48; } catch { return 48; } };
    /** Imagen de fondo del monitor donde está el icono, y cómo la coloca Windows. */
    const fondo = (q) => {
      try {
        koffi.struct('RECTO', { l: 'int32', t: 'int32', r: 'int32', b: 'int32' }); const libre = ole.func('void __stdcall CoTaskMemFree(int64)'), D = pide('IDesktopWallpaper', (s) => CoCreateInstance(guid('C2CF3110-460E-4FC1-B9D0-8A1C0C9CC4BD'), null, 4, guid('B92B56A9-8B55-4E14-9A89-0199BBB6F93B'), s));
        const texto = (i, tipos, ...a) => { const s = [0]; if (llama(D, i, [...tipos, '_Out_ int64 *'], ...a, s) < 0 || !s[0]) return ''; try { return koffi.decode(BigInt(s[0]), 'char16_t', -1); } finally { libre(s[0]); } };
        const n = [0], pos = [4], color = [0]; llama(D, 6, ['_Out_ uint32 *'], n); llama(D, 11, ['_Out_ int *'], pos); llama(D, 9, ['_Out_ uint32 *'], color); const R = [];
        for (let i = 0; i < n[0]; i++) { const id = texto(5, ['uint32'], i), r = {}; if (id && llama(D, 7, ['str16', '_Out_ RECTO *'], id, r) >= 0 && r.r > r.l) R.push({ id, ...r }); }
        const M = R.find((r) => q.x >= r.l && q.x < r.r && q.y >= r.t && q.y < r.b); if (!M) return null;
        const rect = pos[0] === 5 ? { l: Math.min(...R.map((r) => r.l)), t: Math.min(...R.map((r) => r.t)), r: Math.max(...R.map((r) => r.r)), b: Math.max(...R.map((r) => r.b)) } : { l: M.l, t: M.t, r: M.r, b: M.b };
        return { ruta: texto(4, ['str16'], M.id), reserva: require('node:path').join(process.env.APPDATA ?? '', 'Microsoft/Windows/Themes/TranscodedWallpaper'), pos: pos[0], color: color[0], rect };
      } catch (e) { process.stderr.write(e.message + '\n'); return null; }
    };
    for (let i = 0; i < n[0]; i++) {
      const id = [0]; if (llama(F, 6, ['int', '_Out_ int64 *'], i, id) < 0 || !id[0]) continue;
      try {
        const r = Buffer.alloc(272), t = Buffer.alloc(1040); if (llama(C, 11, [num, 'uint32', 'void *'], id[0], 0x8000 /* SHGDN_FORPARSING */, r) < 0 || StrRetToBufW(r, id[0], t, 520) < 0) continue;
        if (!t.toString('utf16le').toUpperCase().startsWith(PAPELERA)) continue;
        const p = { x: 0, y: 0 }, e = { x: 0, y: 0 }; bien(llama(F, 11, [num, '_Out_ PT *'], id[0], p), 'GetItemPosition'); llama(F, 12, ['_Out_ PT *'], e);
        ClientToScreen(v[0], p); return completar(koffi, { x: p.x, y: p.y, ancho: e.x, alto: e.y, icono: tamano() }, fondo);
      } finally { ILFree(id[0]); }
    }
    return null;
  } finally { for (const o of vivos.reverse()) try { llama(o, 2, []); } catch {} }
}
let r = null; try { if (process.platform === 'win32') r = buscar(); } catch (e) { process.stderr.write(e.message + '\n'); }
process.stdout.write(JSON.stringify(r) + '\n');
