// Lo que sale en el menú al hacer clic derecho sobre la mascota. Para añadir un juguete u otra opción basta con una línea
// aquí, su texto en idiomas.mjs y lo que hace: en Controlador.elegir() si es cosa de la mascota, o en main.js si es de la app.
// `t`: texto traducido; `g`: nombre de un gesto de ese animal; `d`: cómo está ahora ({ pelota, siesta, sonido }).
export const OPCIONES = [
  { id: 'pelota', icono: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M5.6 5.6c3.6 3 3.6 9.8 0 12.8M18.4 5.6c-3.6 3-3.6 9.8 0 12.8', texto: (t, g, d) => t(d.pelota ? 'guardarPelota' : 'sacarPelota') },
  { id: 'gracia', icono: 'M12 3l2.7 5.7 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3 1.2-6.2L3 9.5l6.3-.8z', texto: (t, g) => g('cortejo') },
  { id: 'canto', icono: 'M9 18V6l10-2v11M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M19 15a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0', texto: (t, g) => g('canto') },
  { id: 'siesta', icono: 'M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5', texto: (t, g, d) => t(d.siesta ? 'despertarla' : 'siesta') },
  { id: 'ensayar', icono: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5', texto: (t) => t('ensayar'), nota: (t) => t('ensayarNota') },
  null, // raya
  { id: 'sonido', icono: 'M4 9.5v5h3.5L12 19V5L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11', texto: (t) => t('sonido'), marcada: (d) => d.sonido },
  { id: 'pausar', icono: 'M8 5v14M16 5v14', texto: (t) => t('pausar') },
  { id: 'ajustes', icono: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.8v4.4M9 14.8v4.4', texto: (t) => t('abrirAjustes') },
];
