// Todos los textos que ve el usuario, en español y en inglés. Las pruebas comprueban que no falte ninguno.
export const IDIOMAS = ['es', 'en'];

export const TEXTOS = {
  es: {
    // Icono junto al reloj
    enPausa: 'Jable (en pausa)', pausar: 'Pausar', reanudar: 'Reanudar', sonido: 'Sonido', abrirAjustes: 'Ajustes…', salir: 'Salir',
    // Menú al hacer clic derecho sobre la mascota
    sacarPelota: 'Sacar la pelota', guardarPelota: 'Guardar la pelota', siesta: 'Echar una siesta', despertarla: 'Despertar', ensayar: 'Jugar a vaciar la papelera', ensayarNota: 'No borra nada',
    // Ventana de ajustes
    vistaPrevia: 'Vista previa', vistaMascota: 'Vista previa de la mascota', ajustes: 'Ajustes',
    pista: 'Toca una acción para verla aquí y en tu escritorio.',
    mascota: 'Mascota', animal: 'Animal', suelta: 'Suelta aquí un archivo .jable', elegir: 'Elegir archivo', anadida: '{nombre} ya está en tu escritorio.',
    aspecto: 'Aspecto', aTuGusto: 'A tu gusto', tamano: 'Tamaño', contorno: 'Contorno', colorContorno: 'Color del contorno', sombreado: 'Sombreado',
    puntero: 'Puntero', laMascota: 'La mascota', acompana: 'Acompaña al puntero', sustituye: 'Lo sustituye',
    notaPuntero: 'Al sustituirlo se ocultan la flecha y la mano. El cursor de texto y los de redimensionar se siguen viendo.',
    soloWindows: 'Sustituir el puntero solo está disponible en Windows.',
    marca: 'Marca del clic', huella: 'Huella', punto: 'Punto', ninguna: 'Ninguna', colorMarca: 'Color de la marca', tamanoMarca: 'Tamaño de la marca',
    reacciones: 'Reacciones', notaGestos: 'No se han podido leer los clics y la rueda en este equipo. La mascota sigue al puntero, pero no reacciona a esos gestos.',
    general: 'General', idioma: 'Idioma', idiomaAuto: 'Automático (el de Windows)', sonidos: 'Sonidos', volumen: 'Volumen de los sonidos',
    atajo: 'Atajo para pausar o reanudar', sinAtajo: 'Sin atajo', pulsaTeclas: 'Pulsa las teclas…', atajoOcupado: 'Otro programa ya usa ese atajo. Elige una combinación distinta.',
    esconderse: 'Esconderse con juegos y vídeos a pantalla completa', bateria: 'Gastar menos con batería',
    capturas: 'No aparecer en capturas ni al compartir pantalla', alIniciar: 'Abrir al iniciar sesión',
    monitores: 'Monitores detectados: {lista}.', monitor: '{hz} Hz (dibuja a {n} imágenes por segundo)', y: ' y ', conBateria: ' Ahora gasta menos porque estás con batería.',
    porcentaje: '{n} %',
    creditos: 'Créditos de los sonidos',
    textoCreditos: 'Panda: Charlton y otros, PLOS ONE (2019), CC BY 4.0. Panda rojo: Cao y otros, figshare (2016), CC BY 4.0. Shiba: ESC-50 de K. J. Piczak, CC BY 3.0, con grabaciones de ipears1, LittleBigSounds y fabiopx. Cabrito y T-rex: OpenGameArt, CC0. Clips recortados y ajustados. Los enlaces están en CREDITOS-SONIDOS.md.',
    privacidad: 'Jable funciona sin conexión y no guarda lo que haces con el ratón o el teclado. Versión',
    // Errores al añadir una mascota
    errGrande: 'El archivo es demasiado grande para ser una mascota.', errJson: 'El archivo no se puede leer: no es un JSON válido.',
    errFormato: 'El archivo no es una mascota de Jable (falta "formato": 1).', errId: 'El "id" solo puede llevar minúsculas, números y guiones.',
    errReservado: 'El id "{id}" está reservado.', errBase: 'La "base" debe ser una de estas: {lista}.', errNombre: 'Falta el "nombre" o tiene más de 40 caracteres.',
    errColor: 'El color "{k}" debe tener la forma #rrggbb.', errProporcion: 'La proporción "{k}" debe estar entre 0.6 y 1.5.',
  },
  en: {
    enPausa: 'Jable (paused)', pausar: 'Pause', reanudar: 'Resume', sonido: 'Sound', abrirAjustes: 'Settings…', salir: 'Exit',
    sacarPelota: 'Bring out the ball', guardarPelota: 'Put the ball away', siesta: 'Take a nap', despertarla: 'Wake up', ensayar: 'Play at emptying the bin', ensayarNota: 'Nothing gets deleted',
    vistaPrevia: 'Preview', vistaMascota: 'Preview of the pet', ajustes: 'Settings',
    pista: 'Click an action to see it here and on your desktop.',
    mascota: 'Pet', animal: 'Animal', suelta: 'Drop a .jable file here', elegir: 'Choose file', anadida: '{nombre} is now on your desktop.',
    aspecto: 'Look', aTuGusto: 'Custom colors', tamano: 'Size', contorno: 'Outline', colorContorno: 'Outline color', sombreado: 'Shading',
    puntero: 'Pointer', laMascota: 'The pet', acompana: 'Follows the pointer', sustituye: 'Replaces it',
    notaPuntero: 'When the pet replaces the pointer, the arrow and the hand are hidden. The text and resize cursors stay visible.',
    soloWindows: 'Replacing the pointer is only available on Windows.',
    marca: 'Click marker', huella: 'Footprint', punto: 'Dot', ninguna: 'None', colorMarca: 'Marker color', tamanoMarca: 'Marker size',
    reacciones: 'Reactions', notaGestos: 'Clicks and the wheel could not be read on this computer. The pet follows the pointer, but it does not react to those gestures.',
    general: 'General', idioma: 'Language', idiomaAuto: 'Automatic (same as Windows)', sonidos: 'Sounds', volumen: 'Sound volume',
    atajo: 'Shortcut to pause or resume', sinAtajo: 'No shortcut', pulsaTeclas: 'Press the keys…', atajoOcupado: 'Another program already uses that shortcut. Choose a different combination.',
    esconderse: 'Hide during full-screen games and videos', bateria: 'Use less power on battery',
    capturas: 'Hide from screenshots and screen sharing', alIniciar: 'Open when I sign in',
    monitores: 'Detected monitors: {lista}.', monitor: '{hz} Hz (drawn at {n} frames per second)', y: ' and ', conBateria: ' It is using less power now because you are on battery.',
    porcentaje: '{n}%',
    creditos: 'Sound credits',
    textoCreditos: 'Panda: Charlton et al., PLOS ONE (2019), CC BY 4.0. Red panda: Cao et al., figshare (2016), CC BY 4.0. Shiba: ESC-50 by K. J. Piczak, CC BY 3.0, with recordings by ipears1, LittleBigSounds and fabiopx. Baby goat and T-rex: OpenGameArt, CC0. Clips trimmed and adjusted. The links are in SOUND-CREDITS.md.',
    privacidad: 'Jable works offline and does not store what you do with your mouse or keyboard. Version',
    errGrande: 'The file is too large to be a pet.', errJson: 'The file cannot be read: it is not valid JSON.',
    errFormato: 'The file is not a Jable pet ("formato": 1 is missing).', errId: 'The "id" can only contain lowercase letters, numbers and hyphens.',
    errReservado: 'The id "{id}" is reserved.', errBase: 'The "base" must be one of these: {lista}.', errNombre: 'The "nombre" (name) is missing or longer than 40 characters.',
    errColor: 'The color "{k}" must look like #rrggbb.', errProporcion: 'The proportion "{k}" must be between 0.6 and 1.5.',
  },
};

// Cómo se llama cada gesto según el cuerpo del animal
export const GESTOS = {
  es: {
    ave: { picotazo: 'Picotazo', aletazo: 'Aletazo', canto: 'Canto', cortejo: 'Cortejo', arrastre: 'tira de ello' },
    cuadrupedo: { picotazo: 'Zarpazo', aletazo: 'Se sacude', canto: 'Voz', cortejo: 'Gracia', arrastre: 'muerde y tira' },
    dino: { picotazo: 'Mordisco', aletazo: 'Coletazo', salto: 'Pisotón', canto: 'Rugido', cortejo: 'Gracia', arrastre: 'muerde y tira' },
    todos: { salto: 'Salto', rodar: 'Rodar', caida: 'Caída', propio: 'Por su cuenta', bola: 'se hace bola', cae: 'cae', espera: 'espera', duerme: 'se duerme', gestos: 'hace gestos', acariciar: 'se deja acariciar', coger: 'la coges y la lanzas', abrir: 'abre su menú', vaciar: 'va a ayudarte' },
    gracias: { bracitos: 'Aplaude', voltereta: 'Volteretas', brincos: 'Brincos', erguido: 'Se yergue', reverencia: 'A jugar' },
    entradas: { clic: 'Clic', clicDerecho: 'Clic derecho', clicCentral: 'Clic central', arrastre: 'Arrastrar', rueda: 'Rueda', volumen: 'Tecla volumen', sacudidaSuave: 'Sacudir', sacudidaFuerte: 'Sacudir fuerte', carga: 'PC ocupado', dormir: 'Quieto', iniciativa: 'Por su cuenta', caricias: 'Pasar el ratón despacio por encima', agarrar: 'Mantener el clic encima', menu: 'Clic derecho encima', papelera: 'Vaciar la papelera' },
  },
  en: {
    ave: { picotazo: 'Peck', aletazo: 'Wing flap', canto: 'Song', cortejo: 'Courtship', arrastre: 'tugs at it' },
    cuadrupedo: { picotazo: 'Swipe', aletazo: 'Shake off', canto: 'Call', cortejo: 'Trick', arrastre: 'bites and pulls' },
    dino: { picotazo: 'Bite', aletazo: 'Tail swipe', salto: 'Stomp', canto: 'Roar', cortejo: 'Trick', arrastre: 'bites and pulls' },
    todos: { salto: 'Jump', rodar: 'Roll', caida: 'Fall', propio: 'On its own', bola: 'curls into a ball', cae: 'falls over', espera: 'waits', duerme: 'falls asleep', gestos: 'plays around', acariciar: 'enjoys being petted', coger: 'pick it up and throw it', abrir: 'opens its menu', vaciar: 'runs to help' },
    gracias: { bracitos: 'Clap', voltereta: 'Somersaults', brincos: 'Hops', erguido: 'Stand up', reverencia: 'Play bow' },
    entradas: { clic: 'Click', clicDerecho: 'Right click', clicCentral: 'Middle click', arrastre: 'Drag', rueda: 'Wheel', volumen: 'Volume key', sacudidaSuave: 'Shake', sacudidaFuerte: 'Shake hard', carga: 'PC busy', dormir: 'Mouse still', iniciativa: 'On its own', caricias: 'Move the mouse slowly over it', agarrar: 'Hold the click on it', menu: 'Right click on it', papelera: 'Empty the Recycle Bin' },
  },
};

// Los animales de serie, sus aspectos y sus colores tienen el nombre en español en especies.mjs
export const ANIMALES = { hubara: 'Canarian houbara', panda: 'Panda', cabrito: 'Baby goat', 'panda-rojo': 'Red panda', shiba: 'Shiba Inu', 't-rex': 'T-rex' };
export const PALABRAS = {
  // Partes con color
  Lomo: 'Back', Alas: 'Wings', Cuello: 'Neck', Patas: 'Legs', Ojos: 'Eyes', Pelo: 'Fur', Manchas: 'Patches', Hocico: 'Muzzle', Nariz: 'Nose', Cuernos: 'Horns',
  Calcetines: 'Socks', Collar: 'Collar', Cara: 'Face', Anillos: 'Rings', Pecho: 'Chest', Orejas: 'Ears', Piel: 'Skin', Rayas: 'Stripes', Panza: 'Belly', Garras: 'Claws',
  // Aspectos
  Original: 'Original', Canaria: 'Canarian', Ceniza: 'Ash', Volcán: 'Volcano', Salina: 'Salt flat', Marea: 'Tide', Clásico: 'Classic', Qinling: 'Qinling', Bambú: 'Bamboo', Cerezo: 'Cherry blossom',
  Majorero: 'Majorero', Azabache: 'Jet black', Canela: 'Cinnamon', Nube: 'Cloud', Himalaya: 'Himalaya', Otoño: 'Autumn', Miel: 'Honey', Medianoche: 'Midnight',
  Rojo: 'Red', 'Negro y fuego': 'Black and tan', Sésamo: 'Sesame', Crema: 'Cream', Selva: 'Jungle', Desierto: 'Desert', Noche: 'Night',
};

/** Idioma que toca: el elegido o, en automático, el primero de los de Windows que conozca la app. Si no conoce ninguno, inglés. */
export function resolver(elegido, sistema = []) {
  if (IDIOMAS.includes(elegido)) return elegido;
  return sistema.map((s) => String(s).toLowerCase().split(/[-_]/)[0]).find((s) => IDIOMAS.includes(s)) ?? 'en';
}
/** Texto en ese idioma, con los huecos {así} rellenos. */
export const texto = (idioma, clave, datos = {}) => TEXTOS[idioma][clave].replace(/\{(\w+)\}/g, (_t, k) => datos[k]);
/** Nombre de una parte o de un aspecto. */
export const palabra = (idioma, p) => (idioma === 'en' && Object.hasOwn(PALABRAS, p) ? PALABRAS[p] : p);
/** Nombre de un animal. Los que añade el usuario conservan el suyo. */
export const nombreAnimal = (idioma, e) => (idioma === 'en' && Object.hasOwn(ANIMALES, e.id) ? ANIMALES[e.id] : e.nombre);
/** Nombre de un gesto o de una reacción de ese animal. */
export function nombreGesto(idioma, e, id) {
  const G = GESTOS[idioma];
  if (id === 'cortejo' && e.rasgos) return G.gracias[e.rasgos.gracia];
  return G[e.cuerpo][id] ?? G.todos[id];
}
/** Nombre de lo que haces con el ratón o el teclado. */
export const nombreEntrada = (idioma, id) => GESTOS[idioma].entradas[id];
/** Error que se puede enseñar en cualquiera de los idiomas. */
export const fallo = (clave, datos) => Object.assign(new Error(texto('es', clave, datos)), { clave, datos });
export const textoFallo = (idioma, e) => (e.clave ? texto(idioma, e.clave, e.datos) : e.message);
