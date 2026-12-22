# Verificación de voz

Verifica las locuciones: transcripción local (faster-whisper small) contra el guion, ritmo, pausa máxima y tono. No sustituye escucharla.

| Pieza | Toma | Dura | Pal/s | Pausa máx. | Tono medio (rango) | Coincide | Lo que oyó el transcriptor |
|---|---|---|---|---|---|---|---|
| empaque-grande | a | 2.6 s | 2.7 | 0.24 s | 212 Hz (193–343) | 100 % | ¿Cuál sale más barato? Tienes tres segundos. |
| empaque-grande | b | 3.2 s | 3.2 | 0.08 s | 242 Hz (200–328) | 90 % | Divide el precio entre los gramos y multiplica por 100. |
| empaque-grande | c | 4.1 s | 3.2 | 0.18 s | 269 Hz (197–356) | 100 % | Aquí, el grande sale más caro, no siempre pasa, por eso se calcula. |
| empaque-grande | d | 3.2 s | 2.8 | 0.16 s | 258 Hz (195–340) | 82 % | Enlún guardas la factura y recuerdas cuánto pagaste. |
| expediente-1 | a | 3.4 s | 3.2 | 0.26 s | 136 Hz (105–195) | 63 % | pagó 32,40 y algo no le cuadraba. |
| expediente-1 | b | 2.5 s | 3.3 | 0.28 s | 119 Hz (104–183) | 100 % | El total no dice nada. El detalle sí. |
| expediente-1 | c | 3.9 s | 2.6 | 0.16 s | 145 Hz (109–205) | 100 % | mismo aceite, mismo precio, dos veces y solo llevó uno. |
| expediente-1 | d | 2.7 s | 3.3 | 0.16 s | 138 Hz (100–195) | 100 % | Revisa las líneas antes de salir de la caja. |
| expediente-1 | e | 4.1 s | 2.9 | 0.24 s | 125 Hz (104–163) | 100 % | Ya saliste? Vuelve con la factura. Esa línea repetida es tu prueba. |
| expediente-1 | f | 4.3 s | 2.8 | 0.16 s | 148 Hz (119–207) | 100 % | En LUM, cada factura queda guardada con sus productos y sus precios. |
| expediente-1 | g | 3.2 s | 2.2 | 0.30 s | 130 Hz (115–198) | 100 % | caso cerrado. El próximo, el comprobante impostor. |
| expediente-2 | a | 3.5 s | 2.9 | 0.26 s | 148 Hz (124–224) | 100 % | Pago tiene el comprobante y aún así no le sirvió. |
| expediente-2 | b | 2.8 s | 2.8 | 0.30 s | 133 Hz (108–200) | 100 % | ¿Eso es una factura? Veamos los dos papeles. |
| expediente-2 | c | 2.3 s | 2.2 | 0.14 s | 130 Hz (113–190) | 100 % | El comprobante dice cuánto pagaste. |
| expediente-2 | d | 4.2 s | 3.3 | 0.18 s | 150 Hz (113–213) | 100 % | La factura dice que compraste a quién y trae el código de la DGI. |
| expediente-2 | e | 2.5 s | 3.3 | 0.22 s | 177 Hz (136–222) | 100 % | pide siempre la factura. Es la que vale. |
| expediente-2 | f | 2.0 s | 2.6 | 0.20 s | 133 Hz (103–152) | 100 % | escanea la factura con LUM. |
| expediente-2 | h | 2.6 s | 2.7 | 0.16 s | 136 Hz (104–211) | 100 % | y suma Lumis por cada factura reciente. |
| expediente-2 | g | 2.6 s | 1.9 | 0.38 s | 176 Hz (121–222) | 100 % | caso cerrado. ¿Cuál investigamos ahora? |
| mismo-carrito | a | 3.3 s | 2.7 | 0.26 s | 281 Hz (200–356) | 100 % | Mismo carrito, dos tiendas. ¿En cuál sale más barato? |
| mismo-carrito | b | 4.8 s | 2.3 | 0.20 s | 281 Hz (208–348) | 91 % | 7 productos, mismo tamaño, con los precios promedio que publica Acodeco. |
| mismo-carrito | c | 2.3 s | 2.6 | 0.20 s | 276 Hz (200–319) | 55 % | en el Super 16.28. |
| mismo-carrito | d | 3.1 s | 3.3 | 0.16 s | 250 Hz (193–328) | 59 % | en la tienda del barrio 21-79. |
| mismo-carrito | e | 2.0 s | 2.4 | 0.16 s | 219 Hz (192–287) | 100 % | La mayor diferencia, el café. |
| mismo-carrito | f | 3.1 s | 3.9 | 0.18 s | 254 Hz (196–332) | 100 % | Pero al súper hay que ir, suma el pasaje y el tiempo. |
| mismo-carrito | h | 3.2 s | 3.4 | 0.14 s | 258 Hz (208–348) | 91 % | En Loom, guardas tus facturas y comparas lo que pagas tú. |
| mismo-carrito | z | 2.0 s | 2.6 | 0.06 s | 222 Hz (188–356) | 100 % | ¿Qué carrito comparamos la próxima? |

## Voz dentro de la mezcla final

Transcripción del MP4 completo (voz, efectos y cama juntos):

- **expediente-1:** pagó 32,40 y algo no le cuadraba. El total no dice nada. El detalle sí. Mismo aceite, mismo precio, dos veces y sólo llevó uno. Revisa las líneas antes de salir de la caja. ¿Ya saliste? Vuelve con la factura. Esa línea repetida es tu prueba. En LUM, cada factura queda guardada con sus productos y sus precios. Caso cerrado. El próximo, el comprobante impostor.
- **expediente-2:** Pago tiene el comprobante y aún así no le sirvió. ¿Eso es una factura? Veamos los dos papeles. El comprobante dice cuánto pagaste. La factura dice que compraste a quién y trae el código de la DGI. Pide siempre la factura, es la que vale. Escanea la factura con LUM. Y suma LUMis por cada factura reciente. Caso cerrado. ¿Cuál investigamos ahora?
- **mismo-carrito:** ¿Mismo Carrito, dos tiendas? ¿En cuál sale más barato? ¿Siete productos, mismo tamaño, con los precios promedio que publica Acodeco? En el Super 16 con 28. En la Tienda del Barrio 21 con 79. La mayor diferencia, el café. Pero al Super hay que ir, suma el pasaje y el tiempo. En Loom, guardas tus facturas y comparas lo que pagas tú. ¿Qué Carrito comparamos la próxima? Subtítulos realizados por la comunidad de Amara.org
- **empaque-grande:** ¿Cuál sale más barato? Tienes tres segundos. Divide el precio entre los gramos y multiplica por cien. Aquí el grande sale más caro, no siempre pasa, por eso se calcula. Enlún guardas la factura y recuerdas cuánto pagaste.

La frase final «Subtítulos realizados por la comunidad de Amara.org» no está en el audio: es un error conocido del transcriptor cuando solo queda música.
