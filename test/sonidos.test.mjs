import { test } from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readdirSync } from 'node:fs';
import { GRABACIONES } from '../src/sonidos/indice.mjs'; import { DE_SERIE } from '../src/mascotas/especies.mjs';
const dir = new URL('../src/sonidos/', import.meta.url);
test('cada grabación existe, se usa y pertenece a un animal de serie', () => { const usados = new Set(); for (const id in GRABACIONES) { assert.ok(DE_SERIE.some((e) => e.id === id), id); for (const m of Object.values(GRABACIONES[id])) for (const a of m.a) { assert.ok(existsSync(new URL(a + '.ogg', dir)), a); usados.add(a + '.ogg'); } } for (const f of readdirSync(dir)) if (f.endsWith('.ogg')) assert.ok(usados.has(f), 'sin usar: ' + f); });
