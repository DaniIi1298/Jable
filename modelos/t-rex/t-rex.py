"""T-rex de Jable. python t-rex.py"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from comun import *
nuevo(dict(piel='#6f9a4f', rayas='#43683a', vientre='#f0e3b4', garras='#f7efdc', dientes='#fffdf4', ojo='#1a1a12', iris='#f4b52e', borde='#1f2a1a'))
P1 = ((.21, .05, .66), (.235, .18, .30), (.235, .04, .085)); BR = ((.235, -.24, .86), (.305, -.31, .74), (.27, -.47, .755))
COLA = ((0, .36, .72), (0, .70, .62), (0, 1.02, .66), (0, 1.30, .84), (0, 1.50, 1.08)); CT = curva(COLA, 16); RT = np.interp(np.linspace(0, 1, 17), [0, .25, .5, .75, 1], [.25, .175, .115, .068, .022])
CB = V(0, -.42, 1.42)
def cuerpo(p):
    q = espejo(p)
    d = bola(q, (0, .10, .79), (.31, .40, .33)); d = une(d, bola(q, (0, -.13, .86), (.275, .24, .28)), .12)
    d = une(d, tubo(q, (0, -.14, .98), (0, -.36, 1.34), .25, .225), .12); d = une(d, tubos(q, CT, RT), .10)
    d = une(d, bola(q, (.205, .04, .60), (.145, .215, .235)), .05); d = une(d, tubos(q, P1, (.13, .098, .085)), .05)
    d = une(d, bola(q, (.235, -.05, .075), (.115, .185, .075)), .05); return np.maximum(d, .02 - p[..., 2])
def cabeza(p):
    q = espejo(p) - CB
    d = bola(q, (0, .03, .05), (.375, .35, .325)); d = une(d, bola(q, (0, -.36, -.05), (.265, .32, .165)), .13); d = une(d, bola(q, (.17, -.12, .22), (.13, .12, .10)), .07); return une(d, bola(q, (.09, -.60, .055), (.06, .06, .04)), .05)
def mandibula(p): q = espejo(p) - CB; return bola(q, (0, -.30, -.205), (.225, .315, .085))
def lomo(v): # avance por la espalda y altura sobre el eje, para las rayas
    e = np.full(len(v), 9.); r = np.zeros(len(v)); h = np.zeros(len(v)); L = 0
    for i in range(16):
        a, d = CT[i], CT[i + 1] - CT[i]; l = np.linalg.norm(d); t = np.clip(((v - a) @ d) / l / l, 0, 1); q = v - a - t[:, None] * d; x = np.linalg.norm(q, axis=1); m = x < e; e[m] = x[m]; r[m] = L + t[m] * l; h[m] = (q[m] @ np.cross(V(1, 0, 0), d / l)) / np.maximum(x[m], 1e-6); L += l
    m = v[:, 1] < .36; r[m] = v[m, 1] - .36; h[m] = np.clip((v[m, 2] - .80) / .30, -1, 1); return r, h
def rayas(v):
    r, h = lomo(v); w = r % .21 - .105; return np.where((r > 1.28) | (v[:, 1] < -.12), 1, np.maximum(abs(w) - .042 * np.clip(1.3 - .9 * abs(1 - h), 0, 1), .40 - h))
def panza(v): r, h = lomo(v); return np.where(r > 1.15, 1, np.where(v[:, 1] > .36, h + .72, np.linalg.norm((v - V(0, -.40, .66)) / V(.88, 1.7, 1.75), axis=1) - .235))
v, c = malla_de(cuerpo, (-.45, -.75, .0), (.45, 1.62, 1.7), 3000, zona=lambda v: (v[:, 1] > -.15) & (v[:, 2] > .55), largo=.085)
v, T = pinta(v, c, 'piel', [('vientre', panza), ('rayas', rayas)]); objeto('Cuerpo', v, T)
v, c = malla_de(cabeza, (-.5, -1.2, 1.0), (.5, .05, 1.9), 1700)
def r_cab(v): q = lado(v) - CB; return np.where(q[:, 1] < -.10, 1, np.maximum(abs((q[:, 1] + .10) % .17 - .085) - .034, .24 - q[:, 2]))
v, T = pinta(v, c, 'piel', [('rayas', r_cab), ('garganta', lambda v: np.maximum(np.linalg.norm(((v - CB) - V(0, -.36, 0)) * V(1, 1, 0) / V(.215, .265, 1), axis=1) - 1, (v[:, 2] - CB[2] + .15) * 5) * .2)]); objeto('Cabeza', v, T)
ojos(cabeza, .235, CB[2] + .10, .082, .104, (.95, 1, .5), .045)
v, c = malla_de(mandibula, (-.3, -1.15, 1.05), (.3, -.35, 1.4), 420); pieza('Mandibula', (v, c), 'vientre')
pieza('MandibulaDentro', esfera(CB + V(0, -.32, -.150), (.185, .265, .040), np.eye(3), 16, 6), 'garganta', 0); pieza('MandibulaLengua', esfera(CB + V(0, -.36, -.128), (.095, .19, .035), np.eye(3), 12, 6), 'lengua', 0)
dv, dc = [], []
for i, a in enumerate(np.linspace(-1.35, 1.35, 13)):
    p = CB + V(.25 * math.sin(a), -.36 - .305 * math.cos(a), -.125); l = .062 if i % 2 else .048; k = len(dv); b = [p + .024 * (math.cos(t) * V(math.cos(a), math.sin(a), 0)) + .013 * math.sin(t) * V(math.sin(a), -math.cos(a), 0) for t in np.arange(5) * 2 * math.pi / 5]
    dv += b + [p + V(0, 0, -l)]; dc += [(k + (j + 1) % 5, k + j, k + 5) for j in range(5)]
pieza('Dientes', (np.array(dv), dc), 'dientes', .005)
for s, L in ((1, 'L'), (-1, 'R')):
    for x in (.085,):
        q, n = sobre(cabeza, s * x, CB[2] + .03); pieza(f'Narina.{L}', esfera(q - n * .004, (.020, .013, .008), marco(n), 10, 4), 'borde', 0)
    m = lambda q: V(s * q[0], q[1], q[2]); a, b, c0 = map(m, BR); curvo([a, 2 * b - (a + c0) / 2, c0], [.075, .056, .044], 'piel', f'Brazo.{L}', n=8, pasos=7)
    for d in (-.028, .028): curvo([c0 + V(d, -.01, 0), c0 + V(d * 1.4, -.055, .0), c0 + V(d * 1.5, -.085, -.03)], [.022, .017, .003], 'garras', f'Garra{d > 0}.{L}', n=5, pasos=3, borde=.007)
    for d in (-.42, 0, .42): f = m((.235, -.05, .055)); g = V(math.sin(d), -math.cos(d), 0); curvo([f + g * .13, f + g * .185 + V(0, 0, .01), f + g * .235 + V(0, 0, -.025)], [.036, .030, .005], 'garras', f'Uña{d}.{L}', n=6, pasos=3, borde=.009)
H = {'cuerpo': ((0, .10, .80), (0, -.13, .86), None), 'cuello': ((0, -.14, .98), (0, -.38, 1.30), 'cuerpo'), 'cabeza': (tuple(CB), tuple(CB + V(0, 0, .3)), 'cuello'), 'mandibula': (tuple(CB + V(0, -.02, -.17)), tuple(CB + V(0, -.5, -.21)), 'cabeza')}
for i in range(4): H[f'cola{i + 1}'] = (COLA[i], COLA[i + 1], f'cola{i}' if i else 'cuerpo')
for s, L in ((1, 'L'), (-1, 'R')):
    m = lambda q: (s * q[0], q[1], q[2]); a, b, c0 = map(m, P1); q = JUNTAS['ojo.' + L]; H[f'ojo.{L}'] = (tuple(q), tuple(q + V(0, -.08, 0)), 'cabeza')
    H[f'pata1.{L}'] = (a, b, 'cuerpo'); H[f'pata2.{L}'] = (b, c0, f'pata1.{L}'); H[f'pata3.{L}'] = (c0, (c0[0], c0[1] - .20, c0[2]), f'pata2.{L}')
    a, b, c0 = map(m, BR); H[f'brazo1.{L}'] = (a, b, 'cuerpo'); H[f'brazo2.{L}'] = (b, c0, f'brazo1.{L}')
def peso_brazo(L):
    def f(v): a, b = V(*H[f'brazo1.{L}'][0]), V(*H[f'brazo2.{L}'][0]); k = paso(((v - a) @ (b - a)) / ((b - a) @ (b - a)), .7, 1.3); return {f'brazo1.{L}': 1 - k, f'brazo2.{L}': k}
    return f
def sigue(n):
    L = n[-1]; return f'ojo.{L}' if n.startswith(('Ojo', 'Brillo')) else 'mandibula' if n.startswith('Mandibula') else f'brazo2.{L}' if n.startswith('Garra') else f'pata3.{L}' if n.startswith('Uña') else 'cabeza'
enlazar(H, {'Cuerpo': lambda v: pesos_cuerpo(v, H, (('pata', .74, .46, .17, .30),), .0, .30, (-.05, .5)), 'Brazo.L': peso_brazo('L'), 'Brazo.R': peso_brazo('R')}, sigue, adelante=.0); guardar('t-rex')
