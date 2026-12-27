# Fuentes consultadas y límites

| Fuente | Qué se leyó | Uso |
|---|---|---|
| ACSM, posición sobre entrenamiento de fuerza, 2026 (PubMed 41843416) | Resumen, por la API de NCBI | Unas 10 o más series semanales por grupo favorecen la hipertrofia; no hace falta llegar al fallo de forma sistemática; el tipo de equipo influye poco |
| López y otros, 2021 (PubMed 33433148) | Resumen, por la API de NCBI | La hipertrofia ocurre con un rango amplio de cargas |
| [Zhang y otros, 2025](https://pubmed.ncbi.nlm.nih.gov/39903375/) (metaanálisis de superseries) | Resumen, por la API de NCBI | Biseries: menos tiempo con adaptaciones similares; mejor con músculos opuestos; repetir músculo reduce el volumen. Cansan más |
| [Singer y otros, 2024](https://pubmed.ncbi.nlm.nih.gov/39205815/) (metaanálisis de descansos) | Resumen, por la API de NCBI | Ventaja pequeña de descansar más de 60 s y sin diferencias claras por encima de 90 s: por eso «Corto» queda entre 60 y 90 s |
| Claude, documentación de artefactos | Página, lectura parcial | Límites del visor y almacenamiento |
| Mayo Clinic, técnica con pesas | **Solo fragmentos del buscador**: la página bloqueó el acceso | Soltar el aire en el esfuerzo. Pendiente de leer completa |

Interfaz (páginas leídas el 27-12-2026 mediante un resumen por página, no palabra por palabra):

| Fuente | Uso |
|---|---|
| W3C, [tamaño mínimo del objetivo](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) y web.dev, [objetivos táctiles](https://web.dev/articles/accessible-tap-targets) | Botones de 48 px o más |
| W3C, [contraste no textual](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) (lectura parcial) | Bordes de campos y botones a 3:1 |
| W3C, [mensajes de estado](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html) | «Serie guardada» y fin del descanso se anuncian sin mover el foco |
| NN/g, [íconos](https://www.nngroup.com/articles/icon-usability/) (2014) | La (i) siempre acompaña a «Cómo se hace» |
| NN/g, [pasos + y −](https://www.nngroup.com/articles/input-steppers/) | Horizontal, límite atenuado, mantener pulsado para repetir y campo editable |
| NN/g, [divulgación progresiva](https://www.nngroup.com/articles/progressive-disclosure/) (2006) | Lo secundario queda plegado; no más de dos niveles |
| NN/g, [hojas inferiores](https://www.nngroup.com/articles/bottom-sheet/) | «Cerrar» visible y botón Atrás del teléfono |
| NN/g, [diez heurísticas](https://www.nngroup.com/articles/ten-usability-heuristics/) | Estado visible, deshacer y salida clara |
| Baymard, [teclados táctiles](https://baymard.com/blog/mobile-touch-keyboards) (2015) | Teclado numérico y sin autocorrección en nombres |

Tipografías [Barlow](https://github.com/jpt/barlow) e [Inter](https://rsms.me/inter/), licencia OFL en `src/fuentes/`. Son subconjuntos latinos obtenidos de los paquetes `@fontsource/barlow-condensed` y `@fontsource-variable/inter` 6.0.0.

## Preferencia de producto, no conclusión científica

- Trabajar entre 6 y 12 repeticiones, 3 series de base y 4 ejercicios por grupo grande o 3 por pequeño.
- Umbrales del motor: repeticiones para subir, salto máximo, porcentaje de vuelta tras una pausa. Son conservadores y están en `src/config.js`.
- Mínimo de ejercicios por rutina aunque falte tiempo, y descansos sugeridos de 1:15 a 2:30 entre series y 2:00 entre ejercicios.
- Pesos típicos del gimnasio inicial: valores orientativos elegidos para esta app, no medidos ni tomados de un fabricante.
- Bandas elásticas: cuatro dificultades sin equivalencia en kilos, porque la tensión cambia con la marca y el estiramiento. Se piden dos sesiones completas antes de pasar a la siguiente.
- Tiempos exactos de «Corto» y «Biseries» (15 s para cambiar, 1:30 al pasar de ejercicio) y las 25 guías nuevas de mat y bandas.
- Contar la mitad de las series indirectas y tomar 5 series semanales como referencia para cuádriceps, isquiotibiales y glúteos, dentro de las 10 de piernas.
- Cómo se busca el peso (tamaño de cada prueba y de dónde se parte) y cuánto se baja tras una pausa: 10, 20 o 30 % según duró. Usa la fórmula de Epley solo como freno, nunca como marca personal.
- Avisar de estancamiento a las 5 sesiones iguales y proponer bajar un escalón, subir o añadir repeticiones según lo que sobraba.
- Procurar que cada músculo vuelva en 7 días o menos: es orden y comodidad; con las mismas series totales, la frecuencia importa poco ([Schoenfeld y otros, 2019](https://pubmed.ncbi.nlm.nih.gov/30558493/), resumen por la API de NCBI).

Las cargas ligeras también pueden desarrollar músculo. Las guías e ilustraciones son propias y **no han sido revisadas por un profesional de la salud o del ejercicio**. La app no diagnostica ni rehabilita.
