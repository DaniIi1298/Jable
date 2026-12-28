// Una mascota es un archivo de datos: colores y proporciones. Nunca contiene código.
export const HUBARA = {
  formato: 1,
  id: 'hubara',
  nombre: 'Hubara canaria',
  cuerpo: 'ave',
  malla: 'hubara', // modelo de Blender en src/mascotas/mallas
  colores: {
    lomo: '#cfa772', motas: '#6e4c2e', ala: '#c1935c', vientre: '#fbf4e6',
    cuello: '#dcc7a4', banda: '#2a2220', cabeza: '#d6b283', pico: '#5d5a52',
    patas: '#a9a35a', ojo: '#f2c230', galas: '#ffffff', puntas: '#2a2220', borde: '#2b1c14', pupila: '#1d1512',
  },
  proporciones: { cuello: 1, patas: 1, cuerpo: 1, cola: 1, cabeza: 1, cresta: 1 },
  editables: [['lomo', 'Lomo'], ['ala', 'Alas'], ['cuello', 'Cuello'], ['patas', 'Patas'], ['ojo', 'Ojos']],
  variantes: [
    ['Canaria', {}],
    ['Ceniza', { lomo: '#8d8a88', ala: '#7b7876', motas: '#3d3a3a', cuello: '#c9c5c0', cabeza: '#a19d99', patas: '#8a8878' }],
    ['Volcán', { lomo: '#5a4038', ala: '#4a332d', motas: '#1f1513', cuello: '#a4755d', cabeza: '#7a5446', patas: '#c0603a', ojo: '#ff9d2e' }],
    ['Salina', { lomo: '#f0d9d2', ala: '#e8c3ba', motas: '#c08478', cuello: '#fbeae4', cabeza: '#f3d3ca', patas: '#d98c7c', ojo: '#e8a33a' }],
    ['Marea', { lomo: '#6fa3a8', ala: '#5a8f97', motas: '#2c5560', cuello: '#cfe0dc', cabeza: '#8fbabb', patas: '#c9a45a' }],
  ],
};

// --- Cuatro patas ---
// medidas: cuerpo [ancho, alto, largo], cab [altura, avance] desde el centro del cuerpo, hocico [ancho, alto, largo, altura]
const UNO = { cuerpo: 1, patas: 1, cabeza: 1, orejas: 1, hocico: 1, cola: 1 };
export const PANDA = {
  formato: 1, id: 'panda', nombre: 'Panda', cuerpo: 'cuadrupedo', malla: 'panda',
  colores: { pelo: '#f8f4ea', oscuro: '#2d2a2e', claro: '#ffffff', hocico: '#fffdf6', nariz: '#1f1c1f', oreja: '#5a4d52', ojo: '#7a5236', borde: '#171416', detalle: '#2d2a2e', pupila: '#171214', parpado: '#9a8f94' },
  proporciones: { ...UNO },
  medidas: { cuerpo: [9.4, 9.2, 10.8], bola: 11.5, pata: 10.86, grosor: 3.6, muslo: 1.25, xPata: 5.6, zDel: 7, zTras: -8, cabeza: [10.8, 9.4, 9.2], cab: [16.1, 10.92], cuello: 5.8, hocico: [4.4, 3.3, 4.7, -3.2], ojo: [0.47, 0.1, 0.84], ojoR: 1.8, nariz: 0.44 },
  rasgos: { patron: 'panda', patas: 'oscuras', orejas: 'redonda', cola: 'bola', gracia: 'voltereta', voz: 'panda' },
  editables: [['pelo', 'Pelo'], ['oscuro', 'Manchas'], ['hocico', 'Hocico'], ['nariz', 'Nariz'], ['ojo', 'Ojos']],
  variantes: [['Clásico', {}], ['Qinling', { pelo: '#ead9bf', oscuro: '#6e4a35', hocico: '#f7ecd9', nariz: '#4a2f22', borde: '#2d1c15' }], ['Bambú', { oscuro: '#3f5b3c', pelo: '#f4f3e0', borde: '#1c2a1b' }], ['Cerezo', { pelo: '#fdeef0', oscuro: '#8a4a5e', borde: '#3b1d27' }]],
};
export const CABRITO = {
  formato: 1, id: 'cabrito', nombre: 'Cabrito', cuerpo: 'cuadrupedo',
  malla: 'cabrito', // modelo de Blender en src/mascotas/mallas
  colores: { pelo: '#f4e6cd', oscuro: '#c9773a', claro: '#fffaf0', hocico: '#fdf3e4', nariz: '#c4766c', oreja: '#eda999', ojo: '#7a4526', pupila: '#2a1612', borde: '#2e1a14', detalle: '#d9c3a0', calcetin: '#6b3d25', pezuna: '#3a2620', collar: '#2f7f86', cencerro: '#e2b04a' },
  proporciones: { ...UNO },
  medidas: { cuerpo: [6.3, 6.1, 9.9], bola: 10, pata: 15.53, grosor: 2.25, muslo: 1.9, xPata: 3.9, zDel: 8.4, zTras: -8.4, cabeza: [9.2, 8.3, 8.3], cab: [19.8, 12.35], cuello: 3.7, hocico: [4.4, 3.5, 6, -3.5], ojo: [0.55, 0.12, 0.8], ojoR: 2.3, nariz: 0.36 },
  rasgos: { patron: 'cabrito', patas: 'lisas', pezuna: true, orejas: 'lateral', cuernos: true, barba: true, cola: 'corta', pupila: 'barra', gracia: 'brincos', voz: 'cabrito' },
  editables: [['pelo', 'Pelo'], ['oscuro', 'Manchas'], ['detalle', 'Cuernos'], ['calcetin', 'Calcetines'], ['collar', 'Collar']],
  variantes: [['Majorero', {}], ['Azabache', { pelo: '#5a5152', oscuro: '#352e30', hocico: '#cdbfb2', nariz: '#8a5f59', calcetin: '#2a2425', pezuna: '#1b1616', borde: '#141011', collar: '#c8452f' }], ['Canela', { pelo: '#cf9058', oscuro: '#8a4f2a', hocico: '#f0d8bb', calcetin: '#5a3019' }], ['Nube', { pelo: '#fffdf8', oscuro: '#d9d0c6', hocico: '#fbe9e2', calcetin: '#b3a79b', pezuna: '#6d6158', collar: '#5b7fc4' }]],
};
export const PANDA_ROJO = {
  formato: 1, id: 'panda-rojo', nombre: 'Panda rojo', cuerpo: 'cuadrupedo', malla: 'panda-rojo',
  colores: { pelo: '#c2562a', oscuro: '#3a2220', claro: '#fbf0e0', hocico: '#fdf5e8', nariz: '#221615', oreja: '#6b2f20', ojo: '#7a4a2c', borde: '#1f1312', detalle: '#e3a164', pupila: '#1d100d' },
  proporciones: { ...UNO },
  medidas: { cuerpo: [7, 6.67, 10.1], bola: 10, pata: 12.13, grosor: 2.8, muslo: 1.6, xPata: 4.4, zDel: 7, zTras: -8.4, cabeza: [10.1, 8.3, 8.5], cab: [15.18, 10.92], cuello: 4.6, hocico: [3.8, 3, 5, -3.2], ojo: [0.46, 0.1, 0.84], ojoR: 1.9, nariz: 0.42 },
  rasgos: { patron: 'rojo', patas: 'oscuras', orejas: 'punta', cola: 'anillos', gracia: 'erguido', voz: 'rojo' },
  editables: [['pelo', 'Pelo'], ['oscuro', 'Patas'], ['claro', 'Cara'], ['detalle', 'Anillos'], ['ojo', 'Ojos']],
  variantes: [['Himalaya', {}], ['Otoño', { pelo: '#a13d22', detalle: '#d9823f', oscuro: '#2b1716' }], ['Miel', { pelo: '#dd9440', detalle: '#f6d596', oscuro: '#6b3e24', oreja: '#8d5429' }], ['Medianoche', { pelo: '#4b5a8c', detalle: '#9fb0e0', oscuro: '#1e2440', oreja: '#2b3560', claro: '#eef1ff', hocico: '#f5f7ff' }]],
};
export const SHIBA = {
  formato: 1, id: 'shiba', nombre: 'Shiba inu', cuerpo: 'cuadrupedo', malla: 'shiba',
  colores: { pelo: '#dd8d46', oscuro: '#7a4522', claro: '#fdf1de', hocico: '#fdf1de', nariz: '#231a18', oreja: '#f3cfae', ojo: '#7d4a28', borde: '#231714', detalle: '#e9b949', pupila: '#1f1310', collar: '#b8372f' },
  proporciones: { ...UNO },
  medidas: { cuerpo: [6.3, 6.1, 9.7], bola: 10, pata: 15.07, grosor: 2.5, muslo: 1.8, xPata: 4.2, zDel: 8, zTras: -8.5, cabeza: [9.4, 8.1, 8.3], cab: [17.48, 11.95], cuello: 4.3, hocico: [3.8, 2.9, 6.6, -3.1], ojo: [0.45, 0.12, 0.84], ojoR: 1.9, nariz: 0.36 },
  rasgos: { patron: 'shiba', patas: 'calcetin', orejas: 'punta', cola: 'rosca', gracia: 'reverencia', voz: 'shiba' },
  editables: [['pelo', 'Pelo'], ['claro', 'Pecho'], ['hocico', 'Hocico'], ['oreja', 'Orejas'], ['collar', 'Collar']],
  variantes: [['Rojo', {}], ['Negro y fuego', { pelo: '#35302f', claro: '#f0d2ab', hocico: '#f3dcbc', oreja: '#c99a72' }], ['Sésamo', { pelo: '#9b6a45', claro: '#f6e6cf', hocico: '#f6e6cf' }], ['Crema', { pelo: '#f1dcb9', claro: '#fffaf0', hocico: '#fffaf0', oreja: '#f3c9b4' }]],
};
// --- Dinosaurio ---
export const TREX = {
  formato: 1, id: 't-rex', nombre: 'T-rex', cuerpo: 'dino', malla: 't-rex',
  colores: { piel: '#6f9a4f', rayas: '#43683a', vientre: '#f0e3b4', garras: '#f7efdc', ojo: '#f4b52e', pupila: '#1a1a12', borde: '#1f2a1a' },
  proporciones: { cuerpo: 1, patas: 1, cabeza: 1, brazos: 1, cola: 1 },
  medidas: { cuerpo: [7.1, 7.6, 9.2], bola: 11, pata: 15.21, xPata: 5.4, cabeza: [8.3, 7.4, 8], hocico: [6.2, 3.9, 7.7], cab: [14.26, 9.66], ojo: [0.74, 0.3, 0.6], ojoR: 1.95 },
  rasgos: { gracia: 'bracitos', voz: 'rex' },
  editables: [['piel', 'Piel'], ['rayas', 'Rayas'], ['vientre', 'Panza'], ['garras', 'Garras'], ['ojo', 'Ojos']],
  variantes: [['Selva', {}], ['Volcán', { piel: '#c4512f', rayas: '#7c2a1e', vientre: '#f7d9a0', borde: '#2b1310' }], ['Desierto', { piel: '#cfa062', rayas: '#8d5f35', vientre: '#fbeccb', borde: '#33231a' }], ['Noche', { piel: '#5a5f9e', rayas: '#343866', vientre: '#d9d6f2', borde: '#171a33' }]],
};
/** Animales de serie, en el orden en que salen en la lista. */
export const DE_SERIE = [HUBARA, PANDA, CABRITO, PANDA_ROJO, SHIBA, TREX];

const COLOR = /^#[0-9a-f]{6}$/i;

/** Valida un archivo .jable. Devuelve una mascota limpia o lanza un error legible. */
export function validarMascota(d) {
  if (!d || typeof d !== 'object' || d.formato !== 1) throw new Error('El archivo no es una mascota de Jable (falta "formato": 1).');
  if (typeof d.id !== 'string' || !/^[a-z0-9-]{2,40}$/.test(d.id)) throw new Error('El "id" solo puede llevar minúsculas, números y guiones.');
  if (DE_SERIE.some((e) => e.id === d.id)) throw new Error(`El id "${d.id}" está reservado.`);
  const B = DE_SERIE.find((e) => e.id === (d.base ?? 'hubara'));
  if (!B) throw new Error(`La "base" debe ser una de estas: ${DE_SERIE.map((e) => e.id).join(', ')}.`);
  if (typeof d.nombre !== 'string' || !d.nombre.trim() || d.nombre.length > 40) throw new Error('Falta el "nombre" o tiene más de 40 caracteres.');
  const m = { ...B, id: d.id, nombre: d.nombre.trim(), base: B.id, variantes: [['Original', {}]], colores: {}, proporciones: {} };
  for (const k in B.colores) {
    const v = d.colores?.[k] ?? B.colores[k];
    if (typeof v !== 'string' || !COLOR.test(v)) throw new Error(`El color "${k}" debe tener la forma #rrggbb.`);
    m.colores[k] = v;
  }
  for (const k in B.proporciones) {
    const v = d.proporciones?.[k] ?? 1;
    if (typeof v !== 'number' || !(v >= 0.6 && v <= 1.5)) throw new Error(`La proporción "${k}" debe estar entre 0.6 y 1.5.`);
    m.proporciones[k] = v;
  }
  return m;
}
