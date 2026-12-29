# Jable

[English](README.md) | **Español**

![Los seis animales de Jable](docs/animales.png)

Una mascota que vive en tu escritorio de Windows y sigue al ratón: hubara canaria, cabrito, panda, T-rex, panda rojo o shiba inu.

- Camina, corre, derrapa, se sienta y se duerme. Si la dejas sola, se rasca, bosteza o se persigue la cola.
- Reacciona a los clics, la rueda, el volumen y las sacudidas del ratón. Pásale el ratón despacio por encima para acariciarla.
- Se esconde con juegos y vídeos a pantalla completa.
- Se adapta a los hercios de cada monitor y casi no gasta cuando está quieta.
- Cada animal tiene varios aspectos y colores a tu gusto.
- En español y en inglés: usa el idioma de Windows y se puede cambiar en Ajustes > General.

## Descargar

En [Releases](https://github.com/DaniIi1298/Jable/releases) hay dos versiones para Windows de 64 bits:

- **Jable-instalador**: se instala en tu usuario, sin permisos de administrador, con accesos directos y desinstalador.
- **Jable-portable**: un único archivo que se abre sin instalar nada.

La app no lleva firma digital, así que Windows puede avisar de que el editor es desconocido. Para abrirla: **Más información > Ejecutar de todas formas**.

Se cierra desde el icono junto al reloj (clic derecho, Salir). `Ctrl + Alt + J` la pausa.

La app no se conecta a internet. Del teclado solo mira las teclas de volumen y el atajo para pausarla.

## Trabajar con el código

Necesitas Node.js 22 o superior.

```
npm install
npm start
```

- `npm test`: pruebas.
- `npm run medir`: mide CPU y memoria del cabrito con un ratón simulado (un minuto y medio).
- `npm run dist`: crea el instalador y la versión portable en `dist/`.

## Dónde está cada cosa

| Archivo | Qué hace |
|---|---|
| `src/motor/pose.mjs` | La pose: números que describen el cuerpo |
| `src/motor/malla.mjs` | Mueve y dibuja las mascotas hechas en Blender |
| `src/motor/rig.mjs` | Sombra y efectos, y un dibujo 2D de reserva por si el equipo no tiene WebGL |
| `src/motor/polvo.mjs` | Polvo y marcas de frenada |
| `src/motor/ritmo.mjs` | Cuántas imágenes por segundo se dibujan en cada monitor |
| `src/mascotas/mallas/` | Modelos ya convertidos para la app |
| `modelos/` | Archivos de Blender |
| `src/motor/clips.mjs` | Animaciones de las aves |
| `src/motor/clips4.mjs` | Animaciones de los animales de cuatro patas |
| `src/motor/clipsDino.mjs` | Animaciones del dinosaurio |
| `src/motor/esqueletos.mjs` | Une cada tipo de cuerpo con sus animaciones |
| `src/motor/controlador.mjs` | Decide qué hace según el ratón. Los umbrales están en `AJUSTE` |
| `src/motor/sonidos.mjs` | Reproduce las voces y sintetiza golpes y roces |
| `src/sonidos/indice.mjs` | Qué grabación suena en cada momento |
| `src/mascotas/especies.mjs` | Los animales de serie (colores, medidas y rasgos) y la validación de archivos `.jable` |
| `src/idiomas.mjs` | Todos los textos de la app en español y en inglés |
| `src/overlay/` | Ventana transparente sobre el escritorio |
| `src/ajustes/` | Ventana de ajustes |
| `src/main/` | Electron: ventanas, ratón global, puntero, bandeja y atajo |
| `herramientas/modelo.html`, `polvo.html` | Hojas para ver las poses y el derrape (sírvelas con un servidor local) |
| `herramientas/icono.html` | Dibuja el icono de la app |
| `herramientas/bajar-sonidos.mjs` | Descarga las grabaciones originales, solo para volver a editarlas |

## Mascotas de Blender

Tras cambiar un modelo, conviértelo para la app:

```
blender -b modelos/cabrito/cabrito.blend -P modelos/exportar.py
```

Los huesos deben conservar sus nombres. `modelos/cabrito/cabrito.py` rehace el modelo desde cero y borra lo editado a mano en el `.blend`.

## Ocultar el puntero

`src/main/puntero.js` solo lo oculta si está vivo `guardian.js`, un proceso aparte que lo devuelve cuando la app desaparece.
Si aun así no volviera, ejecuta `restaurar-puntero.bat`.

## Crear otra mascota

Copia `ejemplo-avutarda-nocturna.jable` (ave) o `ejemplo-shiba-kuro.jable` (cuatro patas), cambia los colores y las proporciones (de 0.6 a 1.5) y suéltalo en la ventana de ajustes.

`base` dice de qué animal parte: `hubara`, `panda`, `cabrito`, `panda-rojo`, `shiba` o `t-rex`. Lo que no pongas se hereda de él.
Los nombres de colores y proporciones de cada animal están en `src/mascotas/especies.mjs`.

## Idiomas

Los textos están en `src/idiomas.mjs`, y `npm test` avisa si a un idioma le falta alguno. Las mascotas añadidas conservan el nombre de su archivo.

## Decisiones que conviene recordar

- Alt+Tab, Inicio y Buscar están en una capa de Windows inalcanzable para una app normal. Mientras están abiertos se muestra el puntero de Windows.
- La mascota no sale en capturas ni al compartir pantalla, salvo que se cambie en Ajustes > General.
- Los ajustes y las mascotas añadidas se guardan en `%APPDATA%\jable`.
- Los tiempos y velocidades de todo lo que hace están en `AJUSTE`, en `src/motor/controlador.mjs`.
- La hubara no usa grabaciones: su voz se sintetiza en la app.

## Créditos

Los sonidos y sus licencias están en [CREDITOS-SONIDOS.md](CREDITOS-SONIDOS.md).
