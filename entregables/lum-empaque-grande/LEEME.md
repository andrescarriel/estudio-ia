# La trampa del empaque grande

Estado (22 dic 2026): **montada, lista para que Andrés la revise**. Nada publicado; nada se publica sin el sí de Andrés.

- `lum-empaque-grande.mp4`: con cama musical sintetizada. `lum-empaque-grande-sin-musica.mp4`: voz y efectos, para ponerle música en Canva.
- `audio/`: voz, efectos y cama por separado, ya alineados con el video.
- `GUION.md`, `PIE.md`, `storyboard.jpg`, `portada.jpg` y `fotogramas/` (uno por escena).
- Proyecto editable: `../lum-reels-enero-9x16/montaje/piezas/empaque-grande.json` (textos, tiempos, sonidos) y `montaje/capa.html` (gráficos).

1080×1920, 30 fps, H.264, −14 LUFS. Los clips de Wan son de 480p ampliados: se ve suave en pantalla grande.

Factura, comercio, precios y pantallas del app son inventados y redibujados, nunca capturas reales. Cuentas: 2.10 ÷ 250 × 100 = 0.84; 4.45 ÷ 500 × 100 = 0.89.

## Falta antes de publicar

- Los precios son inventados. El plan pedía usar los que diera la góndola: si Andrés los prefiere reales, se cambian en el JSON y se vuelve a renderizar.
- Nadie ha escuchado la voz todavía: la comprobación fue por transcripción, ritmo y tono (`../lum-reels-enero-9x16/montaje/VOZ.md`).
- Falta confirmar la licencia comercial de ElevenLabs. El plan de enero pide no publicar voz sintética hasta entonces.

## Volver a montar

```bash
python3 entregables/lum-reels-enero-9x16/montaje/montar.py empaque-grande <carpeta-de-trabajo>
```

Las tomas de voz usadas y sus tiempos están en `../lum-reels-enero-9x16/montaje/voces/`: rehacer el montaje no gasta cuota.
