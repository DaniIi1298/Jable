// Decide qué hace la mascota a partir del ratón. Trabaja en píxeles de escritorio y no
// depende de Electron: se puede probar con Node.
import { mezclarPoses, limita, mezcla, suave, anguloCorto, espejo } from './pose.mjs';
import { esqueleto } from './esqueletos.mjs';
import { INCLINACION } from './rig.mjs';
import { Libre } from './fisica.mjs';
import { Cosas } from './cosas.mjs';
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
  coger: { espera: 0.13, px: 5, rueda: 1.5 }, // `rueda`: segundos que deja pasar todo al usar la rueda, para que se pueda bajar por la página; segundos con el clic pulsado, o px arrastrados, para cogerla
  juego: { golpes: [6, 11], dura: 28, pausa: 0.75 }, // golpes a la pelota antes de cansarse, segundos como mucho, y pausa entre golpes
};

export const GESTOS = ['clic', 'clicDerecho', 'clicCentral', 'arrastre', 'rueda', 'volumen', 'sacudidaSuave', 'sacudidaFuerte', 'carga', 'dormir', 'iniciativa', 'caricias', 'agarrar', 'menu', 'papelera'];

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
    this.cosas = new Cosas(azar); this.monitores = null;
    // Lo que la aparta del ratón: `libre` (en la mano o por los aires), `escena` (la papelera), `juego` (la pelota), `siesta` y `menu`
    this.libre = this.presa = this.escena = this.juego = this.meta = null; this.siesta = this.menu = this.pideMenu = false; this.tRueda = -9;
  }
  /** Cambia de animal. Cada cuerpo tiene sus poses, así que no se mezclan entre sí. */
  poner(especie) {
    const S = esqueleto(especie); this.especie = especie; this.guia = S.guia(especie);
    if (S !== this.S) { this.S = S; this.clips = S.clips; this.pose = S.clips.reposo(); this.desde = null; this.accion = null; this.dejarEscena(); }
  }
  puede(g) { return this.permitidos[g] !== false; }
  /** Está a lo suyo: los clics y gestos hechos lejos de ella no la distraen. */
  get ausente() { return !!(this.libre || this.escena || this.juego || this.siesta); }
  /** ¿Debe quedarse la app con los clics? Solo con el ratón encima de la mascota o de la pelota. */
  get atrapa() { return this.enMano || !!(this.x !== null && this.t - this.tRueda > AJUSTE.coger.rueda && (this.puede('agarrar') || this.puede('menu')) && (this.sobrePelota() || this.sobre())); }
  sobrePelota() { return this.cosas.sobrePelota(this.raton.x, this.raton.y); }
  /** ¿Hay algo cogido con el ratón, o a punto de cogerse? */
  get enMano() { return !!(this.presa || this.pideMenu || this.libre?.mano || this.cosas.pelota?.mano); }
  /** ¿Pasa algo que haya que dibujar sin pausas? */
  get ajetreo() { return !!(this.enMano || this.libre || this.escena || this.juego || this.cosas.vivo); }
  /** ¿Está el ratón encima de su cuerpo, con intención de tocarla? */
  sobre() {
    const r = this.raton; if (this.libre) return Math.hypot(r.x - this.libre.x, r.y - this.libre.y) < this.libre.r * 1.5;
    if (this.ausente) return this.lejania(r) < 0.85;
    return this.encima || (this.menu && this.lejania(r) < 1);
  }
  /** Distancia de un punto a su cuerpo: menos de 1 es que lo toca. */
  lejania(r) { const e = this.escala, alto = this.especie?.cuerpo === 'ave' ? 62 : 46; return Math.hypot((r.x - this.x) / (this.guia.x * e), (r.y - this.y + (this.altura + alto * 0.48) * e) / (alto * 0.62 * e)); }
  /** Monitor de un punto: { x, y, w, h, suelo }. */
  monitor(x, y) { const M = this.monitores ?? [this.limites ?? { x: -1e5, y: -1e5, w: 2e5, h: 2e5 }], L = M.find((m) => x >= m.x && x < m.x + m.w && y >= m.y && y <= m.y + m.h) ?? this.limites ?? M[0]; return { ...L, suelo: L.suelo ?? L.y + L.h - 5 }; }
  /** Si desaparece el monitor donde estaba jugando, lo deja y vuelve. */
  revisarMonitores() {
    const hay = (L) => !L || !this.monitores || this.monitores.some((m) => m.x === L.x && m.y === L.y && m.w === L.w && m.h === L.h);
    if (!hay(this.libre?.L) || !hay(this.escena?.L)) { this.libre = null; this.dejarEscena(); } if (!hay(this.cosas.pelota?.L)) { this.cosas.guardarPelota(); this.juego = null; } if (!hay(this.cosas.cubo?.L)) this.cosas.cubo = null;
  }

  // ---- entradas ----
  mover(x, y) {
    const dx = x - this.raton.x, dy = y - this.raton.y;
    if (this.x === null) { this.raton = { x, y }; this.colocar(); return; }
    if (!dx && !dy) return;
    this.raton = { x, y };
    if (this.presa && Math.hypot(x - this.presa.x, y - this.presa.y) > AJUSTE.coger.px) this.coger();
    if (this.libre) return;
    if (Math.hypot(x - (this.ancla?.x ?? x), y - (this.ancla?.y ?? y)) > AJUSTE.despertarPx || !this.ancla) {
      this.ancla = { x, y };
      if (this.estado === 'dormida' && !this.accion && !this.siesta) this.lanzar('despertar');
      if (this.accion?.propia && !this.encima) { this.accion = null; this.cortar(); }
      if (!this.encima) this.quieto = 0;
    }
    if (this.boton) { if (!this.agarra && Math.hypot(x - this.boton.x, y - this.boton.y) > 7 && this.puede('arrastre')) { this.agarra = true; this.accion = null; this.alEvento('agarrar'); } }
    else if (this.mimo > 0.3) { this.giros = []; this.trazo = null; } // acariciar no es sacudir
    else this.detectarSacudida(dx);
  }
  colocar() { const o = this.destino(); this.x = o.x; this.y = o.y; this.ancla = { ...this.raton }; }
  pulsar(n) {
    if (this.x === null) return;
    if (n === 2 && this.puede('menu') && this.sobrePelota()) { this.pideMenu = true; return; } // la pelota también abre el menú: es más fácil de pillar que la mascota jugando
    if (n === 1 && this.puede('agarrar') && this.sobrePelota()) { this.cosas.cogerPelota(); this.juego = null; this.siesta = false; this.alEvento('coger-pelota'); return; }
    if (this.sobre()) {
      if (n === 1 && this.puede('agarrar')) { this.presa = { ...this.raton, t: 0 }; this.quieto = 0; return; }
      if (n === 2 && this.puede('menu')) { this.pideMenu = true; return; }
    }
    if (this.ausente) return;
    this.clic(n);
  }
  clic(n) {
    this.quieto = 0; this.encima = false; this.tSinMimos = this.t;
    if (n === 1) { this.boton = { ...this.raton }; if (this.puede('clic')) this.lanzar('picotazo'); }
    else if (n === 2 && this.puede('clicDerecho')) this.lanzar('aletazo');
    else if (n === 3 && this.puede('clicCentral')) this.lanzar('salto');
  }
  soltar(n) {
    if (n === 2 && this.pideMenu) { this.pideMenu = false; if (this.sobre() || this.sobrePelota()) this.alEvento('menu'); }
    if (n === 1 && this.cosas.pelota?.mano) { this.cosas.soltarPelota(); this.empezarJuego(); return; }
    if (n === 1 && this.presa) { this.presa = null; if (this.siesta) this.despertar(); else if (!this.ausente) { this.clic(1); this.boton = null; } return; } // un toque corto, sin llegar a cogerla
    if (n === 1 && this.libre?.mano) { const lejos = this.libre.soltar(); this.alEvento(lejos ? 'lanzada' : 'posada'); return; }
    if (n === 1) { this.boton = null; if (this.agarra) { this.agarra = false; this.giros = []; this.trazo = null; } }
  }
  /** La coge del cogote. */
  coger() {
    this.presa = null; this.dejarEscena(); this.juego = null; this.siesta = false; const e = this.escala, B = this.S.bulto(this.especie), r = this.raton;
    if (!this.libre) { const L = this.monitor(r.x, r.y); this.libre = new Libre({ x: this.x, y: this.y - (B.centro + this.altura) * e, r: B.r * e, alto: B.centro * e, e, L, azar: this.azar }); }
    const l = this.libre; l.llevar(r.x, r.y); l.hist = []; l.fin = false; l.pasa('colgar'); l.vest = 5; this.boton = null; this.accion = null; this.agarra = this.encima = this.andando = this.volando = false; this.altura = 0; this.mimo = 0; this.derrape = null; this.giros = []; this.trazo = null; this.cortar(); this.alEvento('coger');
  }
  // ---- opciones del menú ----
  /** Hace lo elegido en el menú (src/menu/opciones.mjs); null si se cerró sin elegir. */
  elegir(id) {
    if (this.menu) { this.menu = false; this.quieto = 0; this.ancla = { ...this.raton }; } if (this.x === null) return;
    ({ pelota: () => this.pelota(), siesta: () => (this.siesta ? this.despertar() : this.dormir()), gracia: () => this.pedir('cortejo'), canto: () => this.pedir('canto') })[id]?.();
  }
  pedir(id) { this.siesta = false; this.juego = null; this.quieto = 0; if (this.accion?.propia) this.accion = null; this.lanzar(id); }
  /** Saca la pelota, o la guarda si ya estaba. */
  pelota() {
    if (this.cosas.pelota) { this.cosas.guardarPelota(); this.juego = null; return; }
    const r = this.raton, L = this.monitor(r.x, r.y); this.siesta = false; this.cosas.sacarPelota(limita(r.x, L.x + 30, L.x + L.w - 30), Math.min(r.y, L.suelo - 60), this.escala, L); this.alEvento('coger-pelota'); this.empezarJuego();
  }
  empezarJuego() { if (this.escena || !this.cosas.pelota) return; this.siesta = false; this.juego = { t: 0, n: 0, max: Math.round(mezcla(...AJUSTE.juego.golpes, this.azar())), tGolpe: -9, da: null }; }
  dormir() { this.juego = null; this.dejarEscena(); if (this.libre) return; this.accion = null; this.cortar(); this.siesta = true; this.andando = this.volando = false; }
  despertar() { if (!this.siesta) return; this.siesta = false; this.quieto = 0; this.accion = null; this.lanzar('despertar'); }

  // ---- la papelera ----
  /** Va a vaciar la papelera que hay en (x, y), el centro de su base. `casa`: si es el icono del escritorio (ver Cosas.ponerCubo). Devuelve false si ahora no puede. */
  vaciar(x, y, casa = null) {
    if (this.x === null || this.libre || this.escena || this.presa) return false;
    const e = this.escala, L = this.monitor(x, y), ops = this.clips.BASURA(this.especie), id = ops[Math.min(ops.length - 1, Math.floor(this.azar() * ops.length))], A = this.clips.ACCIONES[id];
    x = limita(x, L.x + 18 * e, L.x + L.w - 18 * e); y = limita(y, L.y + (this.especie?.cuerpo === 'ave' ? 70 : 54) * e, L.y + L.h - 5); // que le quepa la cabeza
    // Se pone del lado por el que viene, si cabe
    const lejos = casa ? (A.lejos - 12) * e + 12 * casa.e : A.lejos * e; // al icono se acerca según lo que mida
    const cabe = (s) => { const q = x + s * (lejos + 34 * e); return q > L.x && q < L.x + L.w; }; let s = this.x >= x ? 1 : -1; if (!cabe(s)) s = -s;
    this.juego = null; this.siesta = false; this.accion = null; this.boton = null; this.agarra = this.encima = false; this.quieto = 0; this.cortar();
    this.cosas.ponerCubo(x, y, e, L, casa); this.escena = { id, A, s, L, lejos, x: x + s * lejos, y, fase: 'ir', t: 0, dado: false }; this.alEvento('papelera'); return true;
  }
  dejarEscena() { if (!this.escena) return; this.escena = null; this.meta = null; if (this.accion?.escena) { this.accion = null; this.cortar(); } const c = this.cosas.cubo; if (c && !c.efecto) c.adios ??= c.t; if (c) c.boca = null; }
  pasoEscena(dt) {
    const E = this.escena, A = E.A, e = this.escala; E.t += dt; this.quieto = 0; const pasa = (f) => { E.fase = f; E.t = 0; };
    const giro = (A.espaldas ? E.s : -E.s) * 1.3; this.meta = { x: E.x, y: E.y, yaw: giro };
    if (E.fase === 'ir') { if (Math.hypot(this.x - E.x, this.y - E.y) < 7 && !this.volando && this.altura < 2 || E.t > 5) pasa('gira'); }
    else if (E.fase === 'gira') { this.meta = { x: this.x, y: this.y, yaw: giro }; if (E.t > 0.3) { this.yaw = giro; this.cortar(); this.accion = { id: E.id, t: 0, escena: true }; pasa('accion'); this.alEvento(E.id); } }
    else if (E.fase === 'accion') {
      this.meta = { x: this.x, y: this.y, yaw: giro }; const t = this.accion?.escena ? this.accion.t : 99, c = this.cosas.cubo;
      if (!E.dado && t >= A.golpe && c) { E.dado = true; this.cosas.golpear(A.efecto, -E.s); this.alEvento('basura-' + A.efecto); }
      // En la boca del T-rex, la papelera sigue a la cabeza
      if (A.suelta && c && E.dado && t < 90) { const q = suave((t - A.golpe) / 0.35), z = Math.sin((t - 1.2) * 19) * limita((t - 1.2) * 5, 0, 1); if (t < A.suelta) c.boca = { x: mezcla(E.x - E.s * E.lejos, this.x + this.avance() - E.s * (this.guia.x + 5 + z * 4) * e, q), h: q * (this.guia.y * 0.62 + Math.abs(z) * 3) * e, ang: z * 0.5 - E.s * q * 0.35 }; else if (c.boca) c.boca.fin = true; }
      if (t > 90) { pasa('fin'); }
    } else if (E.t > 0.25) { this.escena = null; this.meta = null; this.tSacudida = this.t; }
  }
  /** Cuánto se adelanta por la animación, en px. */
  avance() { const a = this.accion; return a?.escena ? -(this.escena?.s ?? 0) * (this.escena?.A.mueve?.(a.t) ?? 0) * (this.escena?.A.efecto === 'aplasta' ? this.escena.lejos / this.escena.A.lejos : this.escala) : 0; }

  // ---- la pelota ----
  pasoJuego(dt) {
    const J = this.juego, b = this.cosas.pelota, Q = AJUSTE.juego, e = this.escala; if (!b || b.mano) { this.juego = null; return; }
    J.t += dt; this.quieto = 0; const L = b.L, lejos = this.guia.x * e * 0.86 + b.r, y = L.suelo;
    let s = this.x >= b.x ? 1 : -1; // de qué lado se pone; la pelota sale hacia el otro
    const pared = (l) => (l > 0 ? b.x - L.x : L.x + L.w - b.x) < 60 * e, sitio = (l) => (l > 0 ? L.x + L.w - b.x : b.x - L.x) > lejos + 14 * e; if ((pared(s) || !sitio(s)) && sitio(-s)) s = -s;
    this.meta = { x: b.x + s * lejos, y, yaw: -s * this.S.giro };
    if (J.da) { J.da.t -= dt; if (J.da.t <= 0) { const d = J.da.d, a = this.azar; this.cosas.empujar(d * mezcla(260, 900, a()) * Math.sqrt(e), -mezcla(480, 1150, a()) * Math.sqrt(e)); this.alEvento('dar-pelota'); J.da = null; J.n++; } return; }
    if (J.n >= J.max || J.t > Q.dura) { if (J.t - J.tGolpe > 1.3) this.juego = null; return; }
    const alto = L.suelo - b.y; if (J.t - J.tGolpe > Q.pausa && alto < 44 * e && Math.abs(Math.abs(this.x - b.x) - lejos) < 17 * e && Math.abs(this.y - y) < 12 * e && !this.volando) { J.tGolpe = J.t; this.accion = null; this.yaw = -s * this.S.giro; this.lanzar('picotazo', true); J.da = { t: 0.15, d: -s }; }
  }

  pasoLibre(dt) {
    const l = this.libre, r = this.raton, B = this.S.bulto(this.especie), e = this.escala; if (l.mano) { l.L = this.monitor(r.x, r.y); l.llevar(r.x, r.y); }
    l.r = B.r * e; l.alto = B.centro * e; l.e = e; l.paso(dt); this.quieto = 0;
    for (const g of l.golpes) this.alEvento('golpe', g.f);
    const est = l.mano ? 'colgada' : l.modo === 'tumbada' && l.aturdida ? 'mareada' : l.modo === 'levanta' || l.suave || l.modo === 'tumbada' ? 'quieta' : 'lanzada', antes = this.estado;
    if (est !== antes) { this.cortar(); this.estado = est; this.tEstado = 0; }
    const brio = limita((Math.hypot(l.vx, l.vy) - 60) / 1100 + Math.abs(l.va) / 22, 0, 1); this.brio = (this.brio ?? 0) + (brio - (this.brio ?? 0)) * (1 - Math.exp(-dt * (brio > (this.brio ?? 0) ? 14 : 3)));
    const base = est === 'quieta' ? this.clips.quieta(this.t) : this.clips[est](est === 'mareada' ? this.tEstado : this.t, { v: this.brio, va: l.va }, this.especie);
    // Mira hacia fuera de la pantalla, algo girada hacia donde va
    const hacia = est === 'quieta' ? -this.lado * this.S.giro : limita(l.vx / 1500, -0.7, 0.7) || -this.lado * 0.3; if (est !== 'mareada') this.yaw = anguloCorto(this.yaw + anguloCorto(hacia - this.yaw) * (1 - Math.exp(-dt * 9)));
    base.raiz.yaw += this.yaw; const f = suave(this.tMezcla / 0.16); const pose = this.desde && f < 1 ? mezclarPoses(this.desde, base, f) : base; this.pose = pose;
    this.x = l.x; this.y = l.y + l.alto; this.vx = l.vx; this.vy = l.vy; const alto = l.suelo - l.alto - l.y;
    const d = { x: this.x, y: this.y, vx: 0, vy: 0, pose: { ...pose, sombra: { n: l.mano ? 0 : limita(1 - alto / (70 * e), 0, 1) * (l.modo === 'aire' && !l.suave ? 0.5 : 1) }, libre: l.forma(B.centro) }, estado: est, golpes: l.golpes, tranquilo: false };
    if (l.fin) { const fuerte = l.aturdida; this.libre = null; this.vx = this.vy = 0; this.cortar(); this.estado = 'quieta'; this.tEstado = 0; this.tSinMimos = this.t; this.ancla = { ...r }; if (fuerte) this.lanzar('aletazo'); }
    return d;
  }
  rueda(dir) {
    if (!this.enMano) this.tRueda = this.t;
    if (this.ausente || this.menu) return;
    this.quieto = 0; if (!this.puede('rueda') || this.manda()) return;
    if (this.t - this.tRueda > 0.5) { this.angulo = 0; this.vAngulo = 0; this.alEvento('rodar'); }
    this.tRueda = this.t; this.vAngulo = limita(this.vAngulo + dir * 7, -20, 20);
  }
  volumen() { this.quieto = 0; if (this.puede('volumen') && this.accion?.id !== 'canto') this.lanzar('canto'); }
  lanzar(id, propio = false) {
    if (!this.clips.ACCIONES[id] || (this.ausente && !propio)) return false;
    if (this.accion && !this.clips.ACCIONES[this.accion.id].parcial && this.accion.id !== 'despertar' && !this.accion.propia) return false;
    if (this.t - this.tRueda < 0.35 && id !== 'caida') return false;
    this.cortar(); this.accion = { id, t: 0 }; this.quieto = 0; this.alEvento(id); return true;
  }
  /** Gesto por iniciativa propia, según esté de pie o sentada. No repite el último. */
  gestoPropio(cabe = 99) {
    const G = (this.estado === 'dormida' ? ['sonar'] : this.clips.PROPIOS?.(this.especie, this.estado === 'sentada'))?.filter((g) => this.clips.ACCIONES[g].dur <= cabe); if (!G?.length || this.accion || this.libre || this.escena || this.derrape || this.volando || this.boton) return false;
    const l = G.filter((g) => g !== this.ultimoPropio), id = l[Math.floor(this.azar() * l.length)] ?? G[0];
    this.ultimoPropio = id; this.cortar(); this.accion = { id, t: 0, propia: true, gira: Math.sin(this.yaw) > 0 }; // `gira`: usa la pata que queda de cara a quien mira
    this.alEvento(id); return true;
  }
  /** Caricias: el ratón entra despacio en su cuerpo y se mueve por encima. Mientras dura, no se aparta. */
  notarMimos(dt) {
    const M = AJUSTE.mimo, e = this.escala, mano = ['caricias', 'agarrar', 'menu'].some((g) => this.puede(g)), r = this.raton, a = this.antes ?? r, paso = Math.hypot(r.x - a.x, r.y - a.y); this.antes = { ...r };
    this.velRaton += (paso / Math.max(dt, 0.004) - this.velRaton) * (1 - Math.exp(-dt * 14));
    const d = this.lejania(r);
    // Si se le acerca una mano despacio, la espera en vez de apartarse
    if (d < (this.dMano ?? 9) - 0.002 && d < 1.6 && this.velRaton < M.vel) this.tMano = this.t; this.dMano = d;
    const calma = !this.andando && !this.volando && !this.boton && !this.derrape && (!this.manda() || this.accion.propia) && this.t - this.tRueda > 0.6 && this.t - this.tSinMimos > 1.2;
    this.acecha = mano && calma && this.t - this.tMano < 0.2;
    if (!mano || !calma) this.encima = false;
    else if (this.presa || this.menu) this.tRoce = this.t;
    else if (!this.encima) { if (d < M.dentro && this.velRaton < M.vel) { this.encima = true; this.roce = 0; this.tRoce = this.t; } }
    // Si el ratón se queda parado encima, se aparta: a lo mejor quieres ver lo que hay debajo
    else if (d > M.fuera || this.velRaton > M.vel * 1.6 || this.t - this.tRoce > M.espera) { this.encima = false; this.tSinMimos = this.t - (d > M.fuera ? 1.2 : 0); }
    if (this.encima && paso > 0.3) { this.roce += paso; this.tRoce = this.t; }
    const gusta = this.puede('caricias') && !this.presa && this.encima && this.roce > M.roce * e && this.velRaton < M.vel * 1.25, antes = this.mimo; this.mimo = limita(this.mimo + (gusta ? dt * 3 : -dt * 1.8), 0, 1);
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
    if (this.meta) return { x: this.meta.x, y: this.meta.y };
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
    if (this.presa && (this.presa.t += dt) > AJUSTE.coger.espera) this.coger();
    this.cosas.medirPelota(this.escala); for (const [id, f] of this.cosas.paso(dt, this.raton)) this.alEvento(id, f);
    const cosas = this.cosas.lista();
    if (this.libre) return { ...this.pasoLibre(dt), cosas };
    this.notarMimos(dt); this.meta = null;
    if (this.escena) this.pasoEscena(dt); else if (this.juego) this.pasoJuego(dt);
    if (this.siesta) this.quieto = Math.max(this.quieto, AJUSTE.dormirTras + 1);
    if (!this.meta && (this.siesta || this.menu || this.presa)) { this.meta = { x: this.x, y: this.y }; if (!this.siesta) this.quieto = 0; }
    const e = this.escala, rodando = this.t - this.tRueda < 0.45;
    if (!this.agarra && this.andando && !this.meta) { const d = this.raton.x - this.x; if (Math.abs(d) > 45 * e) this.lado = d > 0 ? -1 : 1; }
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
    const hacia = this.derrape ? Math.atan2(dx, dy / ST) : mov ? Math.atan2(this.vx, this.vy / ST) : this.meta?.yaw ?? -this.lado * this.S.giro;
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
    } else if (this.ocupado && !this.ausente && this.puede('carga') && (this.tCarga += dt) < AJUSTE.cargaMax) { est = 'carga'; base = this.clips.carga(this.t, this.especie); this.quieto = 0; }
    else if (this.quieto > AJUSTE.dormirTras && (this.puede('dormir') || this.siesta) && !this.boton && !(acaba && this.estado !== 'dormida')) { est = 'dormida'; base = this.clips.dormida(this.t, this.especie); }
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
    } else if (est === 'quieta' && !this.meta?.yaw) base.cabeza.pitch += limita((this.raton.y - (this.y - this.guia.y * e)) / (90 * e), -0.4, 0.5);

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
    return { cosas, x: this.x + this.avance(), y: this.y, vx: this.vx, vy: this.vy, pose: this.pose, estado: this.accion?.id ?? est, tranquilo: (est === 'dormida' || est === 'sentada') && !this.accion && !this.mimo };
  }

  /** Posición de la cabeza (local) que deja la punta del pico sobre el puntero. */
  punteroLocal() {
    const e = this.escala, s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    const b = this.juego && this.cosas.pelota, r = b ? { x: b.x, y: b.y } : this.raton, X = (r.x - this.x) / e, Y = (r.y - this.y) / e;
    const z = Math.abs(s) > 0.3 ? X / s : 30, y = (-Y + z * c * ST) / CT;
    return { z: limita(z - this.S.boca, 10, 42), y: limita(y + 1.5, 6, 66), punto: { z: limita(z, 12, 46), y: limita(y, 2, 60) } };
  }
}
