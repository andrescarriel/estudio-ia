---
name: diagnostico
description: Revisa el estado de estudio-ia sin gastar nada. Úsala cuando el usuario pida un diagnóstico, pregunte «¿qué funciona?», «¿está conectado Nemotron/Wan/ElevenLabs?», «¿cargó el plugin?», o antes de adoptar el plugin en un repositorio. Solo lectura y sin consumo de inferencia, video ni voz.
---

# Diagnóstico (solo lectura)

Reglas: lee `${CLAUDE_PLUGIN_ROOT}/referencia/reglas.md`. En los ejemplos, `estudio` abrevia este comando (úsalo completo): `python3 "${CLAUDE_PLUGIN_ROOT}/scripts/estudio.py"`.

1. `estudio diagnostico` — herramientas, proyecto reconocido, modo de cada destino, pausas por cuota y recuento de llamadas reales frente a simulaciones. No usa la red.
2. Solo si el usuario quiere comprobar conexiones: `estudio diagnostico --sondear`. Hace peticiones GET sin costo (lista de modelos, esquema del Space, suscripción de voz). **No genera texto, video ni voz y no gasta créditos.** No sondea destinos desactivados.
3. `estudio tarea consumo` — uso por proveedor y gasto incremental. El bloque `rutas` del diagnóstico indica, por destino, su modo, si es una ruta candidata (solo simulación) y qué capacidades tiene demostradas en vivo.
4. No modifiques nada: ni política, ni archivos, ni entorno.

Informa con una tabla por función usando exactamente estos estados: **verificada en vivo** (hay una llamada real correcta en la bitácora), **probada en simulación**, **lista sin probar**, **bloqueada** (di el paso manual mínimo). Distingue lo que dicen las instrucciones, las herramientas detectadas y las conexiones realmente probadas. Un 401/403 significa que falta o no aplica el Network secret de ese host exacto.

Si el proyecto no está reconocido, explica que todas las salidas están desactivadas y que se inicia con `estudio proyecto iniciar <id>` (deja todo desactivado hasta que el usuario decida la política).
