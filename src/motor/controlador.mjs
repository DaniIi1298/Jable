// Decide qué hace la mascota a partir del ratón. Trabaja en píxeles de escritorio y no
// depende de Electron: se puede probar con Node.
import { mezclarPoses, limita, mezcla, suave, anguloCorto, espejo } from './pose.mjs';
import { esqueleto } from './esqueletos.mjs';
import { INCLINACION } from './rig.mjs';
const CT = Math.cos(INCLINACION), ST = Math.sin(INCLINACION);

export const AJUSTE = {
  andarDesde: 14, pararEn: 4,     // px
  volarDesde: 560, aterrizarEn: 150,
  correrDesde: 230,
  sentarseTras: 5, dormirTras: 11,
  cargaMax: 6, // como mucho piensa estos segundos seguidos; luego sigue a lo suyo aunque el PC siga ocupado
  propios: { primero: 1.8, pausa: [0.7, 1.6], suenos: [9, 20] }, // segundos: primer gesto, pausa entre gestos, y entre sueños al dormir
  mimo: { vel: 300, dentro: 0.7, fuera: 1.05, espera: 1.3, roce: 45 }, // px/s, fracciones de su tamaño, segundos y px
  despertarPx: 6,
  sacudidaFuerte: { giros: 5, ventana: 1.0, largo: 60, velocidad: 1100 },
  sacudidaSuave: { giros: 5, ventana: 2.0, largoMin: 12, largoMax: 260, velocidad: 1000 },
  descansoSacudida: 1.6,
  derrape: { desde: 250, tope: 850, frena: 2.7, descanso: 0.5 }, // velocidad mínima y máxima, cuánto roza el suelo, pausa entre dos
};

export const GESTOS = ['clic', 'clicDerecho', 'clicCentral', 'arrastre', 'rueda', 'volumen', 'sacudidaSuave', 'sacudidaFuerte', 'carga', 'dormir', 'iniciativa', 'caricias'];

export class Controlador {
  constructor({ especie = null, escala = 1, permitidos = {}, alEvento = () => {}, azar = Math.random } = {}) {
    this.azar = azar; this.tPropio = AJUSTE.propios.primero; this.ultimoPropio = null;
    this.mimo = 0; this.encima = false; this.roce = 0; this.tRoce = -9; this.velRaton = 0; this.antes = null; this.tSinMimos = -9; this.tMano = -9; this.tCarga = 0; this.acecha = false;
    this.escala = escala; this.permitidos = permitidos; this.alEvento = alEvento;
    this.x = null; this.y = null; this.vx = 0; this.vy = 0;
    this.t = 0; this.fase = 0; this.lado = -1; this.yaw = 1.2; this.altura = 0; this.volando = false; this.andando = false;
    this.quieto = 0; this.accion = null; this.estado = 'quieta'; this.tEstado = 0;
    this.poner(especie); this.desde = null; this.tMezcla = 0;
    this.raton = { x: 0, y: 0 }; this.boton = null; this.agarra = false; this.ocupado = false;
    this.giros = []; this.trazo = null; this.tSacudida = -9;
    this.angulo = 0; this.vAngulo = 0; this.tRueda = -9;
    this.limites = null; this.derrape = null; this.tDerrape = -9;
  }
  /** Cambia de animal. Cada cuerpo tiene sus poses, así que no se mezclan entre sí. */
  poner(especie) {
    const S = esqueleto(especie); this.especie = especie; this.guia = S.guia(especie);
    if (S !== this.S) { this.S = S; this.clips = S.clips; this.pose = S.clips.reposo(); this.desde = null; this.accion = null; }
  }
  puede(g) { return this.permitidos[g] !== false; }

  // ---- entradas ----
  mover(x, y) {
    const dx = x - this.raton.x, dy = y - this.raton.y;
    if (this.x === null) { this.raton = { x, y }; this.colocar(); return; }
    if (!dx && !dy) return;
    this.raton = { x, y };
    if (Math.hypot(x - (this.ancla?.x ?? x), y - (this.ancla?.y ?? y)) > AJUSTE.despertarPx || !this.ancla) {
      this.ancla = { x, y };
      if (this.estado === 'dormida' && !this.accion) this.lanzar('despertar');
      if (this.accion?.propia && !this.encima) { this.accion = null; this.cortar(); }
      if (!this.encima) this.quieto = 0;
    }
    if (this.boton) { if (!this.agarra && Math.hypot(x - this.boton.x, y - this.boton.y) > 7 && this.puede('arrastre')) { this.agarra = true; this.accion = null; this.alEvento('agarrar'); } }
    else if (this.mimo > 0.3) { this.giros = []; this.trazo = null; } // acariciar no es sacudir
    else this.detectarSacudida(dx);
  }
  colocar() { const o = this.destino(); this.x = o.x; this.y = o.y; this.ancla = { ...this.raton }; }
  pulsar(n) {
    this.quieto = 0; this.encima = false; this.tSinMimos = this.t;
    if (n === 1) { this.boton = { ...this.raton }; if (this.puede('clic')) this.lanzar('picotazo'); }
    else if (n === 2 && this.puede('clicDerecho')) this.lanzar('aletazo');
    else if (n === 3 && this.puede('clicCentral')) this.lanzar('salto');
  }
  soltar(n) { if (n === 1) { this.boton = null; if (this.agarra) { this.agarra = false; this.giros = []; this.trazo = null; } } }
  rueda(dir) {
    this.quieto = 0; if (!this.puede('rueda') || this.manda()) return;
    if (this.t - this.tRueda > 0.5) { this.angulo = 0; this.vAngulo = 0; this.alEvento('rodar'); }
    this.tRueda = this.t; this.vAngulo = limita(this.vAngulo + dir * 7, -20, 20);
  }
  volumen() { this.quieto = 0; if (this.puede('volumen') && this.accion?.id !== 'canto') this.lanzar('canto'); }
  lanzar(id) {
    if (!this.clips.ACCIONES[id]) return false;
    if (this.accion && !this.clips.ACCIONES[this.accion.id].parcial && this.accion.id !== 'despertar' && !this.accion.propia) return false;
    if (this.t - this.tRueda < 0.35 && id !== 'caida') return false;
    this.cortar(); this.accion = { id, t: 0 }; this.quieto = 0; this.alEvento(id); return true;
  }
  /** Gesto por iniciativa propia, según esté de pie o sentada. No repite el último. */
  gestoPropio(cabe = 99) {
    const G = (this.estado === 'dormida' ? ['sonar'] : this.clips.PROPIOS?.(this.especie, this.estado === 'sentada'))?.filter((g) => this.clips.ACCIONES[g].dur <= cabe); if (!G?.length || this.accion || this.derrape || this.volando || this.boton) return false;
    const l = G.filter((g) => g !== this.ultimoPropio), id = l[Math.floor(this.azar() * l.length)] ?? G[0];
    this.ultimoPropio = id; this.cortar(); this.accion = { id, t: 0, propia: true, gira: Math.sin(this.yaw) > 0 }; // `gira`: usa la pata que queda de cara a quien mira
    this.alEvento(id); return true;
  }
  /** Caricias: el ratón entra despacio en su cuerpo y se mueve por encima. Mientras dura, no se aparta. */
  notarMimos(dt) {
    const M = AJUSTE.mimo, e = this.escala, r = this.raton, a = this.antes ?? r, paso = Math.hypot(r.x - a.x, r.y - a.y); this.antes = { ...r };
    this.velRaton += (paso / Math.max(dt, 0.004) - this.velRaton) * (1 - Math.exp(-dt * 14));
    const alto = this.especie?.cuerpo === 'ave' ? 62 : 46, cy = this.y - (this.altura + alto * 0.48) * e, d = Math.hypot((r.x - this.x) / (this.guia.x * e), (r.y - cy) / (alto * 0.62 * e));
    // Si se le acerca una mano despacio, la espera en vez de apartarse
    if (d < (this.dMano ?? 9) - 0.002 && d < 1.6 && this.velRaton < M.vel) this.tMano = this.t; this.dMano = d;
    const calma = !this.andando && !this.volando && !this.boton && !this.derrape && (!this.manda() || this.accion.propia) && this.t - this.tRueda > 0.6 && this.t - this.tSinMimos > 1.2;
    this.acecha = this.puede('caricias') && calma && this.t - this.tMano < 0.2;
    if (!this.puede('caricias') || !calma) this.encima = false;
    else if (!this.encima) { if (d < M.dentro && this.velRaton < M.vel) { this.encima = true; this.roce = 0; this.tRoce = this.t; } }
    // Si el ratón se queda parado encima, se aparta: a lo mejor quieres ver lo que hay debajo
    else if (d > M.fuera || this.velRaton > M.vel * 1.6 || this.t - this.tRoce > M.espera) { this.encima = false; this.tSinMimos = this.t - (d > M.fuera ? 1.2 : 0); }
    if (this.encima && paso > 0.3) { this.roce += paso; this.tRoce = this.t; }
    const gusta = this.encima && this.roce > M.roce * e && this.velRaton < M.vel * 1.25, antes = this.mimo; this.mimo = limita(this.mimo + (gusta ? dt * 3 : -dt * 1.8), 0, 1);
    if (gusta && this.accion?.propia) { this.accion = null; this.cortar(); }
    if (antes < 0.5 && this.mimo >= 0.5) this.alEvento('mimo');
  }
  manda() { return this.accion && !this.clips.ACCIONES[this.accion.id].parcial; }

  detectarSacudida(dx) {
    if (!dx) return;
    const s = Math.sign(dx), T = this.trazo;
    if (!T || T.s !== s) {
      if (T && T.l > 8) this.giros.push({ t: this.t, l: T.l, v: T.l / Math.max(0.016, this.t - T.t) });
      else if (T) this.giros = this.giros.slice(-1);
      this.trazo = { s, l: Math.abs(dx), t: this.t };
      this.evaluarSacudida();
    } else T.l += Math.abs(dx);
  }
  evaluarSacudida() {
    this.giros = this.giros.filter((g) => this.t - g.t < 2.2);
    if (this.t - this.tSacudida < AJUSTE.descansoSacudida || this.manda()) return;
    const F = AJUSTE.sacudidaFuerte, S = AJUSTE.sacudidaSuave;
    const f = this.giros.filter((g) => this.t - g.t < F.ventana && g.l > F.largo && g.v > F.velocidad);
    if (f.length >= F.giros && this.puede('sacudidaFuerte')) return this.sacudida('caida');
    const u = this.giros.filter((g) => this.t - g.t < S.ventana);
    if (u.length >= S.giros && u.every((g) => g.l >= S.largoMin && g.l <= S.largoMax && g.v < S.velocidad) && this.puede('sacudidaSuave')) this.sacudida('cortejo');
  }
  sacudida(id) { if (this.lanzar(id)) { this.tSacudida = this.t + this.clips.ACCIONES[id].dur; this.giros = []; } }

  // ---- movimiento ----
  destino() {
    const e = this.escala, r = this.raton, L = this.limites;
    // La flecha y la marca ocupan sitio a la derecha del punto: por ese lado se deja más hueco
    const en = (l) => r.x + l * this.guia.x * e + (l > 0 ? 15 : 0);
    let lado = this.lado, x = en(lado);
    // Si no cabe por este lado de la pantalla, se pone al otro
    if (L && (x - 22 * e < L.x || x + 22 * e > L.x + L.w)) { lado = -lado; this.lado = lado; x = en(lado); }
    let y = r.y + this.guia.y * e;
    if (L) y = limita(y, L.y + 62 * e, L.y + L.h - 5);
    return { x, y };
  }
  cortar() { this.desde = this.pose; this.tMezcla = 0; }

  paso(dt) {
    dt = Math.min(dt, 0.05); this.t += dt; this.tEstado += dt; this.quieto += dt; this.tMezcla += dt;
    if (this.x === null) return null;
    this.notarMimos(dt);
    const e = this.escala, rodando = this.t - this.tRueda < 0.45;
    if (!this.agarra && this.andando) { const d = this.raton.x - this.x; if (Math.abs(d) > 45 * e) this.lado = d > 0 ? -1 : 1; }
    const D = this.destino(), dx = D.x - this.x, dy = D.y - this.y, dist = Math.hypot(dx, dy);

    const frena = this.manda() || rodando;
    if (this.agarra) { this.andando = dist > 6; this.volando = false; }
    else if (frena) { this.andando = false; }
    else {
      if (!this.andando && dist > AJUSTE.andarDesde && !this.encima && !this.acecha) this.andando = true;
      if (this.andando && dist < AJUSTE.pararEn) this.andando = false;
      if (!this.volando && !this.encima && dist > AJUSTE.volarDesde) { this.volando = true; this.alEvento('despegar'); }
      if (this.volando && dist < AJUSTE.aterrizarEn) this.volando = false;
    }
    // Si corría y de golpe toca ir hacia atrás, no gira en seco: patina, da la vuelta y vuelve a arrancar
    const Q = AJUSTE.derrape, rapida = Math.hypot(this.vx, this.vy / ST) / e;
    if (this.derrape && (this.agarra || frena || rapida < 70 || this.derrape.t > 0.75)) { this.derrape = null; this.tDerrape = this.t; }
    else if (!this.derrape && this.andando && !this.agarra && !frena && !(this.volando && this.S.clips.vuela) && rapida > Q.desde && dist > 45 * e && this.t - this.tDerrape > Q.descanso && this.vx * dx + this.vy * dy < -0.2 * Math.hypot(this.vx, this.vy) * dist) {
      const m = Math.min(1, Q.tope / rapida); this.vx *= m; this.vy *= m; this.derrape = { t: 0, v: rapida * m }; this.volando = false; this.alEvento('derrape');
    }
    let vmax = 0;
    if (this.andando || this.volando) vmax = this.volando ? 700 + dist * 2.2 : this.agarra ? 2600 : Math.min(620, 40 + dist * 4.2);
    vmax = Math.min(vmax, dist / Math.max(dt, 0.008));
    const k = 1 - Math.exp(-dt * (this.agarra ? 26 : 11));
    if (this.derrape) { const f = Math.exp(-dt * Q.frena); this.derrape.t += dt; this.vx *= f; this.vy *= f; }
    else { this.vx += ((dist ? dx / dist : 0) * vmax - this.vx) * k; this.vy += ((dist ? dy / dist : 0) * vmax - this.vy) * k; }
    if (frena) { this.vx *= Math.exp(-dt * 12); this.vy *= Math.exp(-dt * 12); }
    this.x += this.vx * dt; this.y += this.vy * dt;
    if (dy >= 0 && this.y > D.y && this.vy > 0) { this.y = D.y; this.vy = 0; } // que la inercia no la saque por abajo
    const vel = Math.hypot(this.vx, this.vy);
    this.altura += ((this.volando ? 30 : 0) - this.altura) * (1 - Math.exp(-dt * 6));
    if (!this.volando && this.altura < 0.4) this.altura = 0;

    // Hacia dónde mira: al moverse, hacia donde va; parada, hacia el puntero en tres cuartos
    const mov = vel > 26 && !this.agarra;
    const hacia = this.derrape ? Math.atan2(dx, dy / ST) : mov ? Math.atan2(this.vx, this.vy / ST) : -this.lado * this.S.giro;
    if (!this.manda()) this.yaw = anguloCorto(this.yaw + anguloCorto(hacia - this.yaw) * (1 - Math.exp(-dt * (this.derrape ? (this.derrape.t < 0.2 ? 0 : 10) : mov ? 11 : 9))));

    // ---- estado base ----
    const inicia = this.puede('iniciativa') && !!this.clips.PROPIOS, acaba = this.accion?.propia; // un gesto a medias se termina antes de sentarse o dormirse
    if (!this.ocupado) this.tCarga = 0;
    const suelo = Math.hypot(this.vx, this.vy / ST) / e, v = suave((suelo - AJUSTE.correrDesde * 0.45) / AJUSTE.correrDesde);
    let est, base;
    if (rodando) {
      this.vAngulo *= Math.exp(-dt * 2.2); this.angulo += this.vAngulo * dt; est = 'bola'; base = this.clips.bola(this.angulo, this.t, this.especie);
      if (this.vx || this.vy) { this.vx = this.vy = 0; }
    } else if (this.derrape) {
      // 1: aún mira hacia donde resbala (frena); 0: ya ha dado la vuelta (corre sin avanzar)
      const mira = (1 + (Math.sin(this.yaw) * this.vx + Math.cos(this.yaw) * this.vy / ST) / Math.max(1, Math.hypot(this.vx, this.vy / ST))) / 2;
      this.fase += dt * 4.2; est = 'derrape'; base = mezclarPoses(this.clips.marcha(this.fase, 0.9, this.t), this.clips.frenazo(this.t, limita(1.5 * rapida / this.derrape.v, 0, 1)), suave(mira)); this.quieto = 0;
    } else if (this.volando || this.altura > 6) { est = 'vuelo'; base = this.clips.vuelo(this.t, this.altura); }
    else if (vel > 12 && (this.andando || vel > 40)) {
      this.fase += Math.min(6.5, suelo / this.clips.zancada(v)) * dt; est = v > 0.5 ? 'corre' : 'pasea'; base = this.clips.marcha(this.fase, v, this.t);
    } else if (this.ocupado && this.puede('carga') && (this.tCarga += dt) < AJUSTE.cargaMax) { est = 'carga'; base = this.clips.carga(this.t, this.especie); this.quieto = 0; }
    else if (this.quieto > AJUSTE.dormirTras && this.puede('dormir') && !this.boton && !(acaba && this.estado !== 'dormida')) { est = 'dormida'; base = this.clips.dormida(this.t, this.especie); }
    else if (this.quieto > AJUSTE.sentarseTras && this.puede('dormir') && !this.boton && !(acaba && this.estado === 'quieta')) { est = 'sentada'; base = this.clips.sentada(this.t, this.especie); }
    else { est = 'quieta'; base = this.clips.quieta(this.t); }

    // De vez en cuando hace algo por su cuenta
    if (this.quieto < 0.5) this.tPropio = AJUSTE.propios.primero;
    else if (inicia && !this.accion && ['quieta', 'sentada', 'dormida'].includes(est) && est === this.estado && this.tEstado > 0.5 && !this.encima && !this.agarra && this.quieto > this.tPropio) {
      // Solo empieza lo que le da tiempo a acabar antes de la hora de dormir
      const cabe = est === 'dormida' || !this.puede('dormir') ? 99 : AJUSTE.dormirTras + 0.4 - this.quieto;
      if (this.gestoPropio(cabe)) this.tPropio = this.quieto + this.clips.ACCIONES[this.accion.id].dur + mezcla(...AJUSTE.propios[est === 'dormida' ? 'suenos' : 'pausa'], this.azar());
      else this.tPropio = AJUSTE.dormirTras + 6;
    }

    if (est !== this.estado) {
      if (!(est === 'corre' && this.estado === 'pasea') && !(est === 'pasea' && this.estado === 'corre')) this.cortar();
      this.estado = est; this.tEstado = 0; if (est === 'dormida') { this.alEvento('dormir'); this.tPropio = this.quieto + mezcla(...AJUSTE.propios.suenos, this.azar()); }
    }

    const mira = this.punteroLocal(base);
    if (this.agarra) {
      base = this.clips.tirar(base, mira, vel, this.t, this.especie);
    } else if (est === 'quieta') base.cabeza.pitch += limita((this.raton.y - (this.y - this.guia.y * e)) / (90 * e), -0.4, 0.5);

    if (this.accion) {
      const A = this.clips.ACCIONES[this.accion.id]; this.accion.t += dt;
      if (this.accion.t >= A.dur) { const id = this.accion.id; this.accion = null; this.cortar(); if (id !== 'picotazo') this.giros = []; }
      else if (this.accion.gira) base = espejo(A.pose(this.accion.t, espejo(base), { mira, especie: this.especie }));
      else base = A.parcial ? A.pose(this.accion.t, base, { mira, especie: this.especie }) : A.pose(this.accion.t, base, { mira, especie: this.especie });
    }
    if (this.mimo > 0.01 && !this.manda()) this.clips.mimar(base, suave(this.mimo), this.t, limita((this.raton.x - this.x) / (30 * e), -1, 1) * Math.sign(Math.cos(this.yaw) || 1), est);
    base.raiz.yaw += this.yaw;
    const f = suave(this.tMezcla / (this.accion?.id === 'picotazo' ? 0.05 : est === 'derrape' ? 0.09 : 0.2));
    this.pose = this.desde && f < 1 ? mezclarPoses(this.desde, base, f) : base;
    return { x: this.x, y: this.y, vx: this.vx, vy: this.vy, pose: this.pose, estado: this.accion?.id ?? est, tranquilo: (est === 'dormida' || est === 'sentada') && !this.accion && !this.mimo };
  }

  /** Posición de la cabeza (local) que deja la punta del pico sobre el puntero. */
  punteroLocal() {
    const e = this.escala, s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    const X = (this.raton.x - this.x) / e, Y = (this.raton.y - this.y) / e;
    const z = Math.abs(s) > 0.3 ? X / s : 30, y = (-Y + z * c * ST) / CT;
    return { z: limita(z - this.S.boca, 10, 42), y: limita(y + 1.5, 6, 66), punto: { z: limita(z, 12, 46), y: limita(y, 2, 60) } };
  }
}
