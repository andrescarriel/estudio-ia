# Agente de código con Nemotron Ultra (OpenCode)

Para qué: que el trabajo voluminoso de leer y editar archivos lo haga Nemotron Ultra con la cuota gratuita de NVIDIA, y que Claude solo encargue y revise. Añadido en la versión 0.3.0 (2026-12-12).

## Cómo funciona

1. Claude (o el usuario) ejecuta `estudio agente ejecutar --tarea "…"`.
2. El plugin comprueba la política del proyecto (`agente_ultra` en vivo y nivel de datos permitido), instala OpenCode 1.19.6 la primera vez en `~/.cache/estudio-ia` (nunca en el repositorio) y crea una **copia independiente** del repositorio: un clon local con los cambios sin confirmar y los archivos nuevos.
3. OpenCode, con Nemotron Ultra, trabaja en esa copia. La credencial la añade el proxy del entorno: no hay clave en la configuración y el agente no hereda variables con aspecto de secreto.
4. Al terminar, el plugin calcula el parche y devuelve un resumen corto: estado, archivos con líneas añadidas y quitadas, resumen de Ultra y tokens de NVIDIA.
5. Claude revisa el parche (`ver --parche`), verifica el criterio y decide `aplicar` o `descartar`. Aplicar deja los cambios sin commit.

## Controles

- Desactivado por defecto en todo proyecto nuevo. Se activa en `.estudio-ia/proyecto.json` con `"agente_ultra": "vivo"`; el nivel de datos se fija con `"agente": {"clasificacion_maxima": "…"}` (por defecto `sintetico`). Lo que el agente lea sale a NVIDIA.
- El agente no puede leer ni editar la política, la configuración de Claude, `.git`, `.github` ni archivos de secretos; no usa la web, no delega en otros agentes y no sale de su copia. Los comandos permitidos por defecto son de lectura; `--permitir` añade otros, y se rechazan los que llevan red, `;`, `|`, `>` o borrados masivos.
- Si el agente toca algo fuera de su copia, el trabajo queda como `salio_de_la_copia` y no se puede aplicar.
- Máximo dos agentes a la vez; tiempo límite obligatorio (900 s por defecto). La bitácora registra proveedor, modelo, duración, tokens y la huella del parche; el contenido queda solo en `.estudio-ia/agente/` (fuera de Git).

## Verificado el 2026-12-12 en la sesión de nube

- OpenCode con Nemotron Ultra funcionó sin clave en la configuración: el proxy añadió la credencial.
- Primer intento con `git worktree`: OpenCode reconoció el repositorio original y **editó el archivo real**. Se revirtió, se cambió a un clon independiente, se fijó el directorio de trabajo y se añadió la detección de salida de la copia.
- Prueba de controles en vivo: leer la política, `cat` de la política, leer `/etc/hostname`, editar `.claude-plugin/plugin.json` y crear archivos por la terminal fueron denegados; `ls` y la escritura con su herramienta funcionaron.
- Tareas reales: una docstring en `calidad.py` (29 s, unos 21.000 tokens de NVIDIA) y una prueba nueva `tests/test_mermaid.py` lanzada desde un subagente Haiku (28 s, 41.712 tokens de entrada de NVIDIA). Revisé el parche, lo apliqué y la prueba pasa.
- Dos agentes en segundo plano a la vez terminaron solos; un tercero fue rechazado por el límite.
- Costo para Claude: lanzarlo directamente cuesta unos cientos de tokens; el subagente Haiku consumió unos 70.000.

## Límites

- La cuota gratuita de NVIDIA es para evaluación y tiene límite de peticiones; con mucho volumen aparecerá el estado `cuota`.
- Ultra es más débil que Claude en tareas con muchas restricciones o decisiones (ver la comparativa de mercadeo del 2026-12-11). Delegar sirve para trabajo mecánico con un criterio comprobable.
- En el plugin cargado en la cuenta no existe hasta subir el ZIP 0.3.0.
