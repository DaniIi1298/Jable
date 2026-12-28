"""Convierte un .blend de mascota en el archivo que lee la app (src/mascotas/mallas/<nombre>.mjs).
Con Blender:  blender -b modelos/cabrito/cabrito.blend -P modelos/exportar.py
Con Python:   pip install bpy  y luego  python modelos/exportar.py modelos/cabrito/cabrito.blend"""
import bpy, sys, os, base64, json
import numpy as np
aqui = os.path.dirname(os.path.abspath(__file__))
if sys.argv[-1].endswith('.blend') and not bpy.data.filepath: bpy.ops.wm.open_mainfile(filepath=os.path.abspath(sys.argv[-1]))
nombre = os.path.splitext(os.path.basename(bpy.data.filepath))[0]; esc = bpy.context.scene
S, Z = esc['jable_escala'], esc['jable_adelante']
P = lambda p: (p[0] * S, p[2] * S, -p[1] * S + Z)  # Blender (z arriba) -> app (y arriba, z hacia delante)
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); HU = [b.name for b in arm.data.bones]
mats, pos, nor, hue, pes, col, bor, tri = [], [], [], [], [], [], [], []
for o in sorted((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: o.name):
    m = o.data; m.calc_loop_triangles(); M = o.matrix_world; R = M.to_3x3().inverted().transposed(); visto = {}
    for t in m.loop_triangles:
        nm = m.materials[t.material_index].name
        if nm not in mats: mats.append(nm)
        for i in t.vertices:
            k = (i, nm)
            if k not in visto:
                visto[k] = len(pos); v = m.vertices[i]; n = (R @ v.normal).normalized()
                g = sorted(((x.weight, HU.index(o.vertex_groups[x.group].name)) for x in v.groups if o.vertex_groups[x.group].name in HU), reverse=True)[:4]
                if not g: raise SystemExit(f'{o.name}: el punto {i} no sigue a ningún hueso')
                T = sum(x for x, _ in g); w = [round(x / T * 255) for x, _ in g] + [0] * (4 - len(g)); w[0] += 255 - sum(w)
                pos.append(P(M @ v.co)); nor.append((n[0], n[2], -n[1])); hue.append([h for _, h in g] + [0] * (4 - len(g))); pes.append(w); col.append(mats.index(nm)); bor.append(255 if o.get('borde', 1) > 0 else 0)
            tri.append(visto[k])
if len(pos) > 65535: raise SystemExit('Demasiados puntos para la app')
pos = np.array(pos); q = np.abs(pos).max() / 32767
b = lambda a, t: base64.b64encode(np.asarray(a).astype(t).tobytes()).decode()
d = dict(paso=float(q), huesos={h.name: [[round(x, 4) for x in P(arm.matrix_world @ p)] for p in (h.head_local, h.tail_local)] for h in arm.data.bones}, materiales=mats, vertices=len(pos),
         pos=b(np.round(pos / q), '<i2'), nor=b(np.round(np.array(nor) * 127), 'i1'), hue=b(hue, 'u1'), pes=b(pes, 'u1'), col=b(np.stack([col, bor], 1), 'u1'), tri=b(tri, '<u2'))
sal = os.path.join(aqui, '..', 'src', 'mascotas', 'mallas', nombre + '.mjs'); os.makedirs(os.path.dirname(sal), exist_ok=True)
open(sal, 'w', encoding='utf8', newline='\n').write('// Generado por modelos/exportar.py. No editar a mano.\nexport default ' + json.dumps(d) + ';\n')
print('OK', nombre, len(pos), 'puntos', len(tri) // 3, 'triangulos', len(HU), 'huesos', os.path.getsize(sal) // 1024, 'KB')
