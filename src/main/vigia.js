// Decide cada cuánto mirar el ratón y las ventanas: a menudo si hay actividad, poco si todo está quieto.
class Vigia {
  constructor(ahora = Date.now) { this.ahora = ahora; this.tActividad = -1e9; this.tPerdido = -1e9; this.tEnvio = -1e9; }
  /** El usuario ha movido el ratón o ha pulsado algo. */
  actividad() { this.tActividad = this.ahora(); }
  /** La consulta periódica vio un movimiento del que Windows no avisó (pasa sobre programas abiertos como administrador). */
  perdido() { this.tPerdido = this.ahora(); }
  /** Milisegundos hasta la próxima consulta del ratón. Sin avisos de Windows hay que mirar siempre deprisa. */
  esperaRaton(hayAvisos) { return !hayAvisos || this.ahora() - this.tPerdido < 1500 ? 16 : 100; }
  esperaVentanas() { return this.ahora() - this.tActividad < 2000 ? 60 : 200; }
  /** Cuánto falta para poder enviar otra posición: los ratones de juego avisan hasta 1000 veces por segundo. */
  faltaEnvio() { return Math.max(0, 8 - (this.ahora() - this.tEnvio)); }
  enviado() { this.tEnvio = this.ahora(); }
}
module.exports = { Vigia };
