// Une cada tipo de cuerpo con sus animaciones y dice dónde queda la boca respecto a los pies.
import * as ave from './clips.mjs';
import * as cuatro from './clips4.mjs';
import * as dino from './clipsDino.mjs';
import { alturas, alturasDino, INCLINACION } from './rig.mjs';
const CT = Math.cos(INCLINACION), ST = Math.sin(INCLINACION), GIRO = 0.85;

// bulto: del suelo al centro del cuerpo y radio con el que choca, en unidades
export const ESQUELETOS = {
  ave: { clips: ave, boca: 10, giro: 1.2, guia: () => ({ x: 39, y: 51 }), bulto: (E) => ({ centro: (32 + 27 * ((E?.proporciones.patas ?? 1) - 1)) * CT, r: 21 * (E?.proporciones.cuerpo ?? 1) }) },
  cuadrupedo: {
    clips: cuatro, boca: 15, giro: GIRO, bulto: (E) => ({ centro: alturas(E).centro * CT, r: 17 * E.proporciones.cuerpo }),
    guia(E) {
      const M = E.medidas, K = E.proporciones, y = alturas(E).centro + M.cab[0], z = M.cab[1] * K.cuerpo + (M.cabeza[2] * 0.72 + M.hocico[2] * K.hocico) * K.cabeza;
      return { x: z * Math.sin(GIRO) + 12, y: y * CT - z * Math.cos(GIRO) * ST };
    },
  },
  dino: {
    clips: dino, boca: 13, giro: GIRO, bulto: (E) => ({ centro: alturasDino(E).centro * CT, r: 17 * E.proporciones.cuerpo }),
    guia(E) {
      const M = E.medidas, K = E.proporciones, y = alturasDino(E).centro + M.cab[0], z = M.cab[1] * K.cuerpo + (8.4 + M.hocico[2]) * K.cabeza;
      return { x: z * Math.sin(GIRO) + 11, y: y * CT - z * Math.cos(GIRO) * ST };
    },
  },
};
export const esqueleto = (especie) => ESQUELETOS[especie?.cuerpo] ?? ESQUELETOS.ave;
