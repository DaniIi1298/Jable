"""Hubara canaria de Jable. python hubara.py
Las medidas van en unidades de la app (alto en y, avance en z) y se pasan a Blender con U()."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from comun import *
S = 23.0
def U(x, y, z): return V(x / S, -z / S, y / S)
nuevo(dict(lomo='#cfa772', motas='#6e4c2e', ala='#c1935c', vientre='#fbf4e6', cuello='#dcc7a4', banda='#2a2220', cabeza='#d6b283', pico='#5d5a52', patas='#a9a35a', ojo='#1d1512', iris='#f2c230', galas='#ffffff', puntas='#2a2220', borde='#2b1c14'))
def bezier(bc, nuca, c1, c2, n): return [((1 - t) ** 3) * bc + 3 * (1 - t) ** 2 * t * c1 + 3 * (1 - t) * t * t * c2 + t ** 3 * nuca for t in np.linspace(0, 1, n + 1)]
CN = [U(0, *q) for q in bezier(V(35.5, 12), V(59.4, 18.9), V(42.9, 18), V(50.4, 16.5), 12)]; RN = [(5.6 - 2.5 * (i / 12) ** .6) / S for i in range(13)]
CB = U(0, 61, 21)
def cuerpo(p):
    q = espejo(p)
    d = bola(q, U(0, 33.2, -1), (9.2 / S, 16 / S, 8 / S)); d = une(d, bola(q, U(0, 32.6, 9.5), (7.8 / S, 8 / S, 7.8 / S)), .1); d = une(d, bola(q, U(5, 28.5, .5), (4 / S, 5.5 / S, 4.5 / S)), .08)
    return une(d, tubos(q, CN, RN), .10)
def cabeza(p):
    q = espejo(p) - CB; d = bola(q, (0, .01, .02), (.255, .29, .245)); return une(d, bola(q, (.12, -.09, -.05), (.14, .15, .13)), .08)
def app(v): return np.stack([v[:, 0] * S, v[:, 2] * S, -v[:, 1] * S], 1)
def moteado(u, w, k=1): fila = np.floor(w / 2.9); a = (u + 1.75 * (fila % 2)) % 3.5 - 1.75; b = w - (fila + .5) * 2.9; return (np.hypot(a / 1.05, (b + .28 * a * a) / .62) - 1) * .02 * k
def cuello_t(v):
    e = np.full(len(v), 9.); r = np.zeros(len(v))
    for i in range(12): a, d = CN[i], CN[i + 1] - CN[i]; t = np.clip(((v - a) @ d) / (d @ d), 0, 1); x = np.linalg.norm(v - a - t[:, None] * d, axis=1); m = x < e; e[m] = x[m]; r[m] = (i + t[m]) / 12
    return r, e
def bandas(v): t, _ = cuello_t(v); a = app(v); r = np.interp(t, np.linspace(0, 1, 13), RN) * S; return np.where((t < .16) | (t > .985), 1, (.70 - abs(a[:, 0]) / r + .10 * np.clip(.35 - t, 0, 1)) * .1)
def motas_lomo(v): a = app(v); u = np.arctan2(a[:, 0], np.maximum(a[:, 1] - 30, .5)) * 8; return np.maximum(moteado(u, a[:, 2]), np.maximum(np.maximum(36.2 - a[:, 1], a[:, 2] - 5.5), -14.5 - a[:, 2]) * .02)
v, c = malla_de(cuerpo, (-.5, -1.05, 1.0), (.5, .85, 2.72), 1700, zona=lambda v: (v[:, 2] > 1.5) & (v[:, 1] > -.3) | (v[:, 2] > 1.75), largo=.085)
v, T = pinta(v, c, 'lomo', [('vientre', lambda v: (app(v)[:, 1] - 31.2 + .10 * app(v)[:, 2]) / S), ('cuello', lambda v: (10 - app(v)[:, 2] - .25 * (app(v)[:, 1] - 33) + .7 * np.sin(app(v)[:, 0])) / S), ('motas', motas_lomo), ('banda', bandas)]); objeto('Cuerpo', v, T)
v, c = malla_de(cabeza, (-.36, -1.35, 2.3), (.36, -.5, 3.0), 800, zona=lambda v: abs(v[:, 2] - CB[2] - .04) < .07, largo=.07)
v, T = pinta(v, c, 'cabeza', [('vientre', lambda v: np.linalg.norm((v - CB - V(0, -.16, -.19)) / V(1.25, 1.1, .8), axis=1) - .15), ('banda', lambda v: np.maximum(abs(v[:, 2] - CB[2] - .035 - .10 * (v[:, 1] - CB[1])) - .030, np.maximum(CB[1] + .02 - v[:, 1], v[:, 1] - CB[1] - .20)))]); objeto('Cabeza', v, T)
ojos(cabeza, .165, CB[2] + .045, .076, .092, (1.0, .9, .4), .055)
curvo([CB + V(0, -.24, .005), CB + V(0, -.39, .035), CB + V(0, -.50, -.055)], [.082, .058, .010], 'pico', 'Pico', n=9, pasos=7)
curvo([CB + V(0, -.23, -.05), CB + V(0, -.34, -.052), CB + V(0, -.43, -.075)], [.058, .040, .008], 'pico', 'Barbilla', n=8, pasos=5)
for i, (dx, l, m) in enumerate([(-1, .40, 'banda'), (1, .40, 'banda'), (0, .47, 'galas')]): a = CB + V(dx * .045, -.03, .225); curvo([a, a + V(dx * .02, l * .55, .13), a + V(dx * .05, l, .055)], [.036, .042, .006], m, f'Cresta{i}', n=6, pasos=6, borde=.010)
# Cola en abanico
B0 = U(0, 33.5, -14); v, c = esfera(U(0, 34, -20.5), (6.2 / S, 10 / S, 2.1 / S), np.eye(3), 16, 8)
v, c = afinar(v, c, lambda v: np.ones(len(v), bool), .16)
v, T = pinta(v, c, 'ala', [('motas', lambda v: (lambda a: np.minimum(abs(a[:, 2] + 21 - .06 * a[:, 0] ** 2) - .75, abs(a[:, 2] + 25.4 - .06 * a[:, 0] ** 2) - .8) / S)(app(v)))]); objeto('Cola', v, T)
def ala(u, w): return (7 + 37 * u, 37.0, 8 - 9 * u * u - w * (17 - 11 * u * u))
for s, L in ((1, 'L'), (-1, 'R')):
    # Ala plegada y ala abierta: la app muestra una u otra
    E = np.eye(3); v, c = esfera(U(7.4 * s, 34, -4), (3 / S, 14.4 / S, 6.3 / S), E, 18, 10); v, c = afinar(v, c, lambda v: v[:, 0] * s > .30, .09)
    fm = lambda v: (lambda a: np.maximum(moteado((a[:, 1] - 34) / 1.35, a[:, 2] / 1.35), np.maximum(-11.5 - a[:, 2], 30.8 - a[:, 1]) * .02))(app(v)); pt = lambda v: (lambda a: np.maximum(a[:, 1] - 31.4 + .35 * (a[:, 2] + 9), a[:, 2] + 7.5) / S)(app(v))
    v, T = pinta(v, c, 'ala', [('motas', fm), ('puntas', pt)]); objeto(f'Plegada.{L}', v, T)
    P, UV = [], []
    for i in range(13):
        u = i / 12; r = []
        for w, y in [(w, 1) for w in np.linspace(0, 1, 8)] + [(w, -1) for w in np.linspace(1, 0, 8)]: x, h, z = ala(u, w * (1 + .05 * (i % 2) * w)); g = .75 * (1 - .6 * u) * (1 - .8 * abs(2 * w - 1) ** 3) ; r.append(U(x * s, h + y * g + 1.6 * math.sin(math.pi * w) * (1 - u), z)); UV.append((u, w))
        P.append(r)
    v, c = rejilla(P, None); UV = np.array(UV + [(0, .5), (1, .5)]); caja = lambda a, b, d, e: np.maximum(np.maximum(a - UV[:, 0], UV[:, 0] - b), np.maximum(d - UV[:, 1], UV[:, 1] - e)) * .3
    m = {}; T = [(*t, ('lomo' if q[0] < .72 and q[1] < .34 else 'ala' if q[0] < .55 and q[1] < .72 else 'vientre' if .42 < q[0] < .78 and .12 < q[1] < .62 else 'puntas')) for t in np.asarray(c).tolist() for q in [UV[list(t)].mean(0)]]; objeto(f'Abierta.{L}', v, T)
    # Patas: muslo con plumas, caña y dedos
    h, t, f = U(4.6 * s, 27, 0), U(4.6 * s, 14.3, -5.9), U(4.6 * s, 1.1, 1)
    curvo([h + V(0, 0, .02), (h * 1.3 + t * .7) / 2, h * .42 + t * .58], [.19, .145, .075], 'vientre', f'Muslo.{L}', n=9, pasos=4); curvo([h * .5 + t * .5, (h * .25 + t * .75), t], [.062, .058, .060], 'patas', f'Cana1.{L}', n=7, pasos=3); curvo([t, (t + f) / 2, f], [.060, .048, .052], 'patas', f'Cana2.{L}', n=7, pasos=4)
    for q in (-.6, 0, .6): l = (5.4 if q else 6.8) / S; g = V(math.sin(q), -math.cos(q), 0); curvo([f + V(0, 0, .0), f + g * l * .55 + V(0, 0, .018), f + g * l + V(0, 0, -.022)], [.050, .046, .018], 'patas', f'Dedo{q}.{L}', n=5, pasos=3)
# Plumas blancas que eriza en el cortejo; a tamaño cero el resto del tiempo
bc = U(0, 35.5, 12)
for i in range(17):
    a = -2.5 + i / 16 * 5; q, k, l = math.sin(a), math.cos(a), 15 + (i % 3) * 3; o = V(q * 4, 4 + (i % 2) * 3, k * 3 - 1); g = lambda x, y, z: bc + U(*(o + V(q * l * x, l * y, k * l * z)))
    curvo([g(0, 0, 0), g(.62, 1.15, .5), g(1.15, .62, 1.05)], [.10, .15, .125, .035], 'banda' if i in (2, 14) else 'galas', f'Gala{i}', n=5, pasos=4)
KN = [CN[i] for i in (0, 3, 6, 9, 12)]
H = {'cuerpo': (tuple(U(0, 33, 0)), tuple(U(0, 33, 9)), None)}
for i in range(4): H[f'cuello{i + 1}'] = (tuple(KN[i]), tuple(KN[i + 1]), f'cuello{i}' if i else 'cuerpo')
H.update({'cabeza': (tuple(CB), tuple(CB + V(0, 0, .25)), 'cuello4'), 'pico': (tuple(CB + V(0, -.24, 0)), tuple(CB + V(0, -.5, -.03)), 'cabeza'), 'barbilla': (tuple(CB + V(0, -.22, -.05)), tuple(CB + V(0, -.43, -.07)), 'cabeza'), 'cresta': (tuple(CB + V(0, -.03, .22)), tuple(CB + V(0, .4, .28)), 'cabeza'), 'abanico': (tuple(B0), tuple(U(0, 34, -30)), 'cuerpo'), 'galas': (tuple(bc), tuple(bc + V(0, 0, .3)), 'cuerpo')})
for s, L in ((1, 'L'), (-1, 'R')):
    q = JUNTAS['ojo.' + L]; H[f'ojo.{L}'] = (tuple(q), tuple(q + V(s * .08, 0, 0)), 'cabeza'); H[f'plegada.{L}'] = (tuple(U(7.2 * s, 35, 5)), tuple(U(7.4 * s, 33.5, -14)), 'cuerpo')
    P = [tuple(U(ala(u, .3)[0] * s, 37, ala(u, .3)[2])) for u in (0, .5, 1)]; H[f'abierta1.{L}'] = (P[0], P[1], 'cuerpo'); H[f'abierta2.{L}'] = (P[1], P[2], f'abierta1.{L}')
    P = [tuple(U(4.6 * s, *q)) for q in ((27, 0), (14.3, -5.9), (1.1, 1))]; H[f'pata1.{L}'] = (P[0], P[1], 'cuerpo'); H[f'pata2.{L}'] = (P[1], P[2], f'pata1.{L}'); H[f'pata3.{L}'] = (P[2], tuple(U(4.6 * s, 1, 7)), f'pata2.{L}')
def peso_cuerpo(v):
    t, e = cuello_t(v); base = paso(t, .02, .22); W = {}; k = t * 4
    u = [np.ones(len(v))] + [paso(k, i - .4, i + .4) for i in (1, 2, 3)] + [np.zeros(len(v))]
    for i in range(4): W[f'cuello{i + 1}'] = base * (u[i] - u[i + 1])
    W['cuerpo'] = 1 - base; return W
def peso_ala(L): return lambda v: (lambda k: {f'abierta1.{L}': 1 - k, f'abierta2.{L}': k})(paso((abs(app(v)[:, 0]) - 7) / 37, .38, .62))
def sigue(n):
    L = n[-1]
    for a, b in (('Ojo', f'ojo.{L}'), ('Brillo', f'ojo.{L}'), ('Pico', 'pico'), ('Barbilla', 'barbilla'), ('Cresta', 'cresta'), ('Cola', 'abanico'), ('Gala', 'galas'), ('Plegada', f'plegada.{L}'), ('Muslo', f'pata1.{L}'), ('Cana1', f'pata1.{L}'), ('Cana2', f'pata2.{L}'), ('Dedo', f'pata3.{L}')):
        if n.startswith(a): return b
    return 'cabeza'
enlazar(H, {'Cuerpo': peso_cuerpo, 'Abierta.L': peso_ala('L'), 'Abierta.R': peso_ala('R')}, sigue, S, 0.0)
for n in ('galas', 'abierta1.L', 'abierta1.R'): bpy.data.objects['Huesos'].pose.bones[n].scale = (.001,) * 3 # escondidas en la vista de Blender
guardar('hubara', 40)
