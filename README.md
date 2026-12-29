# Jable

**English** | [Español](README.es.md)

![The six animals in Jable](docs/animales.png)

A pet that lives on your Windows desktop and follows your mouse: Canarian houbara, baby goat, panda, T-rex, red panda or Shiba Inu.

- It walks, runs, skids, sits down and falls asleep. Leave it alone and it scratches, yawns or chases its tail.
- It reacts to clicks, the wheel, the volume and mouse shakes. Move the mouse slowly over it to pet it.
- Hold the left click on it to pick it up. You can swing it, throw it and bounce it off the edges of the monitor.
- Right-click it (or its ball) to open its menu: bring out a ball, ask for a trick, make it use its voice or send it to take a nap. You can also turn off the sound, pause it and open the settings from there.
- It chases the ball and hits it on its own. You can pick the ball up and throw it too.
- When you empty the Recycle Bin, it runs over to help and plays with the real icon on your desktop, which then goes back to its place. Each animal does it its own way: the baby goat headbutts it or kicks it. To see it without deleting anything, choose **Play at emptying the bin** in its menu.
- You can turn off each reaction in Settings > Reactions.
- It hides during full-screen games and videos.
- It adapts to the refresh rate of each monitor and uses almost no resources when it is still.
- Every animal has several looks, and you can choose your own colors.
- In English and Spanish: it uses the Windows language, and you can change it in Settings > General.

## Download

[Releases](https://github.com/DaniIi1298/Jable/releases) has two versions for 64-bit Windows:

- **Jable-instalador** (installer): installs for your user only, without administrator rights, with shortcuts and an uninstaller.
- **Jable-portable**: a single file that runs without installing anything.

The app is not digitally signed, so Windows may warn you about an unknown publisher. To open it: **More info > Run anyway**.

To close it, right-click the icon next to the clock and choose Exit. `Ctrl + Alt + J` pauses it.

The app does not connect to the internet. On the keyboard, it only watches the volume keys and the shortcut that pauses it.

## Working with the code

You need Node.js 22 or later.

```
npm install
npm start
```

- `npm test`: tests.
- `npm run medir`: measures CPU and memory for the baby goat with a simulated mouse (a minute and a half).
- `npm run dist`: builds the installer and the portable version in `dist/`.

The code and its comments are written in Spanish.

## Where everything is

| File | What it does |
|---|---|
| `src/motor/pose.mjs` | The pose: numbers that describe the body |
| `src/motor/malla.mjs` | Moves and draws the pets made in Blender |
| `src/motor/rig.mjs` | Shadow and effects, plus a fallback 2D drawing for computers without WebGL |
| `src/motor/polvo.mjs` | Dust and skid marks |
| `src/motor/fisica.mjs` | Physics for when you pick it up, throw it or bounce it |
| `src/motor/cosas.mjs` | The ball, the bin and its papers |
| `src/motor/ritmo.mjs` | How many frames per second are drawn on each monitor |
| `src/mascotas/mallas/` | Models already converted for the app |
| `modelos/` | Blender files |
| `src/motor/clips.mjs` | Bird animations |
| `src/motor/clips4.mjs` | Four-legged animal animations |
| `src/motor/clipsDino.mjs` | Dinosaur animations |
| `src/motor/esqueletos.mjs` | Links each body type to its animations |
| `src/motor/controlador.mjs` | Decides what the pet does based on the mouse. The thresholds are in `AJUSTE` |
| `src/motor/sonidos.mjs` | Plays the voices and synthesizes thumps and rustles |
| `src/sonidos/indice.mjs` | Which recording plays at each moment |
| `src/mascotas/especies.mjs` | The built-in animals (colors, measurements and traits) and the validation of `.jable` files |
| `src/idiomas.mjs` | All the app's texts in Spanish and English |
| `src/overlay/` | Transparent window over the desktop |
| `src/ajustes/` | Settings window |
| `src/menu/` | The pet's menu. The options are in `opciones.mjs` |
| `src/main/papelera.js` | Notices that the Recycle Bin was emptied |
| `src/main/icono-papelera.js`, `icono-dibujo.js`, `fondo.js` | Find the Recycle Bin icon, copy its picture and rebuild the wallpaper behind it |
| `src/main/` (the rest) | Electron: windows, global mouse, pointer, tray and shortcut |
| `herramientas/modelo.html`, `polvo.html` | Pages for viewing the poses and the skid (serve them with a local server) |
| `herramientas/juego.html` | Frame strips of the throws, the ball and the bin |
| `herramientas/icono.html` | Draws the app icon |
| `herramientas/bajar-sonidos.mjs` | Downloads the original recordings, only needed to edit them again |

## Blender pets

After changing a model, convert it for the app:

```
blender -b modelos/cabrito/cabrito.blend -P modelos/exportar.py
```

The bones must keep their names. `modelos/cabrito/cabrito.py` rebuilds the model from scratch and erases anything edited by hand in the `.blend` file.

## Hiding the pointer

`src/main/puntero.js` only hides it while `guardian.js` is alive. This is a separate process that brings the pointer back when the app disappears.
If the pointer still does not come back, run `restaurar-puntero.bat`.

## Adding toys and options to the menu

1. Add a line to `src/menu/opciones.mjs`.
2. Add its text to `src/idiomas.mjs`, in both languages.
3. Write what it does in `elegir()`, in `src/motor/controlador.mjs`. If it belongs to the app and not to the pet, use `elegir()` in `src/main/main.js`.

## Creating another pet

Copy `ejemplo-avutarda-nocturna.jable` (bird) or `ejemplo-shiba-kuro.jable` (four legs), change the colors and proportions (from 0.6 to 1.5) and drop it onto the settings window.

The field names are in Spanish and must stay that way:

| Field | Meaning |
|---|---|
| `formato` | File format, always `1` |
| `id` | Unique identifier: lowercase letters, numbers and hyphens |
| `nombre` | The name shown in the app, up to 40 characters |
| `base` | The animal it starts from: `hubara`, `panda`, `cabrito` (baby goat), `panda-rojo` (red panda), `shiba` or `t-rex`. If omitted, `hubara` |
| `colores` | Colors, as `#rrggbb` |
| `proporciones` | Proportions |

Anything you leave out is inherited from the base animal.
The color and proportion names for each animal are in `src/mascotas/especies.mjs`.

## Languages

The texts are in `src/idiomas.mjs`, and `npm test` fails if a language is missing any of them. Pets you add keep the name in their file.

## Decisions worth remembering

- Alt+Tab, Start and Search live in a Windows layer that a normal app cannot reach. While they are open, the Windows pointer is shown.
- The pet does not appear in screenshots or screen sharing unless you change it in Settings > General.
- Settings and added pets are stored in `%APPDATA%\jable`.
- The timings and speeds of everything it does are in `AJUSTE`, in `src/motor/controlador.mjs`. Gravity and bounces are in `FISICA`, in `src/motor/fisica.mjs`.
- Clicks go through to the programs underneath, except when the mouse is on the pet or on the ball.
- Jable never deletes anything from the Recycle Bin. It only counts its items when File Explorer asks for confirmation and just after. Restoring files does not trigger the animation, and neither does emptying the bin when Windows does not ask for confirmation.
- The Recycle Bin icon never really moves: the app covers it with the wallpaper and animates a copy. With an animated wallpaper it cannot be covered, so you see both. If the icon is not on the desktop, a drawn bin appears near the mouse.
- The houbara does not use recordings: its voice is synthesized in the app.

## Credits

The sounds and their licenses are listed in [SOUND-CREDITS.md](SOUND-CREDITS.md).
