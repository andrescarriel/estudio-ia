// Preferencias del producto. Todo lo ajustable vive aquí; cambia VERSION_REGLAS si alteras el motor.
export const VERSION_REGLAS = '2.1.0';
export const VERSION_ESQUEMA = 1;
export const VERSION_APP = '1.8.0';
export const CFG = {
  toleranciaTiempo: .05, // la estimación puede pasarse 5 % sin pedir una decisión
  repsMin: 6, repsMax: 12,
  subrangos: { compuesto: [6, 10], general: [8, 12], aislado: [10, 12] },
  seriesMin: 3, seriesMax: 5, seriesBase: 3,
  minEjerciciosGrande: 4, minEjerciciosPequeno: 3,
  gruposGrandes: ['pecho', 'espalda', 'piernas'],
  gruposPequenos: ['biceps', 'triceps', 'hombros', 'pantorrillas', 'gluteos', 'cuadriceps', 'isquios', 'abdomen'],
  mancuernaMin: 4, mancuernaMax: 36,
  rirObjetivo: [1, 3], rirMinSubir: 1,
  saltoRevision: 0.10,          // un salto mayor pide una comprobación antes de adoptarlo
  saltoDesproporcionado: 0.25,  // un salto mayor pide consolidar más antes de comprobar
  exposicionesParaSubir: { principiante: 2, regreso: 2, intermedio: 1, avanzado: 1 },
  exposicionesSaltoGrande: 3,
  sesionesEstancado: 5, // sesiones seguidas con la misma carga y sin una repetición más, para proponer un cambio
  diasPausa: 21, diasAntecedenteViejo: 60,
  // Vuelta tras una pausa: [días hasta, parte de la carga anterior, posiciones menos si no hay kilos]. Ese día no se supera la carga anterior.
  vuelta: [[42, .9, 1], [90, .8, 2], [Infinity, .7, 3]],
  // Búsqueda del peso: cuánto subir según las que sobraron en la serie de prueba, y dónde empezar con experiencia (parte de la escalera).
  busqueda: { muchas: 1.6, muchasDespues: 1.33, varias: 1.13, maxPruebas: 7, inicioComp: .15, inicioAisl: .1, inicioMancuerna: 2, otroLugar: .7, otraUnidad: .95, previstasComp: 5, previstasAisl: 4 },
  horasRecuperacion: 48, seriesSemanaObjetivo: 10, seriesSubObjetivo: 5, seriesSemanaMax: 20, factorIndirecto: 0.5,
  tiempo: { preparacionMin: 4, preparacionCortaMin: 3, segPorRep: 4, cambioLado: 12, transicion: 120, seriesAprox: 1, repsAprox: 8, descansoAprox: 45 },
  descanso: { compuesto: 120, aislado: 75, barra: 150, min: 30, max: 300 }, descansoExtra: 30,
  // Descansar menos: topes en segundos. En biserie se cambia de ejercicio y se descansa al terminar los dos.
  ritmos: { corto: { compuesto: 75, aislado: 60, barra: 90, transicion: 90 }, biserie: { compuesto: 90, aislado: 60, barra: 120, transicion: 90 } }, cambioBiserie: 15,
  edadMinima: 18, sesionesPorPagina: 15,
};
export const NIVELES = { principiante: 'Principiante', intermedio: 'Intermedio', avanzado: 'Avanzado', regreso: 'Regreso tras una pausa' };
export const RITMOS = { normal: ['Normal', 'Lo sugerido entre series y 2:00 al cambiar de ejercicio.'], corto: ['Corto', 'Cerca de 1:00 entre series y 1:30 al cambiar de ejercicio. Pueden salir menos repeticiones.'], biserie: ['Biseries', 'Dos ejercicios seguidos, descansas al terminar los dos y 1:30 antes de los siguientes.'] };
export const GRUPOS = { pecho: 'Pecho', espalda: 'Espalda', piernas: 'Piernas', hombros: 'Hombros', biceps: 'Bíceps', triceps: 'Tríceps', pantorrillas: 'Pantorrillas', cuadriceps: 'Cuádriceps', isquios: 'Isquiotibiales', gluteos: 'Glúteos', abdomen: 'Abdomen' };
// Subgrupos que ya pertenecen a «piernas»: nunca se suman dos veces.
export const SUB_PIERNAS = ['cuadriceps', 'isquios', 'gluteos'];
// Lo que la semana tiene que cubrir. Glúteos, cuádriceps e isquiotibiales van dentro de «piernas».
export const GRUPOS_SEMANA = ['pecho', 'espalda', 'piernas', 'hombros', 'biceps', 'triceps', 'pantorrillas', 'abdomen'];
export const FOCOS = {
  completo: { n: 'Cuerpo completo', g: ['piernas', 'espalda', 'pecho'] },
  torso: { n: 'Torso', g: ['pecho', 'espalda'] },
  pierna: { n: 'Piernas', g: ['piernas'] },
  empuje: { n: 'Empuje', g: ['pecho', 'hombros', 'triceps'] },
  tiron: { n: 'Tirón', g: ['espalda', 'biceps'] },
  brazos: { n: 'Brazos', g: ['biceps', 'triceps'] },
  pecho_triceps: { n: 'Pecho y tríceps', g: ['pecho', 'triceps'] },
  inferior: { n: 'Piernas y pantorrillas', g: ['piernas', 'pantorrillas'] },
  hombros_brazos: { n: 'Hombros y brazos', g: ['hombros', 'biceps', 'triceps'] },
  // «aparte»: los usa el plan semanal; no llenan la lista para elegir a mano
  inferior_abd: { n: 'Piernas, pantorrillas y abdomen', g: ['piernas', 'pantorrillas', 'abdomen'], aparte: 1 },
  pierna_abd: { n: 'Piernas y abdomen', g: ['piernas', 'abdomen'], aparte: 1 },
  hombros_brazos_abd: { n: 'Hombros, brazos y abdomen', g: ['hombros', 'biceps', 'triceps', 'abdomen'], aparte: 1 },
  hombros_abd: { n: 'Hombros y abdomen', g: ['hombros', 'abdomen'], aparte: 1 },
  pierna_hombros: { n: 'Piernas y hombros', g: ['piernas', 'hombros'], aparte: 1 },
  pierna_hombros_abd: { n: 'Piernas, hombros y abdomen', g: ['piernas', 'hombros', 'abdomen'], aparte: 1 },
  pierna_hombros_pant: { n: 'Piernas, hombros y pantorrillas', g: ['piernas', 'hombros', 'pantorrillas'], aparte: 1 },
  brazos_abd: { n: 'Brazos y abdomen', g: ['biceps', 'triceps', 'abdomen'], aparte: 1 },
  brazos_pant: { n: 'Brazos y pantorrillas', g: ['biceps', 'triceps', 'pantorrillas'], aparte: 1 },
  brazos_pant_abd: { n: 'Brazos, pantorrillas y abdomen', g: ['biceps', 'triceps', 'pantorrillas', 'abdomen'], aparte: 1 },
  pant_abd: { n: 'Pantorrillas y abdomen', g: ['pantorrillas', 'abdomen'], aparte: 1 },
  ...Object.fromEntries(['pecho', 'espalda', 'hombros', 'biceps', 'triceps', 'pantorrillas', 'cuadriceps', 'isquios', 'gluteos', 'abdomen'].map(g => [g, { n: GRUPOS[g], g: [g] }])),
};
export const MOVIMIENTOS = { sobre_cabeza: 'Empujes por encima de la cabeza', bisagra: 'Inclinar el tronco con carga (bisagra)', sentadilla: 'Sentadillas y zancadas profundas', suelo: 'Acostarme en el suelo', apoyo_manos: 'Apoyar el peso en las manos', colgarse: 'Colgarme de una barra' };
export const ZONAS = { hombro: 'Hombro', codo: 'Codo', muneca: 'Muñeca', lumbar: 'Espalda baja', cuello: 'Cuello', cadera: 'Cadera', rodilla: 'Rodilla', tobillo: 'Tobillo' };
// Punto de partida orientativo (elección del producto, no una medida): la persona corrige lo que no coincida.
export const TIPICO = {
  kg: { mancuernas: [4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30], barra: 20, barra_ez: 10, discos: [[1.25, 4], [2.5, 4], [5, 4], [10, 4], [15, 2], [20, 4]], placa: 5 },
  lb: { mancuernas: [10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70], barra: 45, barra_ez: 20, discos: [[2.5, 4], [5, 4], [10, 4], [25, 4], [35, 2], [45, 4]], placa: 10 },
  placas: { maq_press_hombro: 16, maq_curl: 16, polea: 16, polea_doble: 16, otras: 20 },
  angulos: [0, 30, 45, 60, 90], curl: 'sentado',
};
// Dificultad, no color: cada marca usa sus propios colores.
export const BANDAS = ['ligera', 'media', 'fuerte', 'extra fuerte'];
export const EQUIPOS = {
  peso_corporal: { n: 'Peso corporal', cat: 'Básico' },
  mancuernas: { n: 'Mancuernas', cat: 'Peso libre' },
  barra: { n: 'Barra recta', cat: 'Peso libre' },
  barra_ez: { n: 'Barra EZ', cat: 'Peso libre' },
  jaula: { n: 'Jaula o soportes', cat: 'Peso libre' },
  banco_plano: { n: 'Banco plano', cat: 'Bancos y mat' },
  banco_ajustable: { n: 'Banco ajustable', cat: 'Bancos y mat' },
  mat: { n: 'Mat o colchoneta', cat: 'Bancos y mat' },
  maq_jalon: { n: 'Jalón al pecho', cat: 'Máquinas', placas: 1 },
  maq_press_pecho: { n: 'Press de pecho', cat: 'Máquinas', placas: 1 },
  maq_press_hombro: { n: 'Press de hombros', cat: 'Máquinas', placas: 1 },
  maq_extension: { n: 'Extensión de rodilla', cat: 'Máquinas', placas: 1 },
  maq_curl: { n: 'Flexión de rodilla', cat: 'Máquinas', placas: 1 },
  prensa: { n: 'Prensa de piernas', cat: 'Máquinas', placas: 1, discos: 1 },
  smith: { n: 'Máquina Smith', cat: 'Máquinas', discos: 1 },
  pec_deck: { n: 'Pec deck (contractora)', cat: 'Máquinas', placas: 1 },
  remo_maq: { n: 'Remo en máquina', cat: 'Máquinas', placas: 1 },
  remo_polea_baja: { n: 'Remo sentado en polea', cat: 'Máquinas', placas: 1 },
  polea: { n: 'Polea ajustable (alta y baja)', cat: 'Máquinas', placas: 1 },
  polea_doble: { n: 'Poleas cruzadas', cat: 'Máquinas', placas: 1 },
  bandas: { n: 'Bandas elásticas', cat: 'Bandas elásticas' },
  barra_dominadas: { n: 'Barra de dominadas', cat: 'Otros' },
  paralelas: { n: 'Barras paralelas', cat: 'Otros' },
  accesorio_neutro: { n: 'Agarre cerrado para polea', cat: 'Otros' },
};
