# Distribución de tareas y control de gasto

Versión 0.2.0 · 2026-12-11. Pides algo una vez en una sesión de Claude Code web y recibes un resultado consolidado, aunque distintas piezas las hayan hecho código, otros modelos o Claude.

## Cómo decide (en código, en este orden)

1. **Permiso.** Proyecto reconocido, clasificación de los datos, destino en modo vivo o simulación, ruta habilitable. Sensibilidad desconocida se trata como interna y no sale. Toda llamada a un proveedor externo es una salida, aunque sea gratuita.
2. **Tarea.** Lo mecánico (cálculo, lote de documentos, extracción de texto) se resuelve con código, sin modelo.
3. **Dificultad.** Una subtarea `compleja` solo usa rutas con capacidad demostrada en vivo. Una `decision_critica` deja el trabajo pendiente de revisión independiente.
4. **División.** Solo piezas con entrada y resultado definidos; un documento viaja con todas sus versiones. Máximo dos trabajadores a la vez; ciclos de dependencias rechazados.
5. **Elección.** Entre las rutas permitidas y con calidad suficiente, la de menor costo incremental: código, servidor propio, cuota gratuita externa y, si ninguna sirve, Claude en la sesión. Si una ruta falla por cuota, el trabajo espera; no salta a un proveedor con otras reglas.
6. **Cierre.** Cobertura, faltantes, avisos (simulaciones, identificador de modelo distinto del pedido), evidencia por subtarea y gasto. Claude sintetiza y contrasta.

El modelo propone subtareas y criterios; nunca autoriza una ruta ni un gasto.

## Comandos que existen (verificados en esta versión)

| Para | Comando | Skill |
|---|---|---|
| Planificar sin ejecutar | `estudio tarea planificar --pedido pedido.json` | `/estudio-ia:orquestar` |
| Enviar (o retomar) | `estudio tarea enviar --pedido pedido.json` | `/estudio-ia:orquestar` |
| Consultar y ver qué ejecutó cada pieza | `estudio tarea consultar [trabajo] [--detalle]` | `/estudio-ia:orquestar` |
| Cancelar | `estudio tarea cancelar <trabajo>` | `/estudio-ia:orquestar` |
| Ver consumo | `estudio tarea consumo` | `/estudio-ia:orquestar` o `/estudio-ia:diagnostico` |
| Cotizar sin enviar datos | `estudio tarea cotizar --concepto … --unidades N` | `/estudio-ia:orquestar` |
| Segundo plano | `estudio fondo enviar|ver|cancelar --destino servidor|nube …` | `/estudio-ia:orquestar` |
| Modo directo, sin Claude | `python3 servidor/directo.py …` | — |

`estudio` abrevia `python3 "${CLAUDE_PLUGIN_ROOT}/scripts/estudio.py"`. En lenguaje natural basta con pedirlo: «reparte esto con el menor consumo», «planifica sin ejecutar», «¿qué ejecutó cada tarea?».

## Rutas

| Ruta | Para qué | Estado | Evidencia o motivo |
|---|---|---|---|
| Código local | cálculo, lote, extracción de texto | verificado en vivo | pruebas y demostración del 2026-12-11 |
| NVIDIA Super VL (`nvidia_chat`) | crítica, lectura de imágenes, extracción | verificado en vivo | crítica (2026-12-10) y **visión** (2026-12-11): leyó de una imagen sintética un código y un total que solo estaban en los píxeles. La API devuelve el alias `private/nvidia/nemotron-3.5-super-120b-a12b`, sin «vl»; por eso la visión se probó aparte |
| NVIDIA Ultra (`nvidia_ultra`) | razonamiento complejo | verificado en vivo | 2026-12-11, misma credencial y host: HTTP 200 en 4,8 s; identificador devuelto igual al pedido. Un solo caso sintético: es una prueba de acceso, no una evaluación de calidad |
| NVIDIA Parse | OCR de una página | verificado en vivo | 2026-12-10 |
| Groq `openai/gpt-oss-120b` | objeción independiente | bloqueado (candidata) | sin cuenta ni credencial. Límites publicados 30 RPM / 1.000 RPD / 8K TPM / 200K TPD, pero la página los rotula para el plan Developer; no consta si el nivel gratuito exige tarjeta |
| Cloudflare Gemma 4 (`cloudflare_ai`) | extracción y primera lectura de imágenes | bloqueado (candidata) | sin cuenta. Verificado en documentación: 10.000 neuronas/día gratis, falla sin cobrar al excederse |
| OpenRouter Ultra `:free` | — | no implementada | la ruta directa de NVIDIA ya cubre la prueba |
| Ejecutor en la nube (`nube`) | segundo plano sin máquina | probado en simulación | `nube/pruebas/`; no desplegado |
| Servidor propio (`servidor`) | segundo plano y Nano local | probado en simulación | `servidor/pruebas/`; sin máquina real |
| Wan y ElevenLabs | video y voz | verificado en vivo | nunca se ejecutan solos desde el enrutador: quedan en «requiere aprobación» |

Una ruta candidata no puede ponerse en vivo: `politica.autorizar` lo rechaza. Cloudflare retiró Nemotron 3 Super (`@cf/nvidia/nemotron-3-120b-a12b`) el 20 de noviembre de 2026; no está en el catálogo del plugin. Un HTTP 410 o el error 5028 deshabilita la ruta afectada hasta que alguien la revise (`estudio pausa quitar <ruta>`).

La modalidad de prueba de NVIDIA es solo para evaluación interna con datos públicos o sintéticos; prohíbe producción y datos confidenciales o personales, y NVIDIA puede usar el contenido para mejorar sus modelos. Ni la API ni sus resultados son aptos para producción.

## Gasto

- Modos por proyecto: `solo_gratis` (predeterminado), `cotizar` (propuesta sin enviar datos) y `pago_limitado` (**inactivo**: el tope real está fijado en US$0 en código).
- Una aprobación de gasto tiene forma verificable (titular, proveedor, modelo, proyecto, finalidad, máximo por trabajo, máximo por mes, expiración), pero hoy no activa nada, no cambia permisos de datos y no habilita contratar planes.
- El libro de reservas reserva de forma atómica el máximo antes de una operación facturable y, si el costo real es incierto, conserva la reserva. Con presupuesto real cero no admite ninguna. Las referencias de precio para cotizar están sin verificar: la cotización lo dice y no inventa un total.
- `estudio tarea consumo` separa: uso incluido de Claude (no medible desde el plugin), cuota de cada proveedor (llamadas, tokens, voz, video), gasto incremental (US$0, medido) y costo estimado (ninguno).

Límite conocido: la política es un archivo del repositorio y no impide por sí sola que otro código llame directamente al mismo host con el secreto del entorno. La separación fuerte entre proyectos exige entornos distintos con secretos mínimos.

## Continuidad

Sin un ejecutor persistente, un trabajo depende de la sesión que lo ejecuta. Su estado queda en `.estudio-ia/orquesta/<trabajo>/` (fuera de Git): reenviar el mismo pedido retoma solo lo pendiente. Con un ejecutor en vivo (servidor propio o nube), un trabajo aceptado sobrevive al cierre de la sesión y se recupera con su identificador y la credencial del mismo proyecto. No hay aviso automático a Claude.

## Demostración real (2026-12-11, datos inventados)

Pedido `.estudio-ia/aptos/pedido-demo.json`, trabajo `353c07aa574f7488`: 5 subtareas, 5 hechas, gasto incremental US$0.

| Subtarea | Ruta | Tiempo | Tokens del proveedor |
|---|---|---|---|
| Total 12 × US$20 frente a US$260 → US$240, diferencia US$20 | código | 0,01 s | 0 |
| Equilibrio de US$20 a US$25 → 10 ventas | código | 0,01 s | 0 |
| Objeción a la subida de precio | Super | 4,3 s | 848 |
| Tres escenarios con supuestos | Ultra | 4,3 s | 461 |
| Lectura de una imagen | Super | 1,4 s | 411 |

Hallazgo del cierre: Ultra describió el escenario pesimista (de 12 a 8 unidades) como «reducción del 20 %»; es del 33 %. El ingreso que calculó sí era correcto. Confirma la regla: toda cifra que venga de un modelo se recalcula con código.

## Comparativo entre el flujo habitual y el distribuido: pendiente

Medido (flujo distribuido, una muestra): exactitud por campo 100 % en los dos cálculos y en la lectura de imagen (2 de 2 campos); un error de porcentaje en el texto de Ultra; 5 de 5 entregas aceptadas por criterio; 10 s de tiempo externo; 1.720 tokens de cuota de NVIDIA; cero repeticiones; costo por entrega US$0.

No medido: el mismo pedido resuelto solo por Claude (tiempo, exactitud y consumo del plan), porque el consumo del plan no es visible desde el plugin y una muestra no basta. Hasta tener varias muestras reales de un proyecto, no se afirma ningún ahorro. Recomendación provisional: conservar código local, Super y Ultra; no incorporar Groq ni Cloudflare hasta que haya un límite demostrado que resuelvan.
