# Entrenador de hipertrofia

App independiente del plugin de la raíz. JavaScript sin dependencias en ejecución; un solo código para dos salidas (`dist/artefacto`, `dist/web`).

- `src/config.js` parámetros y versiones · `catalogo.js` ejercicios y guías · `figuras.js` ilustraciones SVG · `cargas.js` inventario y tablas · `motor.js` siguiente carga · `plan.js` sesión, semana, tiempo y sustitutos · `mapa.js` mapa muscular · `datos.js` sesiones, progreso, importar/exportar · `almacen.js` persistencia · `nube.js` copia antigua en la cuenta (no se ofrece) · `lector.js` OCR · `ui-*.js` interfaz.
- `construir.mjs` quita `import`/`export` y envuelve cada módulo. Exporta **un nombre por línea** (`export const A = …;`) y respeta `ORDEN`.
- Tras cualquier cambio: `npm run probar`, `npm run construir`, `npm run probar:ui`.
- `npm run web` copia `dist/web` a `docs/entrenador` del repositorio (GitHub Pages: `https://andrescarriel.github.io/estudio-ia/entrenador/`). Ahí es público: nunca datos reales. No cambies esa ruta ni el nombre de la base: ahí vive el historial de cada persona.
- Si cambias una regla de carga, sube `VERSION_REGLAS`; si cambias la forma de los datos, sube `VERSION_ESQUEMA` y migra en `validar`.

Reglas que no se rompen:
- Nunca convertir una posición de placa en kilos ni recomendar una carga fuera del inventario. Lo típico (`TIPICO`, `tipico`, `tip`) es un punto de partida: se marca «por revisar», se muestra con ≈ y nunca pisa lo registrado.
- La rutina propuesta nunca baja de 4 ejercicios por grupo grande y 3 por pequeño por falta de tiempo.
- Las explicaciones son una guía general y simple para quien ya entrena, no un entrenador personal: colocación, dos errores y cuándo parar. Lo básico (`BASICO`) y el detalle largo salen solo con el modo principiante.
- Principiante desactivado salvo que la persona lo active (`principianteElegido`).
- Mostrar «Serie guardada» solo cuando la escritura terminó.
- Sin datos personales reales en código, demos o pruebas. Sin fotos guardadas. Nada sale del dispositivo sin que la persona lo active.
- Bandas (`k: 'banda'`, `ix` 0–3): solo dificultad, nunca kilos ni porcentaje.
- Descanso (`CFG.ritmos`): «Corto» y «Biseries» ahorran tiempo, nunca quitan ejercicios ni series. Las parejas llevan el mismo `par`, las arma `emparejar` (músculos opuestos primero) y se rehacen con `juntar()` tras editar la lista. Un ajuste hecho en esos modos no cambia el descanso normal.
- La semana (`sugerirFoco`, `ordenar`, `planSemana`) usa rutinas de `FOCOS`; si un músculo no entra o espera más de 7 días, se dice y se ofrece el cambio más pequeño que lo resuelve. Una falta se explica en una frase, sin culpa.
- Tras una pausa nunca se pasa ese día de la carga anterior, y no hay series extra.
- Una serie se guarda con un toque en «¿cuántas más podías?»; siempre con «limpia» a la vista, «Deshacer» y 700 ms sin repetir.
- El respaldo es un archivo (`A.exportar`, «Abrir mi archivo»), sin cuenta. Nunca prometer guardado automático en archivo; si `downloads` da `null` (visitas al enlace desde fuera), `S.sinArchivos` cambia los textos a copiar.
- Tipografía solo con los tokens de `:root` en `estilo.css`: Barlow Condensed 700–800 en títulos, récords y métricas de portada; Inter en lo demás; pesos, repeticiones, series y cronómetros en Inter tabular. Nada de `px` en letras, ni mayúsculas sostenidas. Las preguntas usan `h2.preg` (16/600).
- La técnica se abre siempre con ícono (i) y el texto «Cómo se hace». En la serie, carga, repeticiones y botón deben verse sin desplazar.
- En el visor de artefactos, `fetch` recibe texto, no objetos `URL`; no hay `alert`, `<a download>` ni service worker.
- No decir que algo se probó en un teléfono físico si fue emulación.
