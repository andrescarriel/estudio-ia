# LÜM Reels de enero — planos realistas (generados con IA)

19 planos fotorrealistas, 9:16, solo manos y objetos. Reemplazan a los 14 planos ilustrados de la carpeta superior.
Nada se publica sin el sí de Andrés.

Cada plano tiene su imagen fija `<código>.png` a 1080×1920. Los clips de Wan salen a 480×832 y 16 fps, 2 s.

| Plano | Estado (2026-12-20, 05:20 UTC) | Observaciones de la imagen fija |
|---|---|---|
| 1A | imagen por rehacer (aprobado por Andrés); sin clip | hay más de 4 manos; ninguna toca aún la bandejita |
| 1B | clip listo (Wan, 480×832): bien. La pantalla encendida y una mano toma ese teléfono | 4 teléfonos, uno encendido en blanco |
| 1C | clip rehecho (semilla 12, 20 dic) pero sigue DUDOSO: sirve solo el primer segundo; después las manos se separan y aparecen vasos de más. Se rehace con otra semilla | 4 manos, pero solo 2 vasos |
| 1D | clip listo (Wan): bien, con poco movimiento (el teléfono se queda sobre el ticket) | el ticket tiene marcas impresas ilegibles y un código de barras inventado |
| 1E | clip rehecho (semilla 12, 20 dic) pero sigue MAL: sirve menos de un segundo; el dedo se va y al final entran dedos deformes. Se rehace con otra semilla | toca un índice, no un pulgar; hay una segunda mano |
| 1F | clip listo (Wan): bien. El pulgar se mueve sobre la pantalla, que ya estaba encendida | la pantalla ya está encendida en la imagen |
| E-ap | clip listo (por código: la lámpara se enciende), 1080×1920 | sobre de papel kraft en vez de carpeta |
| E-ci | clip listo (Wan): bien. La mano estampa el sello y lo deja sobre el sobre | sobre kraft, sello de madera |
| 3A | clip listo (Wan): bien. La lupa baja por el ticket | ticket en blanco |
| 3B | clip listo (Wan): aceptable, con poco movimiento del resaltador | dos franjas amarillas verticales, no dos líneas de texto |
| 3C | imagen y clip listos (`3C.mp4`, 20 dic): el teléfono se mueve apenas sobre el ticket | |
| 4A | clip hecho (20 dic) pero MAL: el papel pequeño se deforma y termina como una cajita doblada. Se rehace con otra semilla | |
| 4B | imagen y clip listos (`4B.mp4`, 20 dic): poco movimiento | el teléfono se ve de frente con pantalla apagada |
| 4C | imagen y clip listos (`4C.mp4`, 20 dic): la mano con el papel sale de cuadro en la primera mitad | |
| 2A | imagen y clip listos (`2A.mp4`, 20 dic): leve vaivén del carrito | empaques lisos sin etiqueta; sin cebollas; no hay mano en cuadro |
| 2B | imagen por rehacer (aprobado por Andrés); sin clip | empaques lisos; sin tomates ni cebollas; no hay mano en cuadro; el lugar es tropical genérico, no identificable como Panamá |
| 2C | clip listo (por código: cambio suave de luz), 1080×1920 | etiqueta blanca vacía en el arroz |
| 2D | imagen y clip listos (`2D.mp4`, 20 dic): la mano se retira de la bolsa | una mano, no dos |
| 5A | imagen lista; clip pendiente (la cuota se agotó el 20 dic a las 05:17 UTC) | etiquetas de góndola con marcas ilegibles; frascos borrosos al fondo |

- `fuente/generar.py`: imágenes fijas (flux.2-klein-4b). `fuente/base/`: candidatas elegidas.
- `fuente/animar.sh`: animación con Wan mediante el plugin, solo cuota gratuita.
