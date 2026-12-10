---
name: mapear
description: Mapea y rediseña un proceso o flujo de trabajo. Úsala cuando el usuario diga «mapea el proceso», «documenta el flujo», «¿dónde está el cuello de botella?», «diseña el procedimiento» o pida un diagrama de cómo funciona algo.
---

# Mapear procesos

Reglas: lee `${CLAUDE_PLUGIN_ROOT}/referencia/reglas.md`. En los ejemplos, `estudio` abrevia este comando (úsalo completo): `python3 "${CLAUDE_PLUGIN_ROOT}/scripts/estudio.py"`.

1. **Flujo actual**: pasos, entradas, decisiones, responsables y tiempos. Distingue lo observado (con fuente) de lo supuesto.
2. **Cuellos de botella**: dónde se acumula trabajo, esperas, reprocesos y puntos con un solo responsable.
3. **Diseño propuesto**: por cada paso, entrada, decisión, responsable, **excepciones con su dueño**, controles y KPI con su fórmula y fuente de datos.
4. Valida la estructura y genera el diagrama:
   `estudio calidad mapa --datos @mapa.json`
   Formato: `{"pasos":[{"nombre","responsable","decision":false}], "excepciones":[{"descripcion","dueno","en_paso":0}], "controles":[…], "kpi":[…]}`. Exige al menos una excepción con dueño y devuelve Mermaid. Incluye el Mermaid en la entrega cuando ayude.
5. No cambies decisiones vigentes ni ejecutes acciones externas: propones. Guarda el mapa como borrador en la memoria si se va a reutilizar.

Entrega: recomendación, evidencia, principal objeción al rediseño, incertidumbre y siguiente acción.
