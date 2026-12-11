# Adoptar estudio-ia en un repositorio

1. **Comprueba que la cuenta cargó el plugin**: en una sesión web nueva de ese repositorio escribe `/estudio-ia:diagnostico`. Si el comando no existe, el plugin no está cargado: instálalo en <https://claude.ai/customize/plugins> o usa la alternativa por proyecto (`herramientas/instalar_en_proyecto.py`). Nunca las dos a la vez.
2. **Inicia el proyecto**: pide «inicia estudio-ia en este repositorio como `<id>`» (ejecuta `estudio proyecto iniciar <id>`). Crea `.estudio-ia/proyecto.json` con **todos los destinos desactivados**.
3. **Decide la política** (la editas tú, no los agentes) en `.estudio-ia/proyecto.json`:
   - `destinos`: por cada uno de `nvidia_chat`, `nvidia_ultra`, `nvidia_parse`, `wan`, `wan_i2v`, `elevenlabs`, `servidor` (y las rutas candidatas `groq`, `cloudflare_ai` y `nube`, que solo admiten `simulacion`): `desactivado`, `simulacion` o `vivo`. Si el proyecto ya tiene compuertas de simulación para salidas externas (por ejemplo LÜM), deja estos destinos en `simulacion` o `desactivado`: el plugin no las levanta.
   - `clasificacion_por_defecto`: `interno` salvo que el repositorio solo tenga material público.
   - `rutas_vedadas`: patrones que Claude no debe abrir (además de `privado/`, `.env*`, claves).
   - `voz`: `voice_id` autorizado, `derechos_confirmados` y `max_caracteres_por_llamada`.
   - `servidor`: `host` exacto y `clasificacion_maxima`, solo si usas servidor propio.
   - `gasto`: `{"modo": "solo_gratis"}` (predeterminado) o `"cotizar"`. `pago_limitado` está inactivo: el tope real es US$0 en código.
4. **Entorno**: usa un entorno de Claude Code web por proyecto. Xtra, LÜM y Senda no comparten documentos, memoria, credenciales, colas ni autorizaciones: cada uno lleva su repositorio, su política y su entorno. Añade solo los Network secrets que ese proyecto necesite, cada uno limitado a su host exacto (tabla en `README.md`). Que una cuenta esté autorizada para un proyecto no autoriza otro proveedor ni otro proyecto.
5. **Confirma** `.estudio-ia/` en la rama del proyecto para conservar política, memoria y bitácora. Los videos y audios quedan fuera de Git (`.estudio-ia/salidas/`).

El plugin no da permisos nuevos a ningún agente, no cambia el enrutador ni el auditor que ya existan, y no modifica `CLAUDE.md` ni `AGENTS.md`. Si un agente limitado necesita algo del plugin, lo pide al coordinador autorizado.
