# LÜM Reels de enero — planos realistas (generados con IA)

19 planos fotorrealistas, 9:16, solo manos y objetos. Reemplazan a los 14 planos ilustrados de la carpeta superior.
Nada se publica sin el sí de Andrés.

Cada plano tiene su imagen fija `<código>.png` a 1080×1920. Los clips de Wan salen a 480×832 y 16 fps, 2 s.

| Plano | Estado (2026-12-21, 05:35 UTC) | Observaciones de la imagen fija |
|---|---|---|
| 1A | RETIRADO (20 dic, Andrés): «El grupo no cuadra» sale con un corte ya montado; no se rehace. Lo ya hecho se conserva | hay más de 4 manos; ninguna toca aún la bandejita |
| 1B | clip listo (Wan, 480×832): bien. La pantalla encendida y una mano toma ese teléfono | 4 teléfonos, uno encendido en blanco |
| 1C | RETIRADO (20 dic, Andrés): «El grupo no cuadra» sale con un corte ya montado; no se rehace. Lo ya hecho se conserva | 4 manos, pero solo 2 vasos |
| 1D | clip listo (Wan): bien, con poco movimiento (el teléfono se queda sobre el ticket) | el ticket tiene marcas impresas ilegibles y un código de barras inventado |
| 1E | RETIRADO (20 dic, Andrés): «El grupo no cuadra» sale con un corte ya montado; no se rehace. Lo ya hecho se conserva | toca un índice, no un pulgar; hay una segunda mano |
| 1F | clip listo (Wan): bien. El pulgar se mueve sobre la pantalla, que ya estaba encendida | la pantalla ya está encendida en la imagen |
| E-ap | clip listo (por código: la lámpara se enciende), 1080×1920 | sobre de papel kraft en vez de carpeta |
| E-ci | clip listo (Wan): bien. La mano estampa el sello y lo deja sobre el sobre | sobre kraft, sello de madera |
| 3A | clip listo (Wan): bien. La lupa baja por el ticket | ticket en blanco |
| 3B | clip listo (Wan): aceptable, con poco movimiento del resaltador | dos franjas amarillas verticales, no dos líneas de texto |
| 3C | imagen y clip listos (`3C.mp4`, 20 dic): el teléfono se mueve apenas sobre el ticket | |
| 4A | imagen y clip listos (`4A.mp4`, rehecho el 21 dic con semilla 21): la mano dobla el papel pequeño y se retira; al final queda la mano abierta en cuadro | |
| 4B | imagen y clip listos (`4B.mp4`, 20 dic): poco movimiento | el teléfono se ve de frente con pantalla apagada |
| 4C | imagen y clip listos (`4C.mp4`, 20 dic): la mano con el papel sale de cuadro en la primera mitad | |
| 2A | imagen y clip listos (`2A.mp4`, 20 dic): leve vaivén del carrito | empaques lisos sin etiqueta; sin cebollas; no hay mano en cuadro |
| 2B | imagen por rehacer (aprobado por Andrés); sin clip | empaques lisos; sin tomates ni cebollas; no hay mano en cuadro; el lugar es tropical genérico, no identificable como Panamá |
| 2C | clip listo (por código: cambio suave de luz), 1080×1920 | etiqueta blanca vacía en el arroz |
| 2D | imagen y clip listos (`2D.mp4`, 20 dic): la mano se retira de la bolsa | una mano, no dos |
| 5A | imagen y clip listos (`5A.mp4`, 21 dic, semilla 23): la mano inclina la caja en la góndola. Un primer intento se descartó (al sacar la caja aparecía una pecera inventada) | etiquetas de góndola con marcas ilegibles; frascos borrosos al fondo |

- `fuente/generar.py`: imágenes fijas (flux.2-klein-4b). `fuente/base/`: candidatas elegidas.
- `fuente/animar.sh`: animación con Wan mediante el plugin, solo cuota gratuita.

## Montaje (22 dic 2026)

De los 15 planos con clip, 14 ya están montados en cuatro Reels, con voz, efectos y cama: `../../lum-expediente-1/`, `../../lum-expediente-2/`, `../../lum-mismo-carrito/` (borrador: falta 2B) y `../../lum-empaque-grande/` (reserva). El proyecto editable está en `../montaje/`. 1B no se usa: era de «El grupo no cuadra», que sale con otro corte.

Para insertar 2B: guardar el clip como `2B.mp4` en esta carpeta y correr, desde la raíz, `python3 entregables/lum-reels-enero-9x16/montaje/montar.py mismo-carrito <carpeta-de-trabajo>` y después `python3 entregables/lum-reels-enero-9x16/montaje/documentos.py`. La carpeta de trabajo necesita `fonts/` con `npm i @fontsource/poppins @fontsource/ibm-plex-mono`.
