// Gestos globales. Del teclado solo se miran las tres teclas de volumen; el resto se descarta aquí mismo.
const VOLUMEN = new Set([0xe020, 0xe02e, 0xe030]);
function escuchar(alGesto) {
  let hook;
  try { ({ uIOhook: hook } = require('uiohook-napi')); } catch (e) { return { ok: false, error: e, parar() {} }; }
  hook.on('mousemove', () => alGesto('mover'));
  hook.on('mousedown', (e) => alGesto('pulsar', e.button));
  hook.on('mouseup', (e) => alGesto('soltar', e.button));
  hook.on('wheel', (e) => alGesto('rueda', Math.sign(e.rotation) || 1));
  hook.on('keydown', (e) => { if (VOLUMEN.has(e.keycode)) alGesto('volumen'); });
  try { hook.start(); } catch (e) { return { ok: false, error: e, parar() {} }; }
  return { ok: true, parar() { try { hook.stop(); } catch {} } };
}
module.exports = { escuchar };
