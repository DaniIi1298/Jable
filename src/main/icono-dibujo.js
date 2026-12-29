// Los dibujos de la papelera tal como están en el escritorio: el icono lleno, el vacío y una captura de su celda.
// Todo en RGBA y en base64. Solo lee: no mueve ni cambia nada del escritorio.
module.exports = function dibujos(koffi, { x, y, ancho, alto, lado }) {
  const u = koffi.load('user32.dll'), g = koffi.load('gdi32.dll'), a = koffi.load('advapi32.dll'), num = 'int64';
  koffi.struct('RC', { l: 'int32', t: 'int32', r: 'int32', b: 'int32' });
  const RegGetValueW = a.func('int32 __stdcall RegGetValueW(int64, str16, str16, uint32, void *, void *, _Inout_ uint32 *)'), PrivateExtractIconsW = u.func('uint32 __stdcall PrivateExtractIconsW(str16, int, int, int, _Out_ int64 *, _Out_ uint32 *, uint32, uint32)');
  const GetIconInfo = u.func('int __stdcall GetIconInfo(int64, void *)'), DestroyIcon = u.func('int __stdcall DestroyIcon(int64)'), GetDIBits = g.func('int __stdcall GetDIBits(int64, int64, uint32, uint32, void *, void *, uint32)');
  const GetDC = u.func('int64 __stdcall GetDC(int64)'), ReleaseDC = u.func('int __stdcall ReleaseDC(int64, int64)'), CreateCompatibleDC = g.func('int64 __stdcall CreateCompatibleDC(int64)'), DeleteDC = g.func('int __stdcall DeleteDC(int64)');
  const CreateCompatibleBitmap = g.func('int64 __stdcall CreateCompatibleBitmap(int64, int, int)'), SelectObject = g.func('int64 __stdcall SelectObject(int64, int64)'), DeleteObject = g.func('int __stdcall DeleteObject(int64)'), BitBlt = g.func('int __stdcall BitBlt(int64, int, int, int, int, int64, int, int, uint32)');
  const PrintWindow = u.func('int __stdcall PrintWindow(int64, int64, uint32)'), FindWindowExW = u.func('int64 __stdcall FindWindowExW(int64, int64, str16, str16)'), GetWindowRect = u.func('int __stdcall GetWindowRect(int64, _Out_ RC *)');
  /** Píxeles RGBA de un mapa de bits. */
  const pixeles = (dc, hb, w, h) => {
    const i = Buffer.alloc(40), b = Buffer.alloc(w * h * 4); i.writeUInt32LE(40, 0); i.writeInt32LE(w, 4); i.writeInt32LE(-h, 8); i.writeUInt16LE(1, 12); i.writeUInt16LE(32, 14);
    if (!GetDIBits(dc, hb, 0, h, b, i, 0)) return null; for (let k = 0; k < b.length; k += 4) { const c = b[k]; b[k] = b[k + 2]; b[k + 2] = c; } return b;
  };
  const CLASE = 'CLSID\\{645FF040-5081-101B-9F08-00AA002F954E}\\DefaultIcon', RAICES = [[-2147483647, 'Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\' + CLASE], [-2147483648, CLASE]];
  const valor = (n) => { for (const [r, c] of RAICES) { const b = Buffer.alloc(1040), t = [1040]; if (RegGetValueW(r, c, n, 2 /* texto, con las variables resueltas */, null, b, t) === 0) return b.toString('utf16le', 0, t[0]).split('\0')[0]; } return null; };
  const icono = (dc, n, deSerie) => {
    const [, archivo, k] = /^"?(.*?)"?(?:,(-?\d+))?$/.exec(valor(n) || deSerie), h = [0], id = [0]; if (PrivateExtractIconsW(archivo, +(k ?? 0), lado, lado, h, id, 1, 0) !== 1 || !h[0]) return null;
    const f = Buffer.alloc(32); let color = 0, masc = 0;
    try {
      if (!GetIconInfo(h[0], f)) return null; masc = Number(f.readBigInt64LE(16)); color = Number(f.readBigInt64LE(24)); if (!color) return null; const p = pixeles(dc, color, lado, lado); if (!p) return null;
      // Los iconos antiguos no llevan transparencia: está en su máscara
      let hay = false; for (let i = 3; i < p.length && !hay; i += 4) hay = p[i] > 0; if (!hay) { const m = pixeles(dc, masc, lado, lado); for (let i = 0; i < p.length; i += 4) p[i + 3] = m && m[i] ? 0 : 255; }
      return p.toString('base64');
    } finally { for (const o of [color, masc]) if (o) DeleteObject(o); DestroyIcon(h[0]); }
  };
  /** Recorte de una ventana, aunque la tapen otras. */
  const recorte = (dc, hwnd) => {
    const q = {}; if (!hwnd || !GetWindowRect(hwnd, q)) return null; const w = q.r - q.l, h = q.b - q.t, d1 = CreateCompatibleDC(dc), d2 = CreateCompatibleDC(dc), b1 = CreateCompatibleBitmap(dc, w, h), b2 = CreateCompatibleBitmap(dc, ancho, alto), v1 = SelectObject(d1, b1), v2 = SelectObject(d2, b2);
    try { if (!PrintWindow(hwnd, d1, 2 /* con lo que pinta la tarjeta gráfica */) || !BitBlt(d2, 0, 0, ancho, alto, d1, x - q.l, y - q.t, 0xcc0020)) return null; SelectObject(d2, v2); return pixeles(dc, b2, ancho, alto); } finally { SelectObject(d1, v1); SelectObject(d2, v2); DeleteDC(d1); DeleteDC(d2); DeleteObject(b1); DeleteObject(b2); }
  };
  const dc = GetDC(0);
  try {
    const deSerie = (n) => `${process.env.SystemRoot ?? 'C:\\Windows'}\\System32\\imageres.dll,${n}`, captura = recorte(dc, FindWindowExW(0, 0, 'Progman', null));
    return { lleno: icono(dc, 'full', deSerie(-54)), vacio: icono(dc, 'empty', deSerie(-55)), captura: captura && captura.toString('base64') };
  } finally { ReleaseDC(0, dc); }
};
