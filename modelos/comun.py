"""Herramientas compartidas por las mascotas de Blender de Jable: volúmenes que se funden, zonas de color, huesos y guardado."""
import sys, os, math
import numpy as np, bpy
from skimage.measure import marching_cubes
COLORES = dict(brillo='#ffffff', boca='#4a2820', garganta='#5a1f24', lengua='#e98a8a')
JUNTAS = {}
V = lambda *a: np.array(a, float)

# ---------- volúmenes que se funden entre sí ----------
def bola(p, c, r):
    q = (p - V(*c)) / V(*r); k0 = np.linalg.norm(q, axis=-1); k1 = np.linalg.norm(q / V(*r), axis=-1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
def tubo(p, a, b, ra, rb):
    a, b = V(*a), V(*b); d = b - a; t = np.clip(((p - a) @ d) / (d @ d), 0, 1)
    return np.linalg.norm(p - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)
def une(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def espejo(p): q = p.copy(); q[..., 0] = abs(q[..., 0]); return q

# ---------- mallas ----------
def normales(f, v, e=2e-3):
    g = np.stack([f(v + V(*(e if i == j else 0 for j in range(3)))) - f(v - V(*(e if i == j else 0 for j in range(3)))) for i in range(3)], -1)
    return g / np.maximum(np.linalg.norm(g, axis=-1, keepdims=True), 1e-9)
def afinar(v, c, zona, largo):
    """Parte los triángulos con lados más largos que `largo` dentro de `zona`, para poder pintar dibujos pequeños."""
    for _ in range(3):
        z = zona(v); v = list(v); medio = {}; N = []
        def m(a, b):
            k = (min(a, b), max(a, b))
            if k not in medio: medio[k] = len(v) if (z[a] or z[b]) and np.linalg.norm(v[a] - v[b]) > largo else -1; medio[k] >= 0 and v.append((v[a] + v[b]) / 2)
            return medio[k]
        for t in c.tolist():
            e = [m(t[i], t[(i + 1) % 3]) for i in range(3)]; n = sum(x >= 0 for x in e)
            if n == 0: N.append(t); continue
            if n == 3: N += [[t[0], e[0], e[2]], [e[0], t[1], e[1]], [e[2], e[1], t[2]], e]; continue
            i = next(i for i in range(3) if (e[i] >= 0 and n == 1) or (n == 2 and e[i] >= 0 and e[(i + 1) % 3] >= 0)); a, b, d = [t[(i + j) % 3] for j in range(3)]; x, y = e[i], e[(i + 1) % 3]
            N += [[a, x, d], [x, b, d]] if n == 1 else [[x, b, y], [a, x, y], [a, y, d]]
        v = np.array(v); c = np.array(N)
        if not any(x >= 0 for x in medio.values()): break
    return v, c
def malla_de(f, lo, hi, tris, paso=.018, zona=None, largo=.05):
    ej = [np.arange(a, b + paso, paso) for a, b in zip(lo, hi)]
    vol = f(np.stack(np.meshgrid(*ej, indexing='ij'), -1)); v, c, _, _ = marching_cubes(vol, 0, spacing=(paso,) * 3); v = v + V(*lo); c = c[:, ::-1]
    m = bpy.data.meshes.new('t'); m.from_pydata(v.tolist(), [], c.tolist()); o = bpy.data.objects.new('t', m); bpy.context.collection.objects.link(o)
    k = o.modifiers.new('d', 'DECIMATE'); k.ratio = tris / len(c); k.use_symmetry = True; k.symmetry_axis = 'X'
    m2 = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); m2.calc_loop_triangles()
    v = np.array([x.co for x in m2.vertices]); c = np.array([t.vertices for t in m2.loop_triangles])
    bpy.data.objects.remove(o)
    if zona: v, c = afinar(v, c, zona, largo)
    # Se reparten los puntos por la superficie: evita triángulos doblados, que saldrían como muescas
    ar = np.unique(np.sort(np.concatenate([c[:, [0, 1]], c[:, [1, 2]], c[:, [2, 0]]]), axis=1), axis=0); gr = np.bincount(ar.ravel(), minlength=len(v))[:, None]
    for i in range(8):
        if i < 5:
            s = np.zeros_like(v); np.add.at(s, ar[:, 0], v[ar[:, 1]]); np.add.at(s, ar[:, 1], v[ar[:, 0]]); d = s / gr - v; n = normales(f, v); v = v + .5 * (d - n * (d * n).sum(1, keepdims=True))
        v = v - normales(f, v) * f(v)[:, None] * .8
    n = np.cross(v[c[:, 1]] - v[c[:, 0]], v[c[:, 2]] - v[c[:, 0]]); 
    if (n * normales(f, v[c].mean(1))).sum() < 0: c = c[:, ::-1]
    return v, c
def pinta(v, c, base, zonas):
    """Corta los triángulos justo por el borde de cada zona (valor < 0): bordes limpios sin texturas."""
    v = [tuple(x) for x in v]; T = [(*t, base) for t in c.tolist()]
    for nom, fn in zonas:
        s = np.array(fn(np.array(v))); s = np.where(abs(s) < 2e-3, -2e-3, s).tolist(); hecho = {}; N = []
        def corte(i, j):
            k = (min(i, j), max(i, j))
            if k not in hecho: a = s[i] / (s[i] - s[j]); hecho[k] = len(v); v.append(tuple(np.array(v[i]) * (1 - a) + np.array(v[j]) * a))
            return hecho[k]
        for a, b, d, m in T:
            q = [s[a] < 0, s[b] < 0, s[d] < 0]
            if all(q): N.append((a, b, d, nom)); continue
            if not any(q): N.append((a, b, d, m)); continue
            i = q.index(sum(q) == 1); a, b, d = [(a, b, d)[(i + z) % 3] for z in range(3)]
            x, y = corte(a, b), corte(a, d); solo, resto = (nom, m) if sum(q) == 1 else (m, nom)
            N += [(a, x, y, solo), (x, b, d, resto), (x, d, y, resto)]
        T = N
    return np.array(v), T
MAT = {}
def lineal(h): c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [1]
def material(nom):
    if nom not in MAT:
        m = bpy.data.materials.new(nom); m.diffuse_color = lineal(COLORES[nom]); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = m.diffuse_color; b.inputs['Roughness'].default_value = .9; MAT[nom] = m
    return MAT[nom]
def objeto(nom, v, T, borde=.013):
    m = bpy.data.meshes.new(nom); m.from_pydata([list(map(float, x)) for x in v], [], [t[:3] for t in T])
    ms = list(dict.fromkeys(t[3] for t in T))
    for x in ms: m.materials.append(material(x))
    for p, t in zip(m.polygons, T): p.material_index = ms.index(t[3]); p.use_smooth = True
    m.validate(); o = bpy.data.objects.new(nom, m); bpy.context.collection.objects.link(o); o['borde'] = borde; return o
def rejilla(P, mat, tapas=True):
    """Une anillos de puntos en un tubo cerrado."""
    n = len(P[0]); v = [q for r in P for q in r]; c = []
    for i in range(len(P) - 1):
        for j in range(n): a, b = i * n + j, i * n + (j + 1) % n; c += [(a, b, b + n), (a, b + n, a + n)]
    if tapas:
        for i, s in ((0, 1), (len(P) - 1, -1)):
            k = len(v); v.append(np.mean(P[i], 0)); c += [((i * n + (j + 1) % n, i * n + j, k) if s > 0 else (i * n + j, i * n + (j + 1) % n, k)) for j in range(n)]
    v = np.array(v); c = np.array(c); w = v[c]
    if (np.cross(w[:, 0], w[:, 1]) * w[:, 2]).sum() < 0: c = c[:, ::-1]
    return v, c
def curvo(pts, radios, mat, nom, n=7, pasos=6, aplasta=1, borde=.013):
    pts = [V(*p) for p in pts]; R = []
    for i in range(pasos + 1):
        t = i / pasos; p = (1 - t) ** 2 * pts[0] + 2 * t * (1 - t) * pts[1] + t * t * pts[2]; d = 2 * (1 - t) * (pts[1] - pts[0]) + 2 * t * (pts[2] - pts[1]); d /= np.linalg.norm(d)
        a = np.cross(d, V(1, 0, 0) if abs(d[0]) < .9 else V(0, 1, 0)); a /= np.linalg.norm(a); b = np.cross(d, a); r = np.interp(t, np.linspace(0, 1, len(radios)), radios)
        R.append([p + r * (math.cos(z) * a + aplasta * math.sin(z) * b) for z in np.arange(n) * 2 * math.pi / n])
    v, c = rejilla(R, mat); return objeto(nom, v, [(*t, mat) for t in c.tolist()], borde)
def esfera(c, r, ejes, n=18, m=9):
    P = [[V(*c) + ejes @ (V(*r) * V(math.sin(a) * math.cos(b), math.sin(a) * math.sin(b), math.cos(a))) for b in np.arange(n) * 2 * math.pi / n] for a in np.linspace(.12, math.pi - .12, m)]
    return rejilla(P, None)
def sobre(f, x, z):
    """Punto de la superficie de frente, en x y z."""
    y = -1.6
    for _ in range(80): y += float(f(V(x, y, z)[None])[0]) * .8
    p = V(x, y, z); return p, normales(f, p[None])[0]
def marco(n):
    a = np.cross(V(0, 0, 1), n); a /= np.linalg.norm(a); return np.stack([a, np.cross(n, a), n], -1)

def paso(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def pesos_cuerpo(v, H, patas, cuello_y=.15, cola_y=.5, cuello=(-.12, .35)):
    """Cuánto obedece cada punto del cuerpo a cada hueso, con transiciones suaves en las articulaciones."""
    W = {}; resto = np.ones(len(v)); z = v[:, 2]
    def reparte(total, partes):
        nonlocal resto
        total = np.minimum(total, resto); resto = resto - total
        for n, w in partes.items(): W[n] = W.get(n, 0) + total * w
    for s, L in ((1, 'L'), (-1, 'R')):
        for n, alto, bajo, r0, r1 in patas:
            a, b, c = V(*H[f'{n}1.{L}'][0]), V(*H[f'{n}2.{L}'][0]), V(*H[f'{n}3.{L}'][0])
            d = np.minimum(np.minimum(tubo(v, a, b, 0, 0), tubo(v, b, c, 0, 0)), tubo(v, c, V(*H[f'{n}3.{L}'][1]), 0, 0) - (v[:, 2] < .16) * .08); k = paso(z, b[2] + .08, b[2] - .08); p = paso(z, .22, .15)
            reparte(paso(z, alto, bajo) * (1 - paso(d, r0, r1)) * (v[:, 0] * s > 0), {f'{n}1.{L}': (1 - k) * (1 - p), f'{n}2.{L}': k * (1 - p), f'{n}3.{L}': p})
    a, b = V(*H['cuello'][0]), V(*H['cuello'][1]); t = ((v - a) @ (b - a)) / ((b - a) @ (b - a)); c = paso(t, .8, 1.05)
    reparte(paso(t, *cuello) * (v[:, 1] < cuello_y), {'cuello': 1 - c, 'cabeza': c})
    C = sorted(n for n in H if n.startswith('cola')); k = np.zeros(len(v))
    if C: # avance a lo largo de la cola: 0 en la base, 1 al final de cada hueso
        P = [V(*H[n][0]) for n in C] + [V(*H[C[-1]][1])]; mejor = np.full(len(v), 9.)
        for j in range(len(C)):
            a, d = P[j], P[j + 1] - P[j]; t = ((v - a) @ d) / (d @ d); q = np.clip(t, 0, 1); e = np.linalg.norm(v - a - q[:, None] * d, axis=1); m = e < mejor; mejor[m] = e[m]; k[m] = j + (t if j == 0 else q)[m]
        u = [paso(k, .1, .5)] + [paso(k, j - .3, j + .3) for j in range(1, len(C))] + [np.zeros(len(v))]
        reparte(u[0] * (v[:, 1] > cola_y), {n: np.where(u[0] > 0, (u[j] if j else 1) - u[j + 1], 0) for j, n in enumerate(C)})
    W['cuerpo'] = resto
    return W
def enlazar(H, pesos, sigue, escala=23.0, adelante=2.0):
    """`pesos`: malla -> función de pesos; `sigue(nombre)`: hueso único de las demás piezas."""
    A = bpy.data.armatures.new('Huesos'); arm = bpy.data.objects.new('Huesos', A); bpy.context.collection.objects.link(arm); arm.show_in_front = True; A.display_type = 'STICK'
    bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
    for n, (a, b, p) in H.items(): e = A.edit_bones.new(n); e.head, e.tail = a, b; e.parent = A.edit_bones[p] if p else None
    bpy.ops.object.mode_set(mode='OBJECT')
    for o in [o for o in bpy.data.objects if o.type == 'MESH']:
        n = o.name
        W = pesos[n](np.array([x.co for x in o.data.vertices])) if n in pesos else {sigue(n): np.ones(len(o.data.vertices))}
        for h, w in W.items():
            g = o.vertex_groups.new(name=h)
            for i, x in enumerate(w):
                if x > .01: g.add([i], float(x), 'REPLACE')
        o.parent = arm; o.modifiers.new('Huesos', 'ARMATURE').object = arm
    if 'boca' in arm.pose.bones: arm.pose.bones['boca'].scale = (.01, .01, .01) # cerrada en la vista de Blender; la app la abre
    # Medidas para la app: unidades por metro de Blender y cuánto se adelanta para centrar las patas
    bpy.context.scene['jable_escala'] = escala; bpy.context.scene['jable_adelante'] = adelante

def tinta():
    """Vista de dibujo animado: dos tonos planos y contorno. Solo para el .blend; la app lo hará por su cuenta."""
    L = V(-.5, -.75, .85); L /= np.linalg.norm(L)
    for nom, m in MAT.items():
        t = m.node_tree; t.nodes.clear(); N = t.nodes.new; k = t.links.new
        g = N('ShaderNodeNewGeometry'); d = N('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; d.inputs[1].default_value = L; k(g.outputs['Normal'], d.inputs[0])
        r = N('ShaderNodeMapRange'); r.inputs[1].default_value = -.03; r.inputs[2].default_value = .0; k(d.outputs['Value'], r.inputs[0])
        x = N('ShaderNodeMix'); x.data_type = 'RGBA'; c = lineal(COLORES[nom]); x.inputs[7].default_value = c; x.inputs[6].default_value = c if nom in ('brillo', 'ojo', 'iris', 'boca') else [c[0] * .66, c[1] * .54, c[2] * .52, 1]; k(r.outputs[0], x.inputs[0])
        e = N('ShaderNodeEmission'); k(x.outputs[2], e.inputs[0]); o = N('ShaderNodeOutputMaterial'); k(e.outputs[0], o.inputs[0])
    b = bpy.data.materials.new('Contorno'); b.use_nodes = True; b.use_backface_culling = True; b.diffuse_color = lineal(COLORES['borde']); t = b.node_tree; t.nodes.clear(); N = t.nodes.new; k = t.links.new
    g = N('ShaderNodeNewGeometry'); e = N('ShaderNodeEmission'); e.inputs[0].default_value = lineal(COLORES['borde']); z = N('ShaderNodeBsdfTransparent'); x = N('ShaderNodeMixShader'); o = N('ShaderNodeOutputMaterial')
    k(g.outputs['Backfacing'], x.inputs[0]); k(e.outputs[0], x.inputs[1]); k(z.outputs[0], x.inputs[2]); k(x.outputs[0], o.inputs[0])
    for ob in list(bpy.data.objects):
        if ob.type != 'MESH' or not ob['borde']: continue
        n = len(ob.data.materials); ob.data.materials.append(b); s = ob.modifiers.new('Contorno', 'SOLIDIFY'); s.thickness = ob['borde']; s.offset = 1; s.use_flip_normals = True; s.use_rim = False; s.material_offset = n

def escena():
    s = bpy.context.scene; s.world = bpy.data.worlds.new('Mundo'); s.world.use_nodes = True
    bg = next((n for n in s.world.node_tree.nodes if n.type == 'BACKGROUND'), None)
    if bg: bg.inputs[0].default_value = lineal('#cfe0dc')
    s.view_settings.view_transform = 'Standard'
    c = bpy.data.cameras.new('Camara'); c.type = 'ORTHO'; c.ortho_scale = 2.7; o = bpy.data.objects.new('Camara', c); s.collection.objects.link(o); s.camera = o; s.render.resolution_x = s.render.resolution_y = 700
def mirar(ang, alto=14):
    from mathutils import Vector
    a, h = math.radians(ang), math.radians(alto); o = bpy.context.scene.camera; c = Vector((0, -.08, 1.12)); o.location = c + Vector((math.sin(a) * math.cos(h), -math.cos(a) * math.cos(h), math.sin(h))) * 8; o.rotation_euler = (c - o.location).to_track_quat('-Z', 'Y').to_euler()


# ---------- piezas de cara compartidas ----------
def nuevo(colores):
    bpy.ops.wm.read_factory_settings(use_empty=True); MAT.clear(); JUNTAS.clear(); COLORES.update(colores)
def pieza(nom, vc, mat, borde=.013): return objeto(nom, vc[0], [(*t, mat) for t in np.asarray(vc[1]).tolist()], borde)
def ojos(f, x, z, rx=.092, rz=.118, plano=(.75, 1, .6), iris=.03):
    """Ojos grandes pegados a la superficie `f`, con media luna de iris y dos brillos."""
    for s, L in ((1, 'L'), (-1, 'R')):
        p, n = sobre(f, s * x, z); JUNTAS['ojo.' + L] = p; n = n * V(*plano); n /= np.linalg.norm(n); E = marco(n); a = p - n * .012
        v, c = esfera(a, (rx, rz, .034), E, 20, 7)
        def luna(v): w = (v - a) @ E; w = w / V(rx, rz, 1); return np.where(w[:, 2] > 0, np.maximum(np.hypot(w[:, 0], w[:, 1]) - .86, .80 - np.hypot(w[:, 0], w[:, 1] - iris * 9)), 1)
        v, T = pinta(v, c, 'ojo', [('iris', luna)]); objeto(f'Ojo.{L}', v, T, .008)
        for nom, dx, dz, r, al in (('Brillo', .33, .38, .32, .0365), ('BrilloChico', -.37, -.38, .15, .0375)):
            pieza(f'{nom}.{L}', esfera(a + E @ V(dx * rx, dz * rz, 0), (r * rx, r * rx * 1.15, al), E, 12, 5), 'brillo', 0)
def nariz(f, z, rx, rz, al=.026, forma=.35):
    q, m = sobre(f, 0, z); E = marco(m); v, c = esfera(q - m * .006, (rx, rz, al), E, 14, 6)
    w = (v - q) @ E; w[:, 0] *= 1 + np.clip(w[:, 1] / rz, -1, 1) * forma; pieza('Nariz', (q + w @ E.T, c), 'nariz', .007)
def raya(f, pts, nom, g=.0085, mat='boca'):
    P = []
    for i, (x, z) in enumerate(pts):
        p, n = sobre(f, x, z); r = g * (.45 if i in (0, len(pts) - 1) else 1); j = pts[min(i + 1, len(pts) - 1)]; k = pts[max(i - 1, 0)]
        tg = V(j[0] - k[0], 0, j[1] - k[1]); tg /= np.linalg.norm(tg); a = np.cross(tg, n); P.append([p + r * (math.cos(u) * a + math.sin(u) * n) for u in np.arange(6) * math.pi / 3])
    pieza(nom, rejilla(P, None), mat, 0)
def sonrisa(f, z0, ancho=.115, sube=1.9, surco=.06):
    raya(f, [(x, z0 + sube * (abs(x) - .042) ** 2 * (1 if abs(x) > .042 else 2.5)) for x in np.linspace(-ancho, ancho, 15)], 'Boca'); raya(f, [(0, z0 + surco), (0, z0 + surco / 2), (0, z0 + .007)], 'Surco', .006)
def bocaza(f, z, k=1):
    """Boca abierta: escondida (a tamaño cero) mientras el hueso "boca" no la abra."""
    q, m = sobre(f, 0, z); E = marco(m); JUNTAS['boca'] = q
    for nom, dz, rx, rz, al in (('garganta', 0, .062, .048, .016), ('lengua', -.02, .038, .022, .021)): pieza(nom.capitalize(), esfera(q + E @ V(0, dz * k, 0), (rx * k, rz * k, al), E, 14, 6), nom, 0)
def oreja(nom, A, B, frente, ancho, grueso, mat, dentro, hueco=.045, margen=.66, borde=.013):
    """Oreja cóncava de A a B; `ancho(t)` da media anchura y `dentro` es el color interior."""
    A, B = V(*A), V(*B); d = B - A; lar = np.linalg.norm(d); d /= lar; fr = V(*frente); fr -= d * (fr @ d); fr /= np.linalg.norm(fr); up = np.cross(fr, d); P = []; UV = []
    for t in np.linspace(0, 1, 11):
        r = []
        for z in np.arange(14) * 2 * math.pi / 14: u, g = math.cos(z), math.sin(z); r.append(A + d * lar * t + up * ancho(t) * u + fr * (grueso * g * (1 - .6 * t) + hueco * (u * u - .5) * math.sin(math.pi * min(1, t + .1)))); UV.append((t, u, g))
        P.append(r)
    v, c = rejilla(P, None); UV = np.array(UV + [(0, 0, 0), (1, 0, 0)]); z = np.where(UV[:, 2] > -.05, np.hypot((UV[:, 0] - .42) / .42, UV[:, 1] / margen) - 1, .6)
    v, T = pinta(v, c, mat, [(dentro, lambda _: z)]); return objeto(nom, v, T, borde)
def anillo(nom, C, eje, r, alto, grueso, mat, n=24):
    C, eje = V(*C), V(*eje); eje /= np.linalg.norm(eje); a = V(1, 0, 0); b = np.cross(eje, a); P = []
    for t in np.arange(n) * 2 * math.pi / n: q = math.cos(t) * a + math.sin(t) * b; P.append([C + q * r + grueso * math.cos(z) * q + alto * math.sin(z) * eje for z in np.arange(8) * math.pi / 4])
    P.append(P[0]); pieza(nom, rejilla(P, None, False), mat, .010)
def tubos(q, pts, radios):
    """Distancia a un tubo curvo dado por puntos."""
    d = None
    for i in range(len(pts) - 1): t = tubo(q, pts[i], pts[i + 1], radios[i], radios[i + 1]); d = t if d is None else np.minimum(d, t)
    return d
def curva(pts, n):
    """Curva suave que pasa por los puntos dados."""
    P = [V(*p) for p in pts]; P = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]; r = []
    for i in range(n + 1):
        x = i / n * (len(pts) - 1); j = min(int(x), len(pts) - 2); t = x - j; a, b, c, d = P[j:j + 4]; r.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return r
def guardar(nombre, foto=28, borde='#2e1a14'):
    COLORES.setdefault('borde', borde); print('triangulos', nombre, sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'))
    sal = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.dirname(os.path.abspath(sys.modules['__main__'].__file__)); os.makedirs(sal, exist_ok=True)
    tinta(); escena(); mirar(foto); bpy.context.preferences.filepaths.save_version = 0; bpy.ops.wm.save_as_mainfile(filepath=os.path.join(sal, nombre + '.blend'))

# ---------- cuatro patas ----------
def huesos4(cuerpo, cuello, cab, orejas, del_, tras, cola):
    """Esqueleto común. Los puntos de patas y orejas se dan para el lado izquierdo (x > 0)."""
    H = {'cuerpo': (cuerpo, (0, -.17, cuerpo[2]), None), 'cuello': (*cuello, 'cuerpo'), 'cabeza': (tuple(cab), tuple(V(*cab) + V(0, 0, .3)), 'cuello'), 'boca': (tuple(JUNTAS['boca']), tuple(JUNTAS['boca'] + V(0, -.08, 0)), 'cabeza')}
    for i in range(len(cola) - 1): H[f'cola{i + 1}'] = (tuple(cola[i]), tuple(cola[i + 1]), f'cola{i}' if i else 'cuerpo')
    for s, L in ((1, 'L'), (-1, 'R')):
        m = lambda q: (s * q[0], q[1], q[2]); q = JUNTAS[f'ojo.{L}']; H[f'ojo.{L}'] = (tuple(q), tuple(q + V(0, -.08, 0)), 'cabeza'); H[f'oreja.{L}'] = (m(orejas[0]), m(orejas[1]), 'cabeza')
        for n, P in (('del', del_), ('tras', tras)):
            a, b, c = map(m, P); H[f'{n}1.{L}'] = (a, b, 'cuerpo'); H[f'{n}2.{L}'] = (b, c, f'{n}1.{L}'); H[f'{n}3.{L}'] = (c, (c[0], c[1] - .1, c[2] - .03), f'{n}2.{L}')
    return H
def sigue4(n):
    L = n[-1]; return f'ojo.{L}' if n.startswith(('Ojo', 'Brillo')) else f'oreja.{L}' if n.startswith('Oreja') else 'boca' if n in ('Garganta', 'Lengua') else 'cuello' if n.startswith('Collar') else 'cabeza'
def dist(v, c, r=(1, 1, 1)): return np.linalg.norm((v - V(*c)) / V(*r), axis=1)
def lado(v): return np.stack([abs(v[:, 0]), v[:, 1], v[:, 2]], 1)
def onda(v): return .018 * np.sin(v[:, 1] * 17 + v[:, 2] * 9) + .012 * np.sin(v[:, 2] * 23 - v[:, 0] * 11)
CABEZA_APP = '# colores de vista previa: los de la app están en src/mascotas/especies.mjs'
