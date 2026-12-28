"""Cabrito majorero de Jable.
Uso: pip install bpy scikit-image  y luego  python cabrito.py
Cambia COLORES o las medidas de cuerpo()/cabeza() y vuelve a ejecutarlo. Para llevarlo a la app: ../exportar.py"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from comun import *; import comun
PALETA = dict(pelo='#f4e6cd', manchas='#c9773a', calcetin='#6b3d25', pezuna='#3a2620', hocico='#fdf3e4', oreja='#eda999',
               nariz='#c4766c', cuernos='#d9c3a0', ojo='#2a1612', iris='#7a4526', boca='#4a2820', collar='#2f7f86', cencerro='#e2b04a', borde='#2e1a14')
def cuerpo(p):
    q = espejo(p)
    d = bola(q, (0, .17, .76), (.275, .43, .265))
    d = une(d, bola(q, (0, -.17, .83), (.245, .26, .28)), .12)
    d = une(d, tubo(q, (0, -.24, .92), (0, -.36, 1.28), .175, .145), .13)
    d = une(d, bola(q, (.15, .42, .66), (.155, .19, .21)), .08)
    d = une(d, tubo(q, (.165, -.27, .68), (.175, -.29, .1), .108, .085), .07)
    t = une(tubo(q, (.19, .44, .58), (.185, .53, .33), .115, .078), tubo(q, (.185, .53, .33), (.185, .47, .1), .078, .084), .04)
    d = une(d, t, .06)
    d = une(d, une(tubo(p, (0, .52, .9), (0, .69, 1.06), .075, .068), tubo(p, (0, .69, 1.06), (0, .68, 1.2), .066, .02), .05), .05)
    return np.maximum(d, .07 - p[..., 2])
CB = V(0, -.45, 1.62)
def cabeza(p):
    q = espejo(p) - CB
    d = bola(q, (0, .02, .06), (.40, .36, .36))
    d = une(d, bola(q, (.19, -.12, -.1), (.19, .2, .18)), .1)
    d = une(d, bola(q, (0, -.33, -.155), (.19, .19, .15)), .12)
    return d

def construir():
    nuevo(PALETA)
    onda = lambda v: .018 * np.sin(v[:, 1] * 17 + v[:, 2] * 9) + .012 * np.sin(v[:, 2] * 23 - v[:, 0] * 11)
    v, c = malla_de(cuerpo, (-.42, -.6, .05), (.42, .82, 1.36), 2600)
    v, T = pinta(v, c, 'pelo', [
        ('manchas', lambda v: np.linalg.norm((v - V(.2, .2, .98)) / V(1, 1.15, 1), axis=1) - .27 + onda(v)),
        ('manchas', lambda v: np.linalg.norm((v - V(-.27, .42, .72)) / V(1, .9, 1.1), axis=1) - .22 + onda(v)),
        ('manchas', lambda v: np.linalg.norm(v - V(-.2, -.18, .98), axis=1) - .17 + onda(v)),
        ('manchas', lambda v: np.maximum(1.05 - v[:, 2] + onda(v), .58 - v[:, 1])),
        ('calcetin', lambda v: v[:, 2] - .27 + onda(v) * .8), ('pezuna', lambda v: v[:, 2] - .145)])
    objeto('Cuerpo', v, T)
    v, c = malla_de(cabeza, (-.5, -1.05, 1.2), (.5, .02, 2.1), 1500)
    ojos = {}
    for s in (1, -1): ojos[s] = sobre(cabeza, s * .205, CB[2] + .035)
    v, T = pinta(v, c, 'pelo', [
        ('manchas', lambda v: np.linalg.norm((v - (ojos[1][0] + V(.05, .06, .05))) / V(1, 1.3, 1.15), axis=1) - .205 + onda(v)),
        ('manchas', lambda v: np.linalg.norm((v - V(-.12, -.1, 1.98)) / V(1.2, 1.2, 1), axis=1) - .24 + onda(v)),
        ('hocico', lambda v: np.linalg.norm((v - CB - V(0, -.42, -.17)) / V(1.15, 1, .95), axis=1) - .19)])
    objeto('Cabeza', v, T)
    for s, L in ((1, 'L'), (-1, 'R')):
        JUNTAS['ojo.' + L] = ojos[s][0]; JUNTAS['oreja.' + L] = V(s * .33, -.40, 1.76)
        p, n = ojos[s]; n = n * V(.75, 1, .6); n /= np.linalg.norm(n); E = marco(n); a = p - n * .012
        def disco(nom, dx, dz, rx, rz, alto, mat, borde, m=7):
            v, c = esfera(a + E @ V(dx, dz, 0), (rx, rz, alto), E, 12, 5); objeto(f'{nom}.{L}', v, [(*t, mat) for t in c.tolist()], borde)
        v, c = esfera(a, (.092, .118, .034), E, 20, 7)
        w = (v - a) @ E
        v, T = pinta(v, c, 'ojo', [('iris', lambda v: -((lambda w: np.where(w[:, 2] > 0, np.minimum(.078 - np.hypot(w[:, 0], w[:, 1] * .8), np.hypot(w[:, 0], (w[:, 1] - .03) * .85) - .077), -.05))((v - a) @ E)))])
        objeto(f'Ojo.{L}', v, T, .008)
        disco('Brillo', .03 , .045, .030, .035, .0365, 'brillo', 0); disco('BrilloChico', -.034, -.045, .014, .016, .0375, 'brillo', 0)
        # Oreja: hoja cóncava que cae un poco hacia fuera
        A, B = V(s * .33, -.40, 1.76), V(s * .84, -.43, 1.60); d = B - A; lar = np.linalg.norm(d); d /= lar
        fr = V(s * .12, -1, .12); fr -= d * (fr @ d); fr /= np.linalg.norm(fr); up = np.cross(fr, d); up *= np.sign(up[2]); P = []; UV = []
        for t in np.linspace(0, 1, 11):
            an = .135 * (math.sin(math.pi * min(1, t * .86 + .14)) ** .8) * (1 if t < .5 else 1 - .15 * (t - .5)) + .004; r = []
            for z in np.arange(14) * 2 * math.pi / 14:
                u, g = math.cos(z), math.sin(z); r.append(A + d * lar * t + up * (an * u - .05 * t * t + .05 * math.sin(math.pi * t)) + fr * (.022 * g * (1 - .6 * t) + .045 * (u * u - .5) * math.sin(math.pi * t) - .02)); UV.append((t, u, g))
            P.append(r)
        v, c = rejilla(P, None); UV = np.array(UV + [(0, 0, 0), (1, 0, 0)])
        orej = np.where(UV[:, 2] > -.05, np.hypot((UV[:, 0] - .46) / .40, UV[:, 1] / .66) - 1, .6)
        v, T = pinta(v, c, 'manchas', [('oreja', lambda _: orej)]); objeto(f'Oreja.{L}', v, T)
        curvo([(s * .15, -.42, 1.95), (s * .2, -.40, 2.13), (s * .27, -.30, 2.21)], [.062, .05, .034, .008], 'cuernos', f'Cuerno.{L}')
        q, m = sobre(cabeza, s * .048, CB[2] - .115)
    # Morro
    q, m = sobre(cabeza, 0, CB[2] - .10); E = marco(m); v, c = esfera(q - m * .006, (.066, .042, .026), E, 14, 6)
    v = np.array(v); w = (v - q) @ E; w[:, 0] *= 1 + np.clip(w[:, 1] / .042, -1, 1) * .35; v = q + w @ E.T; objeto('Nariz', v, [(*t, 'nariz') for t in c.tolist()], .007)
    def raya(pts, nom, g=.0085):
        P = []
        for i, (x, z) in enumerate(pts):
            p, n = sobre(cabeza, x, CB[2] + z); r = g * (.45 if i in (0, len(pts) - 1) else 1); j = pts[min(i + 1, len(pts) - 1)]; k = pts[max(i - 1, 0)]
            tg = V(j[0] - k[0], 0, j[1] - k[1]); tg /= np.linalg.norm(tg); a = np.cross(tg, n); P.append([p + r * (math.cos(z2) * a + math.sin(z2) * n) for z2 in np.arange(6) * math.pi / 3])
        v, c = rejilla(P, None); objeto(nom, v, [(*t, 'boca') for t in c.tolist()], 0)
    raya([(x, -.205 + 1.9 * (abs(x) - .042) ** 2 * (1 if abs(x) > .042 else 2.5)) for x in np.linspace(-.115, .115, 15)], 'Boca'); raya([(0, -.135), (0, -.165), (0, -.198)], 'Surco', .006)
    # Boca abierta: escondida (a tamaño cero) mientras el hueso "boca" no la abra
    q, m = sobre(cabeza, 0, CB[2] - .245); E = marco(m); JUNTAS['boca'] = q
    for nom, dz, rx, rz, al in (('garganta', 0, .062, .048, .016), ('lengua', -.02, .038, .022, .021)):
        v, c = esfera(q + E @ V(0, dz, 0), (rx, rz, al), E, 14, 6); objeto(nom.capitalize(), v, [(*t, nom) for t in c.tolist()], 0)
    # Flequillo, barbita y cencerro
    for i, (x, dx, h) in enumerate([(-.07, -.13, .11), (.0, .03, .16), (.07, .15, .10)]): curvo([(x * .7, -.52, 1.985), (x + dx * .3, -.60, 2.03 + h), (x + dx, -.74, 1.985 + h * .55)], [.055, .06, .036, .004], 'manchas', f'Flequillo.{i}', aplasta=.8)
    curvo([(0, -.76, 1.355), (0, -.79, 1.27), (.02, -.745, 1.19)], [.045, .048, .03, .004], 'pelo', 'Barba')
    C, ej = V(0, -.325, 1.165), V(0, -.316, .949); a = V(1, 0, 0); b = np.cross(ej, a); P = []
    for t in np.arange(24) * 2 * math.pi / 24:
        r = math.cos(t) * a + math.sin(t) * b; cc = C + r * .163; P.append([cc + .021 * math.cos(z) * r + .034 * math.sin(z) * ej for z in np.arange(8) * math.pi / 4])
    P.append(P[0]); v, c = rejilla(P, None, False)
    objeto('Collar', v, [(*t, 'collar') for t in c.tolist()], .010)
    B0 = V(0, -.515, 1.085); perfil = [(.012, .0), (.034, -.004), (.045, -.03), (.056, -.075), (.066, -.098), (.05, -.1)]
    v, c = rejilla([[B0 + V(r * math.cos(z) * 1.0, r * math.sin(z) * .8, h) for z in np.arange(14) * 2 * math.pi / 14] for r, h in perfil], None); objeto('Cencerro', v, [(*t, 'cencerro') for t in c.tolist()], .010)

def huesos():
    """Nombre: (principio, final, padre). La app los mueve; en Blender sirven para probar posturas."""
    H = {'cuerpo': ((0, .17, .76), (0, -.17, .83), None), 'cuello': ((0, -.24, .92), (0, -.40, 1.40), 'cuerpo'), 'cabeza': (tuple(CB), tuple(CB + V(0, 0, .3)), 'cuello'),
         'cola1': ((0, .52, .90), (0, .69, 1.06), 'cuerpo'), 'cola2': ((0, .69, 1.06), (0, .68, 1.2), 'cola1'), 'boca': (tuple(JUNTAS['boca']), tuple(JUNTAS['boca'] + V(0, -.08, 0)), 'cabeza')}
    for s, L in ((1, 'L'), (-1, 'R')):
        for n, p in (('ojo', V(0, -.08, 0)), ('oreja', V(s * .5, -.03, -.16))): q = JUNTAS[f'{n}.{L}']; H[f'{n}.{L}'] = (tuple(q), tuple(q + p), 'cabeza')
        for n, a, b, c in (('del', (.165, -.27, .66), (.17, -.28, .38), (.175, -.29, .1)), ('tras', (.19, .44, .58), (.185, .53, .33), (.185, .47, .1))):
            a, b, c = [(s * q[0], q[1], q[2]) for q in (a, b, c)]
            H[f'{n}1.{L}'] = (a, b, 'cuerpo'); H[f'{n}2.{L}'] = (b, c, f'{n}1.{L}'); H[f'{n}3.{L}'] = (c, (c[0], c[1] - .1, c[2] - .03), f'{n}2.{L}')
    return H
if __name__ == '__main__':
    construir(); H = huesos()
    sigue = lambda n: f'ojo.{n[-1]}' if n.startswith(('Ojo', 'Brillo')) else f'oreja.{n[-1]}' if n.startswith('Oreja') else 'boca' if n in ('Garganta', 'Lengua') else 'cuello' if n in ('Collar', 'Cencerro') else 'cabeza'
    enlazar(H, {'Cuerpo': lambda v: pesos_cuerpo(v, H, (('del', .72, .50, .15, .24), ('tras', .66, .46, .16, .26)))}, sigue); guardar('cabrito')
