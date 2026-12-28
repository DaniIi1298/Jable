"""Panda de Jable. python panda.py"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from comun import *
nuevo(dict(pelo='#f8f4ea', oscuro='#2d2a2e', hocico='#fffdf6', nariz='#1f1c1f', oreja='#5a4d52', ojo='#171214', iris='#7a5236', borde='#171416'))
DEL = ((.24, -.24, .52), (.25, -.25, .30), (.255, -.29, .1)); TRAS = ((.24, .36, .46), (.245, .43, .28), (.255, .37, .1)); COLA = ((0, .54, .70), (0, .72, .76))
CB = V(0, -.44, 1.30)
def cuerpo(p):
    q = espejo(p)
    d = bola(q, (0, .13, .60), (.41, .47, .40)); d = une(d, bola(q, (0, -.2, .66), (.36, .28, .35)), .12)
    d = une(d, tubo(q, (0, -.24, .80), (0, -.40, 1.10), .27, .24), .12)
    d = une(d, tubos(q, DEL, (.165, .155, .15)), .07); d = une(d, bola(q, (.255, -.34, .11), (.15, .17, .10)), .05)
    d = une(d, tubos(q, TRAS, (.19, .165, .15)), .07); d = une(d, bola(q, (.265, .31, .11), (.15, .18, .10)), .05)
    d = une(d, bola(q, (0, .60, .74), (.115, .11, .105)), .035)
    return np.maximum(d, .035 - p[..., 2])
def cabeza(p):
    q = espejo(p) - CB
    d = bola(q, (0, .03, .04), (.47, .40, .41)); d = une(d, bola(q, (.25, -.08, -.13), (.24, .25, .22)), .12); d = une(d, bola(q, (0, -.34, -.14), (.19, .15, .135)), .09); return d
v, c = malla_de(cuerpo, (-.6, -.75, .0), (.6, .95, 1.25), 2800)
v, T = pinta(v, c, 'pelo', [
    ('oscuro', lambda v: np.maximum(v[:, 2] - .53, v[:, 1] - .10) + onda(v) * .6),
    ('oscuro', lambda v: np.maximum(np.maximum(abs(v[:, 1] + .22 + .25 * (v[:, 2] - .7)) - .185 - .05 * (v[:, 2] < .5), v[:, 2] - 1.02) + onda(v) * .6, -9)),
    ('oscuro', lambda v: np.maximum(v[:, 2] - .50 + .25 * (abs(v[:, 0]) < .1), .08 - v[:, 1]) + onda(v) * .6)])
objeto('Cuerpo', v, T)
v, c = malla_de(cabeza, (-.62, -1.1, .8), (.62, .1, 1.85), 1500)
P = {s: sobre(cabeza, s * .20, CB[2] + .03)[0] for s in (1, -1)}
def parche(v):
    q = lado(v) - (P[1] + V(.022, 0, -.022)); a = .62; x, z = q[:, 0] * math.cos(a) + q[:, 2] * math.sin(a), -q[:, 0] * math.sin(a) + q[:, 2] * math.cos(a)
    return np.maximum(np.hypot(x / .118, z / .175) - 1, (v[:, 1] - CB[1]) * 3) * .12
v, T = pinta(v, c, 'pelo', [('hocico', lambda v: dist(v, CB + V(0, -.42, -.145), (1.1, 1, .92)) - .185), ('oscuro', parche)]); objeto('Cabeza', v, T)
ojos(cabeza, .195, CB[2] + .035, .072, .088); nariz(cabeza, CB[2] - .075, .068, .042); sonrisa(cabeza, CB[2] - .185, .10, 2.2); bocaza(cabeza, CB[2] - .215, .95)
for s, L in ((1, 'L'), (-1, 'R')): oreja(f'Oreja.{L}', (s * .30, -.40, 1.60), (s * .43, -.40, 1.86), (s * .15, -1, .1), lambda t: .155 * max(.05, 1 - (abs(t - .45) / .56) ** 2.6) ** .5, .055, 'oscuro', 'oreja', .02, .55)
H = huesos4((0, .13, .60), ((0, -.24, .80), (0, -.42, 1.14)), CB, ((.30, -.40, 1.60), (.43, -.40, 1.86)), DEL, TRAS, COLA)
enlazar(H, {'Cuerpo': lambda v: pesos_cuerpo(v, H, (('del', .60, .36, .20, .34), ('tras', .56, .34, .22, .36)), .1, .5, (.0, .5))}, sigue4, adelante=.8); guardar('panda')
