import { OPCIONES } from './opciones.mjs';
import { texto, nombreAnimal, nombreGesto } from '../idiomas.mjs';
const menu = document.getElementById('menu'), botones = () => [...menu.querySelectorAll('button')];
const nodo = (tipo, dentro = [], atributos = {}) => { const n = document.createElement(tipo); n.append(...dentro); for (const k in atributos) n.setAttribute(k, atributos[k]); return n; };
function icono(d) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); s.append(p); return s; }

jable.oir('menu', (d) => {
  const t = (clave) => texto(d.idioma, clave), g = (id) => nombreGesto(d.idioma, d.especie, id); document.documentElement.lang = d.idioma;
  menu.replaceChildren(nodo('h1', [nombreAnimal(d.idioma, d.especie)]), ...OPCIONES.map((o) => {
    if (!o) return nodo('hr');
    const b = nodo('button', [icono(o.icono), nodo('span', [o.texto(t, g, d), ...(o.nota ? [nodo('small', [o.nota(t)])] : [])])], { type: 'button', role: o.marcada ? 'menuitemcheckbox' : 'menuitem' });
    if (o.marcada) { b.append(nodo('i')); b.setAttribute('aria-checked', !!o.marcada(d)); }
    b.onclick = () => jable.elegir(o.id); return b;
  }));
  const r = menu.getBoundingClientRect(); jable.menuListo({ w: Math.ceil(r.width) + 20, h: Math.ceil(r.height) + 20 });
});
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') return jable.elegir(null);
  const B = botones(), i = B.indexOf(document.activeElement), n = { ArrowDown: i + 1, ArrowUp: i < 0 ? B.length - 1 : i - 1, Home: 0, End: B.length - 1 }[e.key]; if (n === undefined) return;
  e.preventDefault(); B[(n + B.length) % B.length].focus();
});
addEventListener('contextmenu', (e) => e.preventDefault());
