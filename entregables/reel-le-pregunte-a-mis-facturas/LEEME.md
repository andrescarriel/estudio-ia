# Reel «Le pregunté a mis facturas» — tomas generadas con IA

**EN PAUSA (2026-12-18):** Andrés está repensando el estilo (quizá más realista). No generar ni animar nada de esta carpeta hasta recibir la versión definitiva. Lo que hay aquí es un borrador en estilo ilustrado.

Tomas ilustradas (no grabadas) para el reel del mes de LÜM. Contenido generado con IA; nada se publica sin el sí de Andrés.

| Archivo | Mínimo | Cómo se hace | Estado |
|---|---|---|---|
| 01-pila.mp4 | 2 s | imagen fija + Wan 2.2 | imagen lista, clip no generado (en pausa) |
| 02a-bolsillo.mp4 | 1 s | imagen fija + Wan 2.2 | imagen lista, clip no generado (en pausa) |
| 02b-guantera.mp4 | 1 s | imagen fija + Wan 2.2 | imagen lista, clip no generado (en pausa) |
| 02c-monedero.mp4 | 1 s | imagen fija + Wan 2.2 | imagen lista, clip no generado (en pausa) |
| 02d-bolsa.mp4 | 1 s | imagen fija + Wan 2.2 | imagen lista, clip no generado (en pausa) |
| 03-escaneo.mp4 | 4 s | imagen fija + Wan 2.2 | imagen lista, clip no generado (en pausa) |
| 06-cierre.mp4 | 3 s | imagen fija sin movimiento (1080×1920, 3,5 s) | borrador |

Cada toma tiene su imagen fija `<nombre>.png` a 1080×1920. Los clips de Wan salen a 480×832 y 16 fps.

- `fuente/generar.py`: imágenes fijas (flux.2-klein-4b). `fuente/base/`: candidatas elegidas.
- `fuente/animar.sh`: animación con Wan mediante el plugin, solo cuota gratuita.
