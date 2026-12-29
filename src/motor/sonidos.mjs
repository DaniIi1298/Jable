// Las voces son grabaciones libres (ver CREDITOS-SONIDOS.md); los golpes y roces se sintetizan al momento.
import { GRABACIONES } from '../sonidos/indice.mjs';

export class Sonidos {
  constructor() { this.activo = false; this.volumen = 0.4; }
  ajustar({ sonido, volumen }) { this.activo = sonido; this.volumen = volumen; if (this.sal) this.sal.gain.value = volumen; }
  get ctx() {
    if (!this.ac) { this.ac = new AudioContext(); this.sal = this.ac.createGain(); this.sal.gain.value = this.volumen; this.sal.connect(this.ac.destination);
      const n = this.ac.sampleRate, b = this.ac.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.ruido = b; }
    return this.ac;
  }
  tono(f0, f1, dur, { en = 0, g = 0.3, tipo = 'sine' } = {}) {
    const a = this.ctx, t = a.currentTime + en, o = a.createOscillator(), v = a.createGain(); o.type = tipo;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + Math.min(0.03, dur / 4)); v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(v).connect(this.sal); o.start(t); o.stop(t + dur + 0.02);
  }
  soplo(f, dur, { en = 0, g = 0.3 } = {}) {
    const a = this.ctx, t = a.currentTime + en, s = a.createBufferSource(), q = a.createBiquadFilter(), v = a.createGain();
    s.buffer = this.ruido; q.type = 'bandpass'; q.Q.value = 0.8; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(f * 0.45, t + dur);
    v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + dur * 0.3); v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(q).connect(v).connect(this.sal); s.start(t); s.stop(t + dur + 0.02);
  }
  /** Voz con vibrato: f es la lista de frecuencias por las que pasa. */
  voz(f, dur, { en = 0, g = 0.35, tipo = 'sawtooth', vib = 0, prof = 0, filtro = 1400 } = {}) {
    const a = this.ctx, t = a.currentTime + en, o = a.createOscillator(), l = a.createOscillator(), lg = a.createGain(), q = a.createBiquadFilter(), v = a.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f[0], t); f.slice(1).forEach((x, i) => o.frequency.linearRampToValueAtTime(x, t + dur * (i + 1) / (f.length - 1)));
    l.frequency.value = vib; lg.gain.value = prof; l.connect(lg).connect(o.frequency); q.type = 'lowpass'; q.frequency.value = filtro;
    v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + Math.min(0.03, dur / 4)); v.gain.setValueAtTime(g, t + dur * 0.6); v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(q).connect(v).connect(this.sal); for (const x of [o, l]) { x.start(t); x.stop(t + dur + 0.02); }
  }
  /** Reproduce la grabación de ese animal para ese momento. Devuelve false si no hay. */
  grabacion(id, especie) {
    const g = GRABACIONES[especie?.base ?? especie?.id]?.[id]; if (!g) return false;
    for (const en of g.en ?? [0]) setTimeout(() => {
      if (!this.activo) return;
      const n = g.a[Math.floor(Math.random() * g.a.length)], a = new Audio(new URL(`../sonidos/${n}.ogg`, import.meta.url).href);
      a.volume = Math.min(1, this.volumen * (g.v ?? 1)); a.preservesPitch = false; a.playbackRate = 0.96 + Math.random() * 0.08; // que no suene siempre idéntica
      a.play().catch((e) => console.error('No se pudo reproducir', n, e.message));
    }, en * 1000);
    return true;
  }
  /** Golpes, juguetes y papelera: iguales para todos. `f`: fuerza, de 0 a 1. */
  objeto(id, f = 0.5) {
    const papel = (n, en) => { for (let i = 0; i < n; i++) this.soplo(2400 + Math.random() * 2200, 0.07, { en: en + i * 0.08, g: 0.16 }); };
    const metal = (g, en = 0) => { for (const [q, d] of [[410, 0.3], [1130, 0.2], [2210, 0.12]]) this.tono(q, q * 0.96, d, { en, g: g * 0.4, tipo: 'triangle' }); this.soplo(1800, 0.09, { en, g }); };
    const s = {
      coger: () => this.tono(330, 760, 0.13, { g: 0.25, tipo: 'triangle' }), posada: () => this.tono(300, 190, 0.1, { g: 0.16 }), lanzada: () => { this.soplo(900, 0.4, { g: 0.4 }); this.tono(420, 1150, 0.4, { g: 0.12 }); },
      golpe: () => { this.tono(190 - f * 60, 55, 0.12 + f * 0.12, { g: 0.3 + f * 0.5 }); this.tono(240, 620 + f * 300, 0.16, { en: 0.03, g: 0.1 + f * 0.14, tipo: 'triangle' }); this.soplo(500, 0.09, { g: 0.2 + f * 0.3 }); },
      'coger-pelota': () => this.tono(500, 820, 0.09, { g: 0.2 }), 'dar-pelota': () => { this.tono(260, 130, 0.09, { g: 0.45 }); this.soplo(1300, 0.05, { g: 0.2 }); }, bote: () => this.tono(330, 150, 0.09, { g: 0.12 + f * 0.35 }),
      menu: () => this.tono(520, 660, 0.06, { g: 0.12 }), papelera: () => metal(0.2), metal: () => metal(0.25 + f * 0.4), tapa: () => metal(0.18),
      'basura-vuela': () => { metal(0.7); this.tono(130, 48, 0.2, { g: 0.7 }); papel(6, 0.05); }, 'basura-aplasta': () => { this.tono(110, 38, 0.3, { g: 0.9 }); metal(0.6); papel(6, 0.05); }, 'basura-vuelca': () => { this.soplo(600, 0.2, { g: 0.3 }); papel(10, 0.2); },
      'basura-escarba': () => { metal(0.35); papel(19, 0.05); }, 'basura-sopla': () => { metal(0.3); for (let i = 0; i < 7; i++) this.soplo(800, 0.15, { en: 0.15 + i * 0.22, g: 0.45 }); papel(12, 0.2); }, 'basura-muerde': () => { metal(0.5); for (let i = 1; i < 8; i++) metal(0.2, i * 0.17); papel(14, 0.1); },
    }[id];
    s?.(); return !!s;
  }
  tocar(id, especie, f) {
    if (!this.activo || this.objeto(id, f)) return;
    if (this.grabacion(id, especie)) return;
    const tipoVoz = especie?.rasgos?.voz;
    if (tipoVoz) {
      const VOCES = {
        shiba: (en = 0) => this.voz([520, 760, 380], 0.13, { en, g: 0.4, filtro: 1900 }),
        cabrito: (en = 0) => this.voz([430, 520, 470, 400], 0.7, { en, g: 0.28, vib: 13, prof: 38, filtro: 1700 }),
        panda: (en = 0) => this.voz([300, 350, 290], 0.4, { en, g: 0.32, vib: 17, prof: 26, filtro: 1000 }),
        rojo: (en = 0) => this.voz([900, 1250, 1050], 0.16, { en, g: 0.2, tipo: 'triangle', vib: 24, prof: 60, filtro: 2600 }),
        rex: (en = 0) => { this.voz([120, 190, 150, 70], 1.15, { en, g: 0.42, vib: 31, prof: 34, filtro: 900 }); this.voz([62, 88, 70, 38], 1.2, { en, g: 0.4, tipo: 'square', vib: 23, prof: 12, filtro: 420 }); this.soplo(620, 1.1, { en, g: 0.3 }); },
      }, voz = VOCES[tipoVoz], pasos = (n, d = 0.12) => { for (let i = 0; i < n; i++) this.tono(150, 70, 0.06, { en: i * d, g: 0.35 }); };
      if (tipoVoz === 'rex') {
        const pum = (en, g) => { this.tono(95, 34, 0.28, { en, g }); this.soplo(260, 0.2, { en, g: g * 0.6 }); };
        const r = {
          picotazo: () => { this.tono(700, 260, 0.05, { en: 0.24, g: 0.4, tipo: 'triangle' }); this.soplo(1100, 0.06, { en: 0.24, g: 0.35 }); }, aletazo: () => this.soplo(480, 0.6, { g: 0.55 }), salto: () => pum(0.56, 0.9),
          despegar: () => { for (let i = 0; i < 4; i++) pum(i * 0.19, 0.5); }, canto: () => voz(0.28), agarrar: () => this.voz([80, 95, 78], 0.5, { g: 0.35, vib: 26, prof: 14, filtro: 420 }),
          cortejo: () => { for (const e of [0.3, 0.9, 1.5]) this.voz([260, 380, 300], 0.18, { en: e, g: 0.2, filtro: 1200 }); this.voz([240, 150], 0.6, { en: 2.4, g: 0.2, filtro: 700 }); }, despertar: () => this.voz([110, 170, 80], 0.8, { en: 0.3, g: 0.25, vib: 18, prof: 10, filtro: 600 }),
        }[id];
        if (r) return r();
      }
      const f = {
        picotazo: () => this.soplo(1500, 0.1, { g: 0.4 }), aletazo: () => { for (let i = 0; i < 7; i++) this.soplo(700, 0.07, { en: i * 0.09, g: 0.35 }); },
        salto: () => { this.tono(240, 480, 0.15, { g: 0.2 }); this.tono(120, 60, 0.1, { en: 0.65, g: 0.4 }); }, despegar: () => pasos(6, 0.09),
        canto: () => { if (tipoVoz === 'cabrito') voz(0.1); else for (const e of tipoVoz === 'panda' ? [0.08, 0.6] : [0.08, 0.34, 0.6]) voz(e); },
        cortejo: () => { for (const e of [0.55, 1.65, 2.75]) voz(e); }, agarrar: () => this.voz([130, 150, 120], 0.35, { g: 0.25, vib: 28, prof: 18, filtro: 700 }), despertar: () => this.voz([420, 620, 300], 0.6, { g: 0.12, tipo: 'triangle' }),
      }[id];
      if (f) return f();
    }
    const alas = (n) => { for (let i = 0; i < n; i++) this.soplo(900, 0.13, { en: i * 0.15, g: 0.5 }); };
    ({
      picotazo: () => { this.tono(1500, 500, 0.05, { g: 0.35, tipo: 'triangle' }); this.soplo(2600, 0.03, { g: 0.3 }); },
      aletazo: () => alas(3), salto: () => { alas(4); this.tono(260, 520, 0.16, { g: 0.2 }); }, despegar: () => alas(5),
      canto: () => { for (const en of [0.12, 0.42, 0.72]) this.tono(210, 150, 0.24, { en, g: 0.5, tipo: 'triangle' }); },
      cortejo: () => { for (let i = 0; i < 6; i++) this.tono(120, 85, 0.2, { en: 0.4 + i * 0.42, g: 0.5, tipo: 'triangle' }); },
      caida: () => { this.tono(900, 170, 0.95, { g: 0.22 }); this.tono(110, 45, 0.25, { en: 1.22, g: 0.8 }); },
      mimo: () => { for (let i = 0; i < 2; i++) this.voz([92, 104, 88], 0.7, { en: i * 0.8, g: 0.16, vib: 24, prof: 16, filtro: 420 }); }, bostezo: () => this.voz([360, 470, 230], 0.9, { en: 0.25, g: 0.07, tipo: 'triangle' }), rascarse: () => { for (let i = 0; i < 7; i++) this.soplo(1500, 0.05, { en: 0.6 + i * 0.19, g: 0.14 }); }, ahuecarse: () => this.soplo(800, 0.8, { en: 0.25, g: 0.2 }),
      rodar: () => this.soplo(420, 0.35, { g: 0.4 }), derrape: () => { this.soplo(1300, 0.42, { g: 0.4 }); this.soplo(520, 0.5, { g: 0.3 }); }, agarrar: () => this.tono(420, 640, 0.09, { g: 0.2, tipo: 'triangle' }),
      dormir: () => this.tono(300, 170, 0.6, { g: 0.12 }), despertar: () => alas(2),
    })[id]?.();
  }
}
