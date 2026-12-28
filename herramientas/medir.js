// Mide el consumo del cabrito con un ratón simulado, siempre igual, para poder comparar cambios: npm run medir
const { app } = require('electron');
const os = require('node:os');
const espera = (s) => new Promise((r) => setTimeout(r, s * 1000));

module.exports = async function medir({ lider, enviar, estado, pantallas, vigilar }) {
  const js = (c) => lider().webContents.executeJavaScript(c);
  const quieto = { ...estado(), activa: true, sonido: false, ahorro: false, gestos: { ...estado().gestos, carga: false, dormir: true, iniciativa: false } };
  const p = pantallas[0].bounds, cx = p.x + p.width / 2, cy = p.y + p.height / 2;
  let t = 0, reloj = null;
  // Un círculo lento: la mascota corre detrás sin parar
  const mover = () => { reloj = setInterval(() => { t += 0.016; enviar('raton', Math.round(cx + 300 * Math.cos(t * 1.2)), Math.round(cy + 180 * Math.sin(t * 1.2))); }, 16); };
  const parar = () => { clearInterval(reloj); reloj = null; };
  const cpu = () => new Map(app.getAppMetrics().map((m) => [m.pid, m.cpu.cumulativeCPUUsage ?? 0]));
  async function tomar(nombre, s = 15) {
    const a = cpu(), n0 = await js('globalThis.__cuadros ?? 0'), t0 = Date.now(); await espera(s);
    const n1 = await js('globalThis.__cuadros ?? 0'), seg = (Date.now() - t0) / 1000, m = app.getAppMetrics();
    const uso = m.reduce((x, q) => x + Math.max(0, (q.cpu.cumulativeCPUUsage ?? 0) - (a.get(q.pid) ?? 0)), 0) / seg * 100;
    const fila = { Prueba: nombre, Estado: await js('globalThis.__estado ?? "-"'), 'Imagenes/s': Math.round((n1 - n0) / seg), '% de un nucleo': +uso.toFixed(1), '% CPU total': +(uso / os.cpus().length).toFixed(2), 'Memoria MB': Math.round(m.reduce((x, q) => x + (q.memory.privateBytes ?? q.memory.workingSetSize), 0) / 1024) };
    console.log(`  hecho: ${nombre}`); return fila;
  }

  console.log('Midiendo un minuto y medio. No toques el raton ni el teclado.');
  await espera(6); enviar('ajustes', { ...quieto, activa: false }); await espera(4);
  const hz = await js('new Promise((r) => { let n = 0, a; const f = (t) => { a ??= t; if (t - a >= 1000) r(Math.round(n * 1000 / (t - a))); else { n++; requestAnimationFrame(f); } }; requestAnimationFrame(f); })');
  const filas = [await tomar('App sin dibujar')];
  enviar('ajustes', quieto);
  mover(); await espera(4); filas.push(await tomar('Corriendo'));
  parar(); await espera(16); filas.push(await tomar('Dormida'));
  // Lo que además hace la app de verdad: mirar de vez en cuando el ratón y las ventanas de Windows
  vigilar(); await espera(3); filas.push(await tomar('Dormida y vigilando'));
  const real = await js('globalThis.__hz ?? 0');
  console.log(`\nMonitores: ${pantallas.length} | Hz medidos: ${real.toFixed(1)} | Principal: ${p.width}x${p.height} a ${hz} Hz | ${os.cpus()[0]?.model.trim()} (${os.cpus().length} hilos)`);
  console.table(filas); app.quit();
};
