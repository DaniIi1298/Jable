// Descarga los originales de los sonidos desde sus páginas oficiales a sonidos-originales/.
// Solo hace falta para volver a editarlos: la app ya lleva los clips preparados.
import { mkdir, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';
const DIR = path.join(import.meta.dirname, '..', 'sonidos-originales');
const PLOS = 'https://journals.plos.org/plosone/article/file?type=supplementary&id=10.1371/journal.pone.0225772.s00';
const FIG = 'https://ndownloader.figshare.com/files/', OGA = 'https://opengameart.org/sites/default/files/';
const LISTA = [
  ...['balido', 'chirrido', 'gemido', 'ladrido', 'gruñido', 'bocinazo'].map((n, i) => [`panda-${i + 1}-${n.replace('ñ', 'n')}.wav`, PLOS + (i + 1)]),
  ['panda-rojo-3-chillido.mp4', FIG + '4901317'], ['panda-rojo-4-balido.mp4', FIG + '4901320'], ['panda-rojo-8-trino.mp4', FIG + '4901332'], ['panda-rojo-leyendas.pdf', FIG + '4901335'],
  ['crias-animales.zip', OGA + 'baby-animals_0.zip'], ['t-rex.mp3', OGA + 't-rex_calls_0.mp3'],
  ['hubara-ficha.json', 'https://datadryad.org/api/v2/datasets/doi%3A10.5061%2Fdryad.rd24d'], ['hubara.rar', 'https://datadryad.org/downloads/file_stream/18679'],
];
await mkdir(DIR, { recursive: true });
let mal = 0;
for (const [nombre, url] of LISTA) {
  const f = path.join(DIR, nombre);
  if (await stat(f).then((s) => s.size > 0, () => false)) { console.log('ya está  ', nombre); continue; }
  try {
    const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (Jable; descarga de sonidos libres)' }, signal: AbortSignal.timeout(180000) });
    const b = Buffer.from(await r.arrayBuffer());
    if (!r.ok || (/html/.test(r.headers.get('content-type') ?? ''))) throw new Error(`respuesta ${r.status} ${r.headers.get('content-type')}`);
    await writeFile(f, b); console.log('descargado', nombre, Math.round(b.length / 1024) + ' KB');
  } catch (e) { mal++; console.log('FALLO     ', nombre, '-', e.message); }
}
console.log(mal ? `\nTerminado con ${mal} fallo(s).` : '\nTodo descargado.');
