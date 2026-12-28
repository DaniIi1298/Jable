// Proceso aparte. Si la app desaparece por lo que sea (cierre, fallo, "Finalizar tarea"),
// se corta la tubería que los une y este proceso devuelve el puntero de Windows.
const win = require('./windows.js').cargar();
let hecho = false;
const fin = () => { if (hecho) return; hecho = true; try { win?.restaurar(); win?.mostrarTodo(true); } finally { process.exit(0); } };
process.stdin.on('end', fin); process.stdin.on('close', fin); process.stdin.on('error', fin);
process.stdin.resume();
process.stdout.write('listo\n');
