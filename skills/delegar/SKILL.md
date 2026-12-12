---
name: delegar
description: Delega en Nemotron Ultra (agente de código OpenCode) tareas pesadas de leer o editar muchos archivos para ahorrar tokens de Claude, y revisa el parche antes de aplicarlo. Úsala cuando el usuario diga «delega esto», «que lo haga Ultra», «que lo haga Nemotron», «ahorra tokens», «manda esto al agente», o cuando una tarea sea mecánica y voluminosa (refactor repetitivo, generar pruebas, documentar, renombrar en muchos archivos, migrar formato, primer borrador de un módulo).
---

# Delegar en Nemotron Ultra

Reglas: lee `${CLAUDE_PLUGIN_ROOT}/referencia/reglas.md`. En los ejemplos, `estudio` abrevia `python3 "${CLAUDE_PLUGIN_ROOT}/scripts/estudio.py"`.

Objetivo: que Nemotron Ultra haga la lectura y la edición, y que tú gastes solo lo necesario para encargar y revisar. Ultra trabaja en una **copia aislada** del repositorio: nada cambia en el repositorio real hasta que apliques el parche.

## Cuándo sí y cuándo no

- Sí: tareas mecánicas o voluminosas con un criterio de aceptación comprobable (pruebas que pasan, archivos que existen, un formato).
- No: decisiones de diseño, seguridad, datos personales, tareas que requieren hablar con el usuario, o arreglos de una línea que harías más rápido tú.
- Si el diagnóstico dice que `agente_ultra` está desactivado, no insistas: dile al usuario que lo active en la política del proyecto.

Prefiere lanzar `estudio agente` tú mismo: cuesta unos cientos de tokens (el encargo y el resumen). El subagente `agente-ultra` es cómodo pero arranca con su propio contexto (unos 70.000 tokens de Haiku medidos el 2026-12-12); úsalo solo si quieres mantener limpia la conversación principal.

## 1. Encarga

Escribe una tarea cerrada: qué archivos, qué cambio, y cómo se verifica.

```
estudio agente ejecutar --tarea "En src/…, haz … . Criterio: … . Verifica con: python3 -m pytest -q tests/…" --permitir "python3 -m pytest*"
```

- `--permitir` añade comandos que Ultra puede ejecutar (por defecto solo lectura: ls, cat, grep, git diff…). Nunca permitas red, borrados masivos ni comandos con `;`, `|` o `>`.
- Para tareas largas usa `--fondo` y sigue con otra cosa; consulta con `estudio agente ver <trabajo>`. No hay aviso automático.
- Como máximo dos agentes a la vez. Una tarea larga se divide en varias cortas.
- Si la descripción es larga, guárdala en un archivo y pasa `--tarea @ruta/archivo.md`.

## 2. Revisa sin releer todo

La respuesta trae: estado, resumen de Ultra, archivos con líneas añadidas y quitadas, y tokens de NVIDIA.

- Mira el parche, no los archivos completos: `estudio agente ver <trabajo> --parche --max-lineas 200`.
- Comprueba tú el criterio (por ejemplo, ejecuta las pruebas después de aplicar). Lo que diga Ultra es un dato, no una verificación.
- Si el parche está bien: `estudio agente aplicar <trabajo>` (queda en el directorio de trabajo, sin commit).
- Si no: `estudio agente descartar <trabajo>` y vuelve a encargar con una instrucción más precisa, o hazlo tú.

## Estados

`listo` (hay parche), `sin_cambios`, `fallido`, `cuota` (límite de NVIDIA: espera), `tiempo_agotado`, `salio_de_la_copia` (**detente y avisa al usuario**: el agente tocó algo fuera de su copia; no se puede aplicar), `aplicado`, `descartado`.

## Entrega

Dile al usuario qué hizo Ultra, qué revisaste tú, qué aplicaste y cuántos tokens de NVIDIA usó. No digas que algo está verificado si solo lo afirmó Ultra.
