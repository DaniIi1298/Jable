// Grabaciones por animal y momento. Lo que no aparezca aquí usa el sonido sintetizado.
// `a`: archivos (se elige uno al azar cada vez); `en`: segundos en los que suena; `v`: volumen relativo.
export const GRABACIONES = {
  panda: {
    canto: { a: ['panda-balido', 'panda-bocinazo'], en: [0.08] },
    cortejo: { a: ['panda-chirrido'], en: [0.1, 1.9] },
    agarrar: { a: ['panda-grunido'], v: 0.8 },
    caida: { a: ['panda-gemido'], en: [1.2], v: 0.8 },
  },
  cabrito: {
    canto: { a: ['cabrito-balido'], en: [0.08] },
    cortejo: { a: ['cabrito-balido'], en: [0.3, 1.9] },
    despertar: { a: ['cabrito-balido'], en: [0.4], v: 0.5 },
  },
  'panda-rojo': {
    canto: { a: ['panda-rojo-1', 'panda-rojo-2', 'panda-rojo-3'], en: [0.08] },
    cortejo: { a: ['panda-rojo-2', 'panda-rojo-3'], en: [0.45, 1.9] },
  },
  shiba: {
    canto: { a: ['shiba-1', 'shiba-2'], en: [0.1] },
    cortejo: { a: ['shiba-3'], en: [0.55, 1.65, 2.75] },
    despertar: { a: ['shiba-3'], en: [0.6], v: 0.5 },
  },
  't-rex': {
    canto: { a: ['t-rex-rugido'], en: [0.2] },
    agarrar: { a: ['t-rex-grunido'], v: 0.8 },
    despertar: { a: ['t-rex-resoplido'], en: [0.3], v: 0.7 },
  },
};
