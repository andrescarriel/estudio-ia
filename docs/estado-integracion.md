# Estado de la integración estudio-ia

Actualizado: 2026-12-11 · versión 0.2.0 · rama de instalación `claude/wizardly-mendel-1suo0o` · sin secretos en este archivo.

**Frase para reanudar en una sesión nueva:** «Lee `docs/estado-integracion.md` en la rama `claude/wizardly-mendel-1suo0o` de `andrescarriel/estudio-ia`, ejecuta el diagnóstico con sondeo y continúa desde "Siguiente acción" sin repetir lo ya instalado.»

## Diagnóstico de partida

- Repositorio vacío al empezar: no había `CLAUDE.md`, `AGENTS.md`, agentes, enrutador, auditor ni compuertas previas que preservar **en este repositorio**. Los de otros proyectos (LÜM, Estantiva, senda-wellness) no son accesibles desde aquí y no se tocaron.
- Sesión: Claude Code 2.1.341 en entorno web `estudio-IA` (personal, red sin restricción, sin variables, sin script de inicio, **sin Network secrets**). Python 3.13, FFmpeg 6.1, SQLite con FTS5, openpyxl y pypdf presentes.
- Plugin de cuenta ya cargado en la sesión: `lum-consejo` (no se modificó). No se detectaron restricciones administradas que impidan plugins.
- Distinción: *instrucciones escritas* = este repositorio; *herramientas detectadas* = las anteriores; *conexiones probadas* = tabla siguiente.

## Estado por función

| Función | Estado | Evidencia | Costo | Paso manual mínimo |
|---|---|---|---|---|
| Política, presupuesto US$0 y privacidad en código | probada en simulación | 37 pruebas sin red (`tests/`) + denegación real por clasificación (salida 3, nada enviado) | 0 | — |
| Documentos y recálculo (12 × US$20 vs. US$260 → US$240, diferencia US$20) | verificada en vivo (local) | prueba `Reporte` y `estudio doc recalcular` | 0 | — |
| Caso de precio y mapa de proceso (objeción comprobable, condición de revisión, excepción con dueño) | probada en simulación | pruebas `Calidad` con datos sintéticos | 0 | — |
| Memoria local por proyecto (versiones, estados, búsqueda, hash) | verificada en vivo (local) | pruebas `Memoria` | 0 | — |
| Edición con FFmpeg (maqueta rotulada, montaje, subtítulos, verificación) | verificada en vivo (local) | MP4 de 6 s 1280×720 con pista de subtítulos; fotograma inspeccionado | 0 | — |
| Nemotron Super VL (crítica) | **verificada en vivo** | llamada real `5c4e37d5…` con datos sintéticos: HTTP 200, 7,2 s, 961 tokens, estructura completa (alternativas, objeción, supuesto frágil, refutación, experimento). El modelo que responde se identifica como `private/nvidia/nemotron-3.5-super-120b-a12b` | cuota gratuita de evaluación (40 rpm); sin cargo | — |
| Nemotron Parse (OCR) | **verificada en vivo** | llamada real `01500b5b…` con una página PNG sintética: HTTP 200 en 0,8 s; leyó «Unidades 12», «Precio unitario US$20», «Total declarado US$260» | cuota gratuita; sin cargo | — |
| Wan 2.2 imagen a video (`wan_i2v`) | **verificada en vivo** | 2026-12-11 02:43 UTC, Space `zerogpu-aoti/wan2-2-fp8da-aoti-faster` autorizado por el usuario: clip `f5f1475c…` de 2,06 s, 832×480, h264, 16 fps, generado en 14 s desde una imagen sintética; MP4 validado con ffprobe y fotogramas revisados | ZeroGPU gratuito de la cuenta; consumo exacto no visible desde aquí | ninguno |
| Wan 2.2 texto a video (`wan`) | **bloqueada** | Space `KingNish/wan2-2-fast`: token aceptado, pero el Space termina con `RuntimeError` a los ~9 s (2 intentos el 2026-12-10). Ningún MP4. Causa interna no visible | — | usar `wan_i2v` con una imagen inicial; reintentar este Space solo si el usuario lo pide |
| Voz ElevenLabs | **verificada en vivo** | 2026-12-11: tres locuciones de prueba de 69 caracteres (alias `narrador`, `lumi` con eleven_v3, `valeria`), MP3 de 3,9–4,7 s validados con ffprobe y SRT generado desde las marcas de tiempo. Cuota legible (plan starter, sobreconsumo inactivo); el contador del proveedor aún no reflejaba los 207 caracteres al consultarlo justo después | cuota incluida en el plan; sobreconsumo bloqueado en código | permiso expreso del usuario por cada pieza nueva; tope 300 caracteres por llamada en este proyecto de pruebas |
| Fallos: sin clave, cuota agotada, video en estado desconocido, proveedor caído | probada en simulación | pruebas `Fallos`: ninguna reintenta ni duplica | 0 | — |
| Plugin: validación oficial | verificada en vivo | `claude plugin validate .` → aprobado | 0 | — |
| Plugin cargado en la cuenta / otros repositorios | lista sin probar | ZIP generado; no se puede subir desde la sesión | 0 | subir `dist/estudio-ia.zip` en claude.ai/customize/plugins y abrir sesión nueva |
| Alternativa por proyecto (`.claude/`) | probada en simulación | instalación y retirada en un repositorio temporal | 0 | — |
| Servidor propio (repositorio, API, descargas, copias) | probada en simulación | 12 pruebas en loopback con datos ficticios (`servidor/pruebas/`) | 0 | crear la VM (ver `servidor/LEEME.md`) |
| Oracle Always Free | lista sin probar | cuota confirmada en documentación (2 OCPU, 12 GB, 200 GB); scripts sin ejecutar: no hay acceso a la consola | US$0 si la cuenta es Always Free | ejecutar `servidor/oracle/comprobar.sh` en Cloud Shell |
| Nemotron Nano en CPU (Ollama) | lista sin probar | instalador y evaluación de 5 tareas escritos; modelo no descargado | 0 | tras la VM: `instalar_ollama.sh` y `evaluar_nano.py` |

### Ampliación 0.2.0: distribución de tareas y control de gasto (2026-12-11)

| Función | Estado | Evidencia | Costo | Paso manual mínimo |
|---|---|---|---|---|
| Nemotron Ultra (`nvidia/nemotron-3-ultra-550b-a55b`) | **verificada en vivo** | misma credencial y host: HTTP 200 en 4,8 s, identificador devuelto igual al pedido; mismo caso sintético que Super, ambos correctos (US$240, 10 ventas). Un solo caso: prueba de acceso, no de calidad | cuota de prueba de NVIDIA | — |
| Visión de Super VL | **verificada en vivo** | imagen sintética con un código y un total solo en los píxeles: leyó ambos (13,9 s la primera vez, 1,4 s después). La API devuelve el alias `private/nvidia/nemotron-3.5-super-120b-a12b` | cuota de prueba | — |
| Enrutador (planificar, enviar, consultar, cancelar, consumo) | **verificada en vivo** | trabajo `353c07aa574f7488`: 5 de 5 subtareas entre código, Super y Ultra; gasto US$0. Más las pruebas `Enrutador` y `Regresiones` sin red | 0 | — |
| Lote de 20 documentos (duplicados, versiones opuestas, faltantes, reparto) | probada en simulación | prueba `Lote` con documentos inventados | 0 | — |
| Control de gasto (modos, cotización sin envío, reservas atómicas) | probada en simulación | pruebas `Gasto`: dos pedidos simultáneos → una reserva en el libro simulado; libro real → ninguna | 0 | — |
| Ruta retirada (HTTP 410 / 5028), cuota, respuesta vacía | probada en simulación | pruebas `Enrutador` y del ejecutor | 0 | — |
| Modo directo sin Claude (`servidor/directo.py`, `/v1/trabajos`) | probada en simulación | 5 pruebas en loopback con la salida externa bloqueada: termina, queda pendiente de revisión, sobrevive a un reinicio | 0 | requiere un servidor real |
| Ejecutor en la nube (Workers + Queues + D1) | probada en simulación | 17 pruebas con D1 imitado; **no desplegado** | 0 | ver `nube/LEEME.md` |
| Groq y Cloudflare Gemma | **bloqueada** (candidatas) | sin cuenta ni credencial; el código impide ponerlas en vivo | — | decidir si se incorpora una (no recomendado aún) |
| Instalación en un repositorio nuevo | **verificada en vivo** (informe del usuario, 2026-12-11) | el usuario subió el ZIP y ejecutó `/estudio-ia:diagnostico` en otro repositorio (`L-M-admin`): cargó la 0.2.0, herramientas locales presentes y, sin política, todas las salidas externas bloqueadas y cero consumo. Además, prueba `OtroRepositorio` | 0 | definir la política de ese proyecto |
| Inferencia local aislada (`probar_aislado.sh`) | preparada sin probar | script escrito; sin VM | 0 | tras instalar el modelo |

Huella para verificar el diagnóstico de Oracle antes de ejecutarlo: `servidor/oracle/comprobar.sh` SHA-256 `b4b151abb854596b1e69855314bfa0d329e7f12f25878b3e710c96d54a948140`.

Detalle de rutas, comandos, mediciones y comparativo pendiente: `docs/orquestacion.md`.

Las simulaciones no cuentan como llamadas reales. Llamadas reales a proveedores hasta ahora: NVIDIA (varios 401 iniciales y después 3 correctas, una de ellas vacía por razonamiento), ElevenLabs (401 en la consulta de cuota) y Wan (rechazado por anónimo). Ninguna consumió cuota de pago.

## Hechos verificados en documentación oficial (2026-12-10)

- NVIDIA: uso gratuito solo para prototipado, investigación, desarrollo y pruebas; prohíbe datos confidenciales o personales y puede usar el contenido para mejorar sus productos. Por eso el código solo deja salir `publico` o `sintetico`.
- Space `zerogpu-aoti/wan2-2-fp8da-aoti-faster`: Gradio 6.1, ZeroGPU, Wan 2.2 I2V A14B con LoRA Lightning, 16 fps, 0,5–5 s, imagen ajustada a 480–832 px. Su código (revisado el 2026-12-11) no lee cabeceras ni hace llamadas de red propias. No declara licencia propia y es de un tercero: puede cambiar.
- Space `KingNish/wan2-2-fast`: Gradio 5.30, ZeroGPU, modelo `FastVideo/FastWan2.2-TI2V-5B-FullAttn-Diffusers` (Apache-2.0), 24 fps, 1–8 s, lados 256–1024 múltiplos de 32. Su guía pide `X-HF-Authorization`, que Hugging Face consume y no pasa al código del Space. El Space no declara licencia propia y es de un tercero: puede cambiar.
- ElevenLabs: el plan gratuito no incluye licencia comercial y exige atribución.
- Plugins en la nube: se añaden a la cuenta en claude.ai/customize/plugins; los marketplaces declarados en el repositorio no se cargan en entornos alojados.

## Hechos verificados en documentación oficial (2026-12-11, por un agente de solo lectura)

- Oracle Always Free: A1 equivalente a 2 OCPU y 12 GB (ya no 4 / 24), 200 GB de bloques, 20 GB de Object Storage, reclamación por inactividad a los 7 días. La página se contradice sobre el arranque mínimo (47 o 50 GB).
- Cloudflare: Workers AI 10.000 neuronas/día y en el plan Free falla (error 3036) en lugar de cobrar; `@cf/google/gemma-4-26b-a4b-it` existe, admite imágenes y sigue en Free; error 5028 = HTTP 410 «Model deprecated»; Nemotron 3 Super retirado el 20-nov-2026. Workers Free: 100.000 peticiones/día, 10 ms de CPU, 50 subpeticiones, 5 tareas programadas. Queues en Free: 10.000 operaciones/día, retención 24 h, entrega «al menos una vez». D1 Free: 5 M de lecturas y 100.000 escrituras al día.
- Groq: no retiene datos de inferencia por defecto; límites publicados para el plan Developer; no consta si el nivel gratuito exige tarjeta.
- NVIDIA (condiciones de prueba, versión del 19-sep-2025): solo evaluación interna, no producción; prohíbe datos confidenciales, personales, de salud o financieros; recoge entradas y salidas para mejorar sus modelos. No publica límites de frecuencia.
- OpenRouter `:free`: 50 peticiones/día sin saldo comprado; no se confirmó que la variante gratuita de Ultra esté activa.
- Ollama: `nemotron-3-nano:4b` 2,9 GB Q4_K_M; `qwen3-embedding:0.6b` 639 MB; ninguna ficha menciona ARM64 y la de Qwen no indica licencia.
- ZeroGPU: 5 minutos diarios en cuenta gratuita.
- Riesgo de cobro automático: Modal (exige método de pago) y Cloud Run (cuenta de facturación). No cuentan como gratuitos seguros.

## Auditoría independiente (2026-12-10)

Un agente distinto del autor revisó el código y confirmó 11 defectos que las pruebas no cubrían. Todos corregidos y con prueba de regresión donde aplica: Caddyfile inválido (validado después con Caddy 2.10.2), retención de hilos y desincronización HTTP en el servidor, reenvío del render de Wan en estados ambiguos, sondeo que no pasaba por la compuerta, clasificación `sintetico` que desactivaba la inspección, aprobación de una versión distinta de la revisada, bomba zip, cargas por trozos sin tope, `crear.sh` que podía duplicar recursos, y varios controles menores (rutas vedadas, bitácora de voz, sesión tras revocar, falsa pausa por cuota, reinicio al actualizar, verificación de la copia).

Límites conocidos que quedan:
- La aprobación en la memoria **local** no autentica a la persona: depende de que el coordinador solo la ejecute a petición expresa. La autenticación real por credencial existe solo en el servidor propio.
- La inspección de contenido es heurística: reduce errores, no sustituye la decisión de qué clasificar como público o sintético.
- La política del proyecto es un archivo del repositorio; un agente con permiso de escritura podría editarlo. Las reglas lo prohíben y el cambio queda visible en Git.
- La explotabilidad de la desincronización HTTP a través de Caddy no se probó; se cerró en origen (una petición por conexión).

## Auditoría independiente de la ampliación (2026-12-11)

Un agente distinto del autor revisó el código de la 0.2.0 y señaló 15 defectos; 13 se confirmaron al reproducirlos. Todos corregidos, con prueba de regresión (`Regresiones` en `tests/test_orquesta.py`, `servidor/pruebas/test_directo.py`, `nube/pruebas/worker.test.mjs`):
- Enrutador: trabajo atascado tras morir la sesión y sin reintento de piezas fallidas o simuladas; doble ejecución con dos envíos simultáneos (cerrojo por trabajo); una subtarea podía rebajar la clasificación del pedido; `consultar` reescribía el estado; prosa aceptada como hecha cuando se pidió JSON.
- Lote: una «Versión» con fecha rompía el análisis.
- Gasto: tolerancia numérica, NaN, infinito, booleanos y conciliación desde otro proyecto.
- Servidor propio: respuesta vacía contada como éxito; el vencimiento pisaba estados finales; `directo.py` sin clasificación obligatoria y siguiendo redirecciones.
- Ejecutor en la nube: `cancelando` sin salida si moría el ejecutor; un trabajo en espera no se retomaba si el mensaje llegaba antes; el vencimiento pisaba estados finales; las esperas por cuota gastaban intentos; una ejecución tardía podía cerrar el trabajo de otra; `cliente_id` no textual daba error interno.

Resistió la revisión: las rutas candidatas nunca pasan a vivo, no se recorre el repositorio, no hay fuga entre proyectos, la cancelación descarta el resultado, las reservas concurrentes no se duplican y ni el estado ni la bitácora guardan contenido.

Última ejecución tras las correcciones: `tests` 88 ejecuciones (la clase de regresiones repite la batería del enrutador), `servidor/pruebas` 17, `nube/pruebas` 17, `claude plugin validate .` aprobado.

## Versión 0.2.1 (2026-12-11)

Dos defectos hallados al iniciar el proyecto `lum-admin` en otro repositorio (informe del usuario): el comando de consumo creaba `.estudio-ia/gasto/libro.sqlite` aunque el diagnóstico es de solo lectura, y el `.gitignore` que genera `proyecto iniciar` no cubría `gasto/` ni `orquesta/`. Corregidos con prueba; `proyecto iniciar` sobre un proyecto existente completa el `.gitignore` sin tocar la política. `tests`: 89 ejecuciones en verde. Confirmado después por el informe del usuario desde una sesión nueva de `L-M-admin`: cargó la 0.2.1, el `.gitignore` generado incluye `gasto/` y `orquesta/` y el diagnóstico no creó el libro de gasto.

## Versión 0.2.2 (2026-12-11)

Hallado en un uso real (comparativa de enfoques de mercadeo con un brief público): el tope de salida estaba fijo en 1.500 tokens y una respuesta larga de Ultra llegó cortada. El enrutador no la dio por buena, pero no decía la causa. Ahora una respuesta cortada se informa como `truncada`, y el tope se ajusta por subtarea (`max_tokens`) o con `--max-tokens`, acotado por código a 6.000. `tests`: 90 ejecuciones en verde.

Pendiente de decisión del usuario: la compuerta de contenido rechaza como «marca_privada» material público que contiene la palabra «privado» en un texto publicitario (falso positivo). No se modificó la compuerta ni se reformuló el material sin su permiso.

## Versión 0.3.0 (2026-12-12): agente de código con Nemotron Ultra

| Función | Estado | Evidencia |
|---|---|---|
| `estudio agente` (OpenCode + Nemotron Ultra en copia aislada) | **verificada en vivo** | tareas reales en este repositorio; controles probados en vivo; detalle en `docs/agente.md` |
| Subagente `agente-ultra` (Haiku que lanza y resume) | probado en esta sesión con un subagente equivalente | 28 s; consume unos 70.000 tokens de Haiku |
| Skill `delegar` en el plugin de la cuenta | preparada sin probar | requiere subir el ZIP 0.3.0 |

Defecto encontrado y corregido durante la prueba: con `git worktree` el agente editó el repositorio real. Se pasó a un clon independiente con detección de salida. `tests`: 101 + 1 ejecuciones en verde.

## Bloqueos y decisiones del usuario

- Diagnóstico del 401 de NVIDIA (resuelto): el código no envía `Authorization`, no usa SDK ni claves ficticias, y no hay variables ni `.curlrc`. Un control contra un host de NVIDIA sin secreto devolvió exactamente el mismo texto («Unauthorized access»), así que los 401 iniciales significaban que la credencial aún no llegaba a NVIDIA, no que el código la pisara. Minutos después la misma petición sin cabecera manual dio 200.
- Defecto propio encontrado en la primera llamada correcta: el modelo razona por defecto y agotó los tokens sin dejar respuesta. Corregido con `reasoning_effort: none`; una respuesta vacía se informa como `respuesta_vacia`.
- El usuario envió la guía de NVIDIA para usar Nemotron como modelo principal mediante una pasarela. No se aplicó: contradice el encargo (no sustituir el modelo principal ni cambiar la URL base), requiere terminal local y una pasarela sin costo verificado.

## Siguiente acción

1. Hecho (2026-12-11): el plugin 0.2.0 cargó en otro repositorio y, sin política, bloqueó todo. Falta `estudio proyecto iniciar <id>` allí.
2. Usuario: definir la política del primer proyecto real (qué puede salir a cada proveedor). Xtra, LÜM y Senda llevan política, entorno y secretos separados.
3. Usuario (opcional): ejecutar solo `servidor/oracle/comprobar.sh` en Cloud Shell (pasos y huella en `servidor/LEEME.md`).
4. Pendiente técnico: comparativo real entre el flujo habitual y el distribuido cuando haya varias muestras de un proyecto.
5. Wan: usar el perfil de imagen a video. Voz: permiso expreso por pieza.
