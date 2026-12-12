# estudio-ia

Plugin personal de Claude Code para pedir en lenguaje natural «investiga», «analiza este reporte», «desafía este modelo», «mapea el proceso» o «crea un video», con controles de privacidad y un presupuesto adicional de **US$0 fijado en código**. Funciona entero desde Claude Code web, sin instalaciones locales.

| Pieza | Qué hace |
|---|---|
| Skills | `diagnostico`, `investigar`, `documentos`, `desafiar`, `mapear`, `video`, `memoria` (se activan por intención o con `/estudio-ia:<nombre>`) |
| Subagentes | `analista-nemotron` (crítica independiente con NVIDIA Nemotron por API) y `productor-wan` (clips con Wan 2.2, voz opcional y montaje con FFmpeg). Son subagentes de Claude con herramientas; no sustituyen al modelo principal. |
| Adaptadores | `scripts/estudio.py` → `scripts/estudio_ia/` (Python estándar, HTTPS acotado; sin MCP, contenedores ni base vectorial) |
| Memoria | Registros versionados por proyecto en `.estudio-ia/memoria/` del repositorio + índice SQLite FTS5 |
| Servidor opcional | `servidor/` (no forma parte del plugin ni es dependencia) |

## Distribución de tareas (desde la versión 0.2.0)

`/estudio-ia:orquestar` reparte un pedido entre código, modelos externos gratuitos y Claude, y devuelve un resultado consolidado con evidencia y gasto. El código decide permiso, ruta y gasto; el modelo solo propone. Detalle, rutas y comandos en `docs/orquestacion.md`.

`/estudio-ia:delegar` encarga tareas de código voluminosas a Nemotron Ultra (OpenCode) en una copia aislada del repositorio y devuelve un parche que Claude revisa antes de aplicar. Desactivado por defecto en cada proyecto. Detalle en `docs/agente.md`. Segundo plano opcional: servidor propio (`servidor/LEEME.md`) o ejecutor en la nube (`nube/LEEME.md`), ambos probados solo en simulación.

## Controles que aplica el código antes de cada llamada externa

Proyecto reconocido, operación permitida, host exacto aprobado, clasificación de los datos, costo dentro de US$0 y límite de tiempo. A proveedores externos solo sale contenido `publico` o `sintetico`. Un proyecto nuevo tiene todas las salidas desactivadas. Las credenciales las inyecta el proxy del entorno (Network secrets): el cliente no lee claves, no sigue redirecciones y no reintenta tras 401/403 ni tras cuota agotada. Cada destino puede estar `desactivado`, en `simulacion` (no llama y lo dice) o `vivo`.

## Instalación en la cuenta (Claude Code web)

1. Descarga `dist/estudio-ia.zip` de la rama de instalación de este repositorio privado.
2. En <https://claude.ai/customize/plugins> elige subir un plugin y selecciona el ZIP.
3. Abre una **sesión nueva** y escribe `/estudio-ia:diagnostico`. Si responde con la tabla de estado, la cuenta cargó el plugin.

Si la cuenta no lo carga, usa la alternativa por proyecto (mismas piezas dentro de `.claude/` del repositorio): `python3 herramientas/instalar_en_proyecto.py /ruta/al/repo`. No actives las dos rutas a la vez.

## Adopción en un repositorio

Ver `docs/adopcion.md`. En corto: pedir «inicia estudio-ia en este repositorio como `<id>`», decidir la política en `.estudio-ia/proyecto.json` y confirmar esa carpeta en la rama del proyecto.

## Network secrets (los escribe el usuario, nunca en el chat)

| Host exacto | Cabecera | Prefijo | Para qué |
|---|---|---|---|
| `integrate.api.nvidia.com` | `Authorization` | `Bearer` | Nemotron Super VL (crítica) |
| `ai.api.nvidia.com` | `Authorization` | `Bearer` | Nemotron Parse (OCR de una página) |
| `kingnish-wan2-2-fast.hf.space` | `X-HF-Authorization` | `Bearer` | Wan 2.2 texto a video (token de lectura de Hugging Face) |
| `zerogpu-aoti-wan2-2-fp8da-aoti-faster.hf.space` | `X-HF-Authorization` | `Bearer` | Wan 2.2 imagen a video (mismo token) |
| `api.elevenlabs.io` | `xi-api-key` | ninguno | Voz |

## Pruebas, empaquetado, actualización y reversión

```bash
python3 -m unittest discover -s tests
```
```bash
python3 -m unittest discover -s servidor/pruebas
```
```bash
bash herramientas/empaquetar.sh
```

- **Actualizar**: sube la versión en `.claude-plugin/plugin.json`, ejecuta `empaquetar.sh`, y vuelve a subir el ZIP en claude.ai/customize/plugins (o repite `instalar_en_proyecto.py`). Las sesiones nuevas usan la versión nueva.
- **Revertir**: sube el ZIP de la versión anterior (queda en el historial de la rama) o desactiva el plugin en esa misma página. Alternativa por proyecto: `instalar_en_proyecto.py <repo> --quitar`. La carpeta `.estudio-ia/` del proyecto (política y memoria) no se toca en ningún caso.

Estado detallado y pendientes: `docs/estado-integracion.md`.
