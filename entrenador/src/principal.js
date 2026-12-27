import { arrancar, escuchar } from './ui-base.js';
import { tic } from './ui-entreno.js';
import { htmlPlantillas } from './ui-gym.js';
import { revisar } from './ui-resto.js';
void [tic, htmlPlantillas, revisar];
escuchar();
arrancar().catch(e => { console.error(e); document.getElementById('app').textContent = 'No se pudo abrir el entrenador: ' + e.message; });
