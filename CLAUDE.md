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
