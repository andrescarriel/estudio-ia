# Reel «Le pregunté a mis facturas» — tomas generadas con IA

Tomas fotorrealistas generadas con IA (no grabadas) para el reel del mes de LÜM. Solo manos y objetos, papeles en blanco.
Nada se publica sin el sí de Andrés.

**Cambio del 2026-12-18 (20:51 UTC):** Andrés genera él mismo los clips en su Gemini. Aquí no se anima ninguna toma con Wan.
Las imágenes fijas y 06-cierre.mp4 quedan como referencia. El rótulo «Hecho con IA» lo pone el montaje.

| Archivo | Pedido | Cómo se hace | Estado (2026-12-18) |
|---|---|---|---|
| 01-pila.mp4 | ≥2 s | imagen fija + Wan 2.2 | imagen lista; sin clip: lo genera Andrés en Gemini |
| 02a-bolsillo.mp4 | ≥1 s | imagen fija + Wan 2.2 | imagen lista; sin clip: lo genera Andrés en Gemini |
| 02b-guantera.mp4 | ≥1 s | imagen fija + Wan 2.2 | imagen lista; sin clip: lo genera Andrés en Gemini |
| 02c-monedero.mp4 | ≥1 s | imagen fija + Wan 2.2 | imagen lista; sin clip: lo genera Andrés en Gemini |
| 02d-bolsa.mp4 | ≥1 s | imagen fija + Wan 2.2 | imagen lista; sin clip: lo genera Andrés en Gemini |
| 03-escaneo.mp4 | ideal 7 s | dos clips de 4 s encadenados (el segundo parte del último fotograma del primero) | imagen lista; sin clip: lo genera Andrés en Gemini |
| 06-cierre.mp4 | ≥4 s | imagen fija sin movimiento, 1080×1920, 4,5 s | listo |

Cada toma tiene su imagen fija `<nombre>.png` a 1080×1920. Los clips de Wan salen a 480×832 y 16 fps, sin audio.

Diferencia conocida entre tomas: las manos no son idénticas de una toma a otra (el generador gratuito no admite imagen de referencia).

- `fuente/generar.py`: imágenes fijas (flux.2-klein-4b). `fuente/base/`: candidatas elegidas.
- `fuente/animar.sh`: animación con Wan mediante el plugin, solo cuota gratuita.
- `borrador-ilustrado/`: primer borrador en estilo cómic, descartado al elegirse el estilo fotorrealista.
