# Verificación

Datos sintéticos. «Emulado» = Chromium con pantalla táctil de 360 o 390 px. «Visor» = el visor de artefactos de Claude ejecutado localmente con servicios simulados.

| Prueba | Web portátil | Artefacto |
|---|---|---|
| Alta, calibración de principiante, referencia de persona con historial | Pasó, emulado | Mismo código |
| Dos perfiles con el mismo alias | Pasó, emulado | Mismo código |
| Inventario irregular, una sola unidad, 4 y 36 kg | Pasó, reglas | Mismo código |
| 12 placas sin kg: se guarda la posición, nunca kg | Pasó, emulado | Mismo código |
| Lector con imagen legible (sintética) y borrosa | Pasó, 10/10 y sin inventar | Pasó, 10/10, emulado y visor |
| Gimnasio típico en kg y lb, corrección por máquina y en plena sesión, sin pisar datos propios | Pasó, emulado | Mismo código |
| Mínimo de 4 y 3 ejercicios por grupo con 20, 45 y 75 min; descansos visibles y ajustables | Pasó, emulado | Mismo código |
| Principiante desactivado, también en perfiles ya guardados | Pasó, emulado | Mismo código |
| Memoria: conexión cortada, base que no abre, sin espacio | Pasó, fallos simulados | Mismo código |
| Memoria bloqueada; visita sin permiso de descarga | No aplica | Pasó, fallos simulados: se copia como texto y se recupera |
| Equipo ausente, «Me quedan 10 min» | Pasó, emulado | Mismo código |
| Subida rechazada; 22 kg propuestos y 20 × 10 hechos | Pasó, emulado | Mismo código |
| Doble toque, cierre tras la segunda serie, fallo de escritura | Pasó, emulado | Mismo código |
| Sesión parcial, sin marcas y completar después | Pasó, emulado | Mismo código |
| 15 sesiones, importar dos veces, sesión 16 | Pasó, emulado | Importación, visor |
| Archivo dañado, versión futura, conflicto | Pasó, emulado | Mismo código |
| 360 y 390 px, teclado (altura reducida), descanso tras bloqueo (reloj adelantado) | Pasó, emulado | Mismo código |
| Bandas: 4 dificultades, rutina completa solo con bandas, serie guardada sin kilos | Pasó, emulado | Mismo código |
| Carga, repeticiones y botón visibles sin desplazar en 360 × 640 y 390 × 760, también descansando | Pasó, emulado | Mismo código |
| Botón Atrás, foco al cerrar, mantener pulsado + | Pasó, emulado | Atrás, visor |
| Fuentes incrustadas, números tabulares, letra al 150 % sin recortes | Pasó, emulado | Fuentes, visor |
| Contraste de texto 4,5:1 en 14 pantallas, claro y oscuro; botones de 48 px | Pasó, medido una vez con un guion aparte | Mismo código |
| Ritmo de descanso en Hoy, propuesta y sesión; biseries alternadas, deshacer y apagarlas a mitad | Pasó, emulado | Mismo código |
| Mat: pregunta una sola vez y ejercicios nuevos | Pasó, emulado | Mismo código |
| Encontrar el peso: seis ejercicios llegan a margen de 2 o menos en la primera sesión, sin series de trabajo de menos de 6 | Pasó, simulado | Mismo código |
| Vuelta tras 3 semanas o más: carga menor, sin pasar de la anterior ese día, 3 series y aviso en Hoy | Pasó, reglas y emulado | Mismo código |
| Otro gimnasio: parte de lo conocido y no dice «Primera vez» | Pasó, reglas y emulado | Mismo código |
| 12 semanas de 3 días: hasta 7 días entre visitas a cada músculo con biseries en 75 min; con biseries en 60 min o corto en 75, desde la semana 3 (antes, hasta 14 días mientras se buscan los pesos). Con descanso normal en 60 min no se cumple y la app lo avisa | Pasó, simulado | Mismo código |
| Falta explicada en una frase; mapa igual al cálculo de series; entrenar lo que falta con un toque | Pasó, reglas y emulado | Mismo código |
| Cinco sesiones iguales de 20 × 9: propuesta concreta y botón para probarla | Pasó, reglas y emulado | Mismo código |
| Cierre con comparación y próximo peso; un toque guarda la serie, con Deshacer y sin duplicar | Pasó, emulado | Mismo código |
| Guardado al reabrir | Pasó, emulado | Pasó, visor |
| Exportar | Pasó, emulado | Pasó con descarga simulada |
| Abrir sin conexión | Pasó por localhost | No aplica |
| Copia antigua en la cuenta (ya no se ofrece) | No aplica | Pasó, servicio simulado |
| Crear perfil, guardar archivo, abrirlo en un navegador vacío y seguir entrenando | Pasó | Abrir y pegar: pasó. Descargar: solo simulado |
| Archivos generados por 1.0, 1.1, 1.2, 1.3, 1.4.1 y 1.7.1 | Pasó: se abren, retoman la sesión y registran otra serie | Mismo código |
| Menú Compartir en la app instalada en iPhone | Simulado | No aplica |
| iPhone o Android físico, cámara real, foto real de placas, bloqueo real de pantalla | **Sin verificar** | **Sin verificar** |
