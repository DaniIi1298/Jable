"""Shiba inu de Jable. python shiba.py"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from comun import *
nuevo(dict(pelo='#dd8d46', claro='#fdf1de', hocico='#fdf1de', nariz='#231a18', oreja='#f3cfae', ojo='#1f1310', iris='#7d4a28', collar='#b8372f', detalle='#e9b949', borde='#231714'))
DEL = ((.17, -.26, .64), (.175, -.27, .37), (.18, -.29, .1)); TRAS = ((.19, .40, .58), (.185, .50, .34), (.185, .44, .1))
COLA = ((0, .50, .88), (0, .62, 1.12), (0, .44, 1.34)); CT = curva(((0, .48, .86), (0, .62, 1.0), (0, .63, 1.19), (0, .49, 1.32), (0, .33, 1.27), (0, .30, 1.13)), 14); RT = [.085, .098, .11, .118, .124, .128, .13, .13, .128, .124, .118, .108, .094, .075, .05]
CB = V(0, -.45, 1.50)
def cuerpo(p):
    q = espejo(p)
    d = bola(q, (0, .15, .74), (.275, .42, .265)); d = une(d, bola(q, (0, -.17, .79), (.265, .27, .29)), .12)
    d = une(d, tubo(q, (0, -.24, .92), (0, -.40, 1.28), .20, .17), .13)
    d = une(d, tubos(q, DEL, (.118, .102, .10)), .07); d = une(d, bola(q, (.18, -.33, .085), (.105, .135, .075)), .04)
    d = une(d, bola(q, (.16, .40, .62), (.15, .19, .20)), .07); d = une(d, tubos(q, TRAS, (.13, .098, .10)), .05); d = une(d, bola(q, (.185, .40, .085), (.105, .135, .075)), .04)
    d = une(d, tubos(q, CT, RT), .035); return np.maximum(d, .03 - p[..., 2])
def cabeza(p):
    q = espejo(p) - CB
    d = bola(q, (0, .03, .05), (.41, .36, .35)); d = une(d, bola(q, (.22, -.08, -.11), (.22, .22, .20)), .11); d = une(d, bola(q, (0, -.36, -.135), (.165, .19, .125)), .11); return d
v, c = malla_de(cuerpo, (-.42, -.7, .0), (.42, .85, 1.52), 2900, zona=lambda v: (v[:, 2] > .95) & (v[:, 1] > .2), largo=.075)
enc = lambda v: np.maximum(-(v[:, 1] - .17), 1.02 - v[:, 2]) # zona de la cola
def panza(v): return np.where((v[:, 1] > .1) & (v[:, 2] > .9), 1, np.minimum(np.linalg.norm((v - V(0, -.50, .80)) / V(.95, 1.1, 1.5), axis=1) - .235, v[:, 2] - .53 - .10 * (abs(v[:, 0]) / .2) ** 2 + onda(v) * .3))
def rosca(v): return np.maximum(np.hypot(v[:, 1] - .47, v[:, 2] - 1.16) - .115 - .03 * (v[:, 1] < .42), enc(v))
v, T = pinta(v, c, 'pelo', [('claro', panza), ('claro', rosca)]); objeto('Cuerpo', v, T)
v, c = malla_de(cabeza, (-.6, -1.15, 1.05), (.6, .1, 2.0), 1600)
def cara(v):
    q = lado(v) - CB; mej = np.linalg.norm((q - V(.21, -.28, -.20)) / V(1.15, 1.2, .85), axis=1) - .19; ceja = np.linalg.norm((q - V(.15, -.30, .21)) / V(1.2, 1.2, .85), axis=1) - .05; papada = np.maximum(q[:, 2] + .20, q[:, 1] + .02); return np.minimum(np.minimum(mej, ceja), papada)
v, T = pinta(v, c, 'pelo', [('claro', cara), ('hocico', lambda v: dist(v, CB + V(0, -.45, -.145), (1.05, 1, 1)) - .175)]); objeto('Cabeza', v, T)
ojos(cabeza, .18, CB[2] + .04, .076, .096); nariz(cabeza, CB[2] - .07, .058, .040); sonrisa(cabeza, CB[2] - .18, .10, 2.4); bocaza(cabeza, CB[2] - .215, .95)
for s, L in ((1, 'L'), (-1, 'R')): oreja(f'Oreja.{L}', (s * .22, -.36, 1.74), (s * .33, -.40, 2.12), (s * .22, -1, .1), lambda t: .135 * (1 - t ** 1.5) ** .8 + .006, .04, 'pelo', 'oreja', .04, .62)
anillo('Collar', (0, -.345, 1.19), (0, -.38, .925), .195, .038, .022, 'collar')
B0 = V(0, -.565, 1.085); E = marco(V(0, -1, .1)); pieza('CollarChapa', esfera(B0, (.045, .05, .018), E, 14, 6), 'detalle', .008)
H = huesos4((0, .15, .74), ((0, -.24, .92), (0, -.42, 1.32)), CB, ((.22, -.36, 1.74), (.33, -.40, 2.12)), DEL, TRAS, COLA)
enlazar(H, {'Cuerpo': lambda v: pesos_cuerpo(v, H, (('del', .70, .47, .15, .25), ('tras', .64, .43, .17, .27)), .05, .22, (-.05, .4))}, sigue4, adelante=1.6); guardar('shiba')
