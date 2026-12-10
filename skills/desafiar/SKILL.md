---
name: desafiar
description: Somete un modelo, plan, precio o conclusión a una crítica independiente. Úsala cuando el usuario diga «desafía este modelo», «critica esta propuesta», «¿qué puede fallar?», «busca el punto débil», «segunda opinión» o evalúe un cambio de precio.
---

# Desafiar

Reglas: lee `${CLAUDE_PLUGIN_ROOT}/referencia/reglas.md`. En los ejemplos, `estudio` abrevia este comando (úsalo completo): `python3 "${CLAUDE_PLUGIN_ROOT}/scripts/estudio.py"`. Si la tarea es trivial, resuélvela sin Nemotron.

1. Formula tu propia conclusión, pero **no se la muestres a Nemotron**.
2. Prepara problema, restricciones y **evidencia mínima permitida**; clasifícala. Si es interna o más sensible, no hay crítica externa: hazla tú y dilo, o usa una versión sintética que conserve la estructura del problema (cifras ficticias, sin nombres).
3. Delega en el subagente `analista-nemotron`. Pide alternativas, objeción más sólida, supuesto frágil, evidencia que lo refutaría y experimento más barato. Conclusiones con evidencia, sin cadena de pensamiento.
4. **Compara**: qué coincide, qué discrepa, qué descartas por falta de respaldo y **qué cambia en tu recomendación**. Si discrepan en una cifra, vuelve a la fuente y recalcula con `estudio doc recalcular`.
5. **Precios**: separa datos observados de escenarios, compara márgenes y define qué métrica habilitaría el siguiente precio. Valida la estructura:
   `estudio calidad precio --datos @caso.json` — exige `datos_observados`, `escenarios`, `objecion {texto, como_comprobarla}` y `condicion_revision {metrica, umbral}`; recalcula el margen de cada escenario.
6. Quien produjo el análisis no lo aprueba. En entregas críticas pide revisión al auditor del proyecto o a un agente distinto.

Entrega: recomendación, evidencia, **principal objeción** (y cómo comprobarla), incertidumbre, condición de revisión y siguiente acción. Indica si la lectura de Nemotron fue en vivo, simulada o no disponible.
