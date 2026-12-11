---
name: orquestar
description: Reparte un pedido entre código, modelos externos gratuitos y Claude, y devuelve un resultado consolidado con evidencia y gasto. Úsala cuando el usuario pida «reparte esto», «hazlo con el menor consumo», «usa los otros modelos», «procesa este lote», «planifica sin ejecutar», «¿qué ejecutó cada tarea?», «¿cuánto se consumió?», o cuando un encargo tenga varias piezas independientes (cálculos, lotes de documentos, crítica, escenarios, lectura de imágenes).
---

# Orquestar

Reglas: lee `${CLAUDE_PLUGIN_ROOT}/referencia/reglas.md`. En los ejemplos, `estudio` abrevia este comando (úsalo completo): `python3 "${CLAUDE_PLUGIN_ROOT}/scripts/estudio.py"`.

Tú entiendes la petición, propones las subtareas con su criterio de aceptación y revisas. **El código decide** permiso, ruta y gasto. Si todo el encargo se resuelve con una sola operación fiable, hazla directamente y no orquestes.

## 1. Escribe el pedido

Un archivo JSON dentro del proyecto (en proyectos internos, el material que salga a un proveedor debe estar en `.estudio-ia/aptos/`):

```json
{
  "finalidad": "para qué es el encargo",
  "clasificacion": "sintetico",
  "decision_critica": false,
  "cliente_id": "identificador-estable-para-reanudar",
  "subtareas": [
    {"id": "total", "tipo": "calculo", "criterio": "…", "datos": {"unidades": 12, "precio": 20, "declarado": 260}},
    {"id": "eq", "tipo": "calculo", "operacion": "equilibrio", "criterio": "…", "datos": {"precio_anterior": 20, "unidades_anteriores": 12, "precio_nuevo": 25}},
    {"id": "lote", "tipo": "lote", "criterio": "…", "carpeta": "documentos/lote"},
    {"id": "txt", "tipo": "extraer_texto", "criterio": "…", "archivo": "documentos/a.pdf"},
    {"id": "obj", "tipo": "critica", "criterio": "…", "problema": "…", "evidencia": "@.estudio-ia/aptos/caso.txt"},
    {"id": "esc", "tipo": "razonamiento", "dificultad": "compleja", "depende_de": ["eq"], "criterio": "…", "instruccion": "…", "material": "…"},
    {"id": "img", "tipo": "vision", "criterio": "…", "imagen": ".estudio-ia/aptos/pagina.png", "instruccion": "…"},
    {"id": "ocr", "tipo": "ocr", "criterio": "…", "imagen": ".estudio-ia/aptos/pagina.png"},
    {"id": "campos", "tipo": "extraccion", "criterio": "…", "instruccion": "…", "material": "…"}
  ]
}
```

Si esperas una respuesta larga, añade `"max_tokens": N` a la subtarea (por defecto 1500, máximo 6000); una respuesta cortada vuelve como `truncada` y no cuenta.

Cómo dividir: solo piezas con entrada y resultado definidos. Un documento viaja con todas sus versiones; no separes una cláusula de su excepción. No mandes el lote completo a todos. Marca `dificultad: "compleja"` cuando haya que resolver contradicciones o evaluar escenarios: el enrutador solo usará rutas con capacidad demostrada. Marca `decision_critica: true` cuando la decisión lo sea: el trabajo quedará **pendiente de revisión independiente** aunque el cálculo sea sencillo. `video` y `voz` nunca se ejecutan solos: quedan en «requiere aprobación».

## 2. Planifica sin ejecutar

`estudio tarea planificar --pedido pedido.json` — muestra, por subtarea, la ruta elegida, el motivo y las rutas descartadas con su etapa (permiso, cuota, calidad). No envía nada. Enséñale el plan al usuario cuando haya salidas de datos o dudas.

## 3. Envía y consulta

- `estudio tarea enviar --pedido pedido.json` — ejecuta con dos trabajadores como máximo y devuelve el consolidado: estado, cobertura, faltantes, avisos, evidencia y gasto. Reenviar el mismo pedido (mismo `cliente_id`) **retoma lo pendiente sin repetir lo hecho**.
- `estudio tarea consultar` lista los trabajos; `estudio tarea consultar <trabajo> --detalle` muestra **qué ejecutó cada subtarea** y por qué se eligió o descartó cada ruta.
- `estudio tarea cancelar <trabajo>` impide pasos nuevos; lo que ya estaba en marcha no se puede detener.
- `estudio tarea consumo` — uso por proveedor (llamadas reales, simulaciones, tokens, voz, video), gasto incremental (US$0, impuesto en código) y pausas. El consumo del plan de Claude no es medible desde el plugin: dilo así, no lo estimes.
- `estudio tarea cotizar --concepto … --unidades N` — propuesta de una ruta de pago **sin enviar datos**. Ninguna ruta de pago está activa.

Estados de una subtarea: `hecho`, `simulado` (no cuenta como real), `para_claude` (ninguna ruta externa cumple permiso y calidad, o la ruta falló: resuélvela tú y regístrala con `estudio tarea resultado <trabajo> <subtarea> --archivo resultado.txt`), `en_espera` (cuota: reintenta después de la fecha indicada), `bloqueado`, `requiere_aprobacion`, `cancelado`.

## 4. Cierra tú

Lee los resultados desde las rutas de `evidencia` (no los transcribas enteros a la conversación). Comprueba cobertura, fechas, cálculos, duplicados y correspondencia con las fuentes. **Recalcula con código cualquier cifra que venga de un modelo** (`estudio doc recalcular`): un modelo puede dar un porcentaje equivocado con total seguridad. Si falta una pieza, repórtalo; no concluyas sobre ella. Sintetiza desde la evidencia y revisa los desacuerdos relevantes.

Entrega: resultado, evidencia (documento, página, fila o versión cuando existan), avisos y gasto. Indica qué fue en vivo, simulado o resuelto por ti, y si la revisión independiente sigue pendiente.

## Segundo plano

Sin un ejecutor persistente, un trabajo depende de esta sesión (el estado queda reanudable en disco). Si el proyecto tiene un ejecutor en vivo (`servidor` o `nube` en el diagnóstico):

- `estudio fondo enviar --destino servidor --tarea resumir --texto @archivo --clasificacion sintetico --cliente-id …` devuelve un identificador.
- `estudio fondo ver --destino servidor <trabajo>` y `estudio fondo cancelar --destino servidor <trabajo>`.

El trabajo aceptado sobrevive al cierre de la sesión. No hay aviso automático: se consulta con el identificador. Su resultado llega **sin revisar**.
