# LÜM Reels de enero — planos realistas (generados con IA)

19 planos fotorrealistas, 9:16, solo manos y objetos. Reemplazan a los 14 planos ilustrados de la carpeta superior.
Nada se publica sin el sí de Andrés.

Cada plano tiene su imagen fija `<código>.png` a 1080×1920. Los clips de Wan salen a 480×832 y 16 fps, 2 s.

| Plano | Estado (2026-12-19, 05:30 UTC) | Observaciones de la imagen fija |
|---|---|---|
| 1A | imagen por rehacer (aprobado por Andrés); sin clip | hay más de 4 manos; ninguna toca aún la bandejita |
| 1B | clip listo (Wan, 480×832): bien. La pantalla encendida y una mano toma ese teléfono | 4 teléfonos, uno encendido en blanco |
| 1C | clip hecho pero MAL: tras el brindis las manos se retiran y en el último medio segundo aparece un anillo. Se rehace con otra semilla | 4 manos, pero solo 2 vasos |
| 1D | clip listo (Wan): bien, con poco movimiento (el teléfono se queda sobre el ticket) | el ticket tiene marcas impresas ilegibles y un código de barras inventado |
| 1E | clip hecho pero DUDOSO: el dedo toca y se retira, pero la mano se ve borrosa y con dedos confusos en la segunda mitad. Se rehace con otra semilla | toca un índice, no un pulgar; hay una segunda mano |
| 1F | clip listo (Wan): bien. El pulgar se mueve sobre la pantalla, que ya estaba encendida | la pantalla ya está encendida en la imagen |
| E-ap | clip listo (por código: la lámpara se enciende), 1080×1920 | sobre de papel kraft en vez de carpeta |
| E-ci | clip listo (Wan): bien. La mano estampa el sello y lo deja sobre el sobre | sobre kraft, sello de madera |
| 3A | clip listo (Wan): bien. La lupa baja por el ticket | ticket en blanco |
| 3B | clip listo (Wan): aceptable, con poco movimiento del resaltador | dos franjas amarillas verticales, no dos líneas de texto |
| 3C | imagen lista; clip pendiente de cuota | |
| 4A | imagen lista; clip pendiente de cuota | |
| 4B | imagen lista; clip pendiente de cuota | el teléfono se ve de frente con pantalla apagada |
| 4C | imagen lista; clip pendiente de cuota | |
| 2A | imagen lista; clip pendiente de cuota | empaques lisos sin etiqueta; sin cebollas; no hay mano en cuadro |
| 2B | imagen por rehacer (aprobado por Andrés); sin clip | empaques lisos; sin tomates ni cebollas; no hay mano en cuadro; el lugar es tropical genérico, no identificable como Panamá |
| 2C | clip listo (por código: cambio suave de luz), 1080×1920 | etiqueta blanca vacía en el arroz |
| 2D | imagen lista; clip pendiente de cuota | una mano, no dos |
| 5A | imagen lista; clip pendiente de cuota | etiquetas de góndola con marcas ilegibles; frascos borrosos al fondo |

- `fuente/generar.py`: imágenes fijas (flux.2-klein-4b). `fuente/base/`: candidatas elegidas.
- `fuente/animar.sh`: animación con Wan mediante el plugin, solo cuota gratuita.
