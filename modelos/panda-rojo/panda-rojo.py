"""Panda rojo de Jable. python panda-rojo.py"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from comun import *
nuevo(dict(pelo='#c2562a', oscuro='#3a2220', claro='#fbf0e0', hocico='#fdf5e8', nariz='#221615', oreja='#6b2f20', ojo='#1d100d', iris='#7a4a2c', detalle='#e3a164', borde='#1f1312'))
DEL = ((.19, -.25, .54), (.195, -.26, .31), (.20, -.29, .1)); TRAS = ((.20, .38, .50), (.20, .46, .29), (.205, .40, .1))
COLA = ((0, .50, .68), (0, .80, .72), (0, 1.06, .90), (0, 1.20, 1.18), (0, 1.17, 1.46)); CT = curva(COLA, 14); RT = [.10, .115, .13, .142, .152, .158, .162, .164, .163, .16, .154, .144, .128, .104, .07]
CB = V(0, -.44, 1.28)
def cuerpo(p):
    q = espejo(p)
    d = bola(q, (0, .14, .62), (.305, .44, .29)); d = une(d, bola(q, (0, -.18, .66), (.28, .27, .29)), .12)
    d = une(d, tubo(q, (0, -.24, .78), (0, -.40, 1.10), .205, .18), .12)
    d = une(d, tubos(q, DEL, (.128, .118, .115)), .07); d = une(d, bola(q, (.20, -.33, .09), (.115, .14, .08)), .04)
    d = une(d, tubos(q, TRAS, (.15, .125, .115)), .06); d = une(d, bola(q, (.205, .36, .09), (.115, .14, .08)), .04)
    d = une(d, tubos(q, CT, RT), .05); return np.maximum(d, .03 - p[..., 2])
def cabeza(p):
    q = espejo(p) - CB
    d = bola(q, (0, .03, .04), (.44, .37, .36)); d = une(d, bola(q, (.25, -.08, -.10), (.22, .22, .19)), .12); d = une(d, bola(q, (0, -.33, -.14), (.165, .16, .12)), .09); return d
def avance(v): # cuánto se avanza por la cola, de 0 a 1
    e = np.full(len(v), 9.); r = np.zeros(len(v))
    for i in range(14):
        a, d = CT[i], CT[i + 1] - CT[i]; t = np.clip(((v - a) @ d) / (d @ d), 0, 1); x = np.linalg.norm(v - a - t[:, None] * d, axis=1); m = x < e; e[m] = x[m]; r[m] = (i + t[m]) / 14
    return np.where(v[:, 1] > .52, r, 0)
v, c = malla_de(cuerpo, (-.45, -.75, .0), (.45, 1.5, 1.62), 2800, zona=lambda v: v[:, 1] > .5, largo=.075)
v, T = pinta(v, c, 'pelo', [
    ('detalle', lambda v: np.where(avance(v) > .1, -.05 * np.sin((avance(v) - .17) * 2 * math.pi / .235) - .004, 1)),
    ('oscuro', lambda v: (.90 - avance(v)) * .5),
    ('oscuro', lambda v: np.where(avance(v) > .08, 1, np.where(v[:, 1] > .7, 1, v[:, 2] - .47 + .06 * np.cos(v[:, 1] * 9) + onda(v) * .5)))])
objeto('Cuerpo', v, T)
v, c = malla_de(cabeza, (-.6, -1.1, .85), (.6, .1, 1.8), 1600)
def cara(v):
    q = lado(v) - CB; mej = np.linalg.norm((q - V(.33, -.24, -.12)) / V(1, 1.2, .8), axis=1) - .17; ceja = np.linalg.norm((q - V(.17, -.30, .205)) / V(1.35, 1.2, .8), axis=1) - .062; return np.minimum(mej, ceja)
def lagrima(v): q = lado(v) - CB; x = q[:, 0] - (.20 + .26 * (-.02 - q[:, 2])); return np.maximum(np.maximum(abs(x) - .042, q[:, 2] + .02), np.maximum(-.27 - q[:, 2], q[:, 1] + .12))
v, T = pinta(v, c, 'pelo', [('claro', cara), ('oscuro', lagrima), ('hocico', lambda v: dist(v, CB + V(0, -.42, -.15), (1.1, 1, .95)) - .165)]); objeto('Cabeza', v, T)
ojos(cabeza, .185, CB[2] + .03, .078, .098); nariz(cabeza, CB[2] - .085, .056, .036); sonrisa(cabeza, CB[2] - .185, .085, 2.4); bocaza(cabeza, CB[2] - .215, .85)
for s, L in ((1, 'L'), (-1, 'R')):
    A, B = (s * .27, -.38, 1.52), (s * .50, -.38, 1.88); oreja(f'Oreja.{L}', A, B, (s * .12, -1, .1), lambda t: .165 * (1 - t ** 1.7) ** .75 + .006, .035, 'claro', 'oreja', .05, .60)
H = huesos4((0, .14, .62), ((0, -.24, .78), (0, -.42, 1.12)), CB, ((.27, -.38, 1.52), (.50, -.38, 1.88)), DEL, TRAS, COLA)
enlazar(H, {'Cuerpo': lambda v: pesos_cuerpo(v, H, (('del', .60, .38, .17, .27), ('tras', .56, .36, .18, .28)), .1, .45, (.0, .45))}, sigue4, adelante=.8); guardar('panda-rojo')
