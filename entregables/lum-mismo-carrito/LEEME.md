# El mismo carrito, dos tiendas

Estado (22 dic 2026): **borrador, falta un plano**. Nada publicado; nada se publica sin el sí de Andrés.

- `lum-mismo-carrito-borrador-sin-2B.mp4`: con cama musical sintetizada. `lum-mismo-carrito-borrador-sin-2B-sin-musica.mp4`: voz y efectos, para ponerle música en Canva.
- `audio/`: voz, efectos y cama por separado, ya alineados con el video.
- `GUION.md`, `PIE.md`, `storyboard.jpg`, `portada.jpg` y `fotogramas/` (uno por escena).
- Proyecto editable: `../lum-reels-enero-9x16/montaje/piezas/mismo-carrito.json` (textos, tiempos, sonidos) y `montaje/capa.html` (gráficos).

1080×1920, 30 fps, H.264, −14 LUFS. Los clips de Wan son de 480p ampliados: se ve suave en pantalla grande.

Precios: [ACODECO, canasta básica, supermercados y rutas, 2.ª quincena de noviembre de 2026](https://www.acodeco.gob.pa/wp-content/uploads/2026/12/CBA_PreciosSupermercadosXRutas_2daNov2026.pdf), consultado el 22 de diciembre de 2026. Promedio simple de las tiendas con precio, calculado por código: `../lum-reels-enero-9x16/montaje/precios-acodeco.csv`. Las facturas del app son inventadas.

## Falta antes de publicar

- **Falta el plano 2B.** El generador de imágenes sigue rechazando todo; el tramo de «En el barrio» lleva un fondo rotulado como borrador. Al guardar `realista/2B.mp4` y correr el comando de abajo, el plano entra solo y el archivo deja de llamarse borrador.
- El plan pedía cinco productos comprados el mismo día en dos tiendas, con tickets reales. Esta versión usa promedios oficiales de siete productos porque no hay esa compra. Es otra evidencia: Andrés decide si le sirve.
- El promedio de supermercados de ACODECO incluye tiendas de Xtra, y el plan pide no usarlas. No se nombra ninguna tienda en pantalla. Andrés decide.
- ACODECO llama «rutas» a minisúper, abarroterías y tiendas de barrio; en pantalla dice «barrio».
- Nadie ha escuchado la voz todavía: la comprobación fue por transcripción, ritmo y tono (`../lum-reels-enero-9x16/montaje/VOZ.md`).
- Falta confirmar la licencia comercial de ElevenLabs. El plan de enero pide no publicar voz sintética hasta entonces.

## Volver a montar

```bash
python3 entregables/lum-reels-enero-9x16/montaje/montar.py mismo-carrito <carpeta-de-trabajo>
```

Las tomas de voz usadas y sus tiempos están en `../lum-reels-enero-9x16/montaje/voces/`: rehacer el montaje no gasta cuota.
