# estudio-ia

Plugin con adaptadores bajo política para NVIDIA Nemotron, Wan 2.2 (Spaces de Hugging Face) y ElevenLabs.

- CLI: `python3 scripts/estudio.py <comando>` (`wan generar`, `pausa ver|quitar`, `voz cuota|voces|locucion`). Código en `scripts/estudio_ia/`.
- Pruebas: `python3 -m unittest discover -s tests` y `python3 -m unittest discover -s servidor/pruebas` antes de tocar el plugin.
- Costo cero: solo cuotas gratuitas o ya incluidas. Si algo cuesta dinero, parar y avisar.
- Nada se publica ni se comparte sin el sí de Andrés.
- Voz: solo alias del catálogo `voz.voces` de `.estudio-ia/proyecto.json`; una voz nueva la autoriza Andrés.
- Entregables en `entregables/<pieza>/` con su `LEEME.md` de estado. Salidas crudas en `.estudio-ia/salidas/` (no versionadas).
- `.estudio-ia/registro/` y `.estudio-ia/trabajos/` los escribe el plugin: se confirman tal cual, no se editan a mano.
- Fotos, voces y videos personales no entran al repositorio.
- Sin credenciales en prompts, scripts ni commits; el proxy las inyecta.
- Responder en español, breve.

## Prácticas para todas las sesiones

- CLAUDE.md es para reglas que siempre aplican. Los flujos largos van en skills manuales por proyecto; carga solo lo necesario para la tarea.
- Reutiliza el flujo y las herramientas existentes. Si basta un comando local, no agregues un MCP permanente. Si hace falta otra herramienta, intégrala solo al proyecto que la usa.
- Separa lo que requiere criterio del modelo de lo que puede hacer un script: Claude decide y escribe; el código compone, transforma y renderiza. No uses más agentes ni más contexto para repetir trabajo mecánico.
- Reduce las salidas antes de pasarlas al modelo: primero el error relevante, el archivo y la línea; conserva el original completo y sus referencias. Decisiones y pendientes van en archivos del proyecto; memoria y permisos separados por proyecto (Xtra, LÜM y Senda no se mezclan).
- Descubrir una skill no es aprobarla. Antes de instalar, revisa origen, versión, licencia, scripts, hooks, acceso a archivos y llamadas de red. SkillSpector (github.com/nvidia/skillspector) es un filtro adicional, no sustituye revisar permisos. Si el método cabe en una instrucción, no instales; si hace falta la skill, alcance solo de proyecto.
- Impeccable (`.claude/skills/impeccable`): solo para criticar una pantalla, no para rediseñarla entera ni sustituir la identidad de marca.

## Producción de video (arquitectura; Andrés, 22 dic 2026)

- Cinco modos de trabajo: `/motion` (motion graphics), `/animation` (historias animadas), `/campaign` (campañas multiformato), `/commercial` (spots cinematográficos) y `/explainer` (explicaciones visuales). Aquí son formas de encargo, no skills instaladas: las herramientas y la biblioteca de estilos (Atlas) viven en el proyecto LÜM.
- Cada brief entrega guion, storyboard, fotogramas de referencia, proyecto editable y MP4.
- Elige el estilo según la historia, no por moda. El primer segundo muestra algo visualmente extraordinario o relevante.
- Diseña el sonido por eventos. Verifica la voz en español latino: prosodia y mezcla.
- No dupliques herramientas ya instaladas. Antes de instalar algo aquí, di qué y por qué. Sin APIs pagas ni publicación sin autorización.

### Solo piezas de LÜM

- Genera los planos, monta lo que debe ser exacto. Usa IA para personajes, fondos y movimiento; mantén continuidad de luz, encuadre y personaje. Compón aparte la interfaz real, el logo, los textos y las cifras. Usa animación por código para gráficos y transiciones; reserva el generador de video para movimiento que sí lo necesite.
