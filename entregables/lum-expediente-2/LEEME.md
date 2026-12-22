# Expediente LÜM · Caso 2: el comprobante impostor

Estado (22 dic 2026): **montada, lista para que Andrés la revise**. Nada publicado; nada se publica sin el sí de Andrés.

- `lum-expediente-2.mp4`: con cama musical sintetizada. `lum-expediente-2-sin-musica.mp4`: voz y efectos, para ponerle música en Canva.
- `audio/`: voz, efectos y cama por separado, ya alineados con el video.
- `GUION.md`, `PIE.md`, `storyboard.jpg`, `portada.jpg` y `fotogramas/` (uno por escena).
- Proyecto editable: `../lum-reels-enero-9x16/montaje/piezas/expediente-2.json` (textos, tiempos, sonidos) y `montaje/capa.html` (gráficos).

1080×1920, 30 fps, H.264, −14 LUFS. Los clips de Wan son de 480p ampliados: se ve suave en pantalla grande.

Factura, comercio, precios y pantallas del app son inventados y redibujados, nunca capturas reales.

## Falta antes de publicar

- Producto debe confirmar que LÜM rechaza los comprobantes de transferencia; la Ayuda no los nombra. **Sin esa confirmación no se publica.**
- «+10 Lümis» aplica a facturas recientes: confirmar que la regla siga vigente ese día.
- Nadie ha escuchado la voz todavía: la comprobación fue por transcripción, ritmo y tono (`../lum-reels-enero-9x16/montaje/VOZ.md`).
- Falta confirmar la licencia comercial de ElevenLabs. El plan de enero pide no publicar voz sintética hasta entonces.

## Volver a montar

```bash
python3 entregables/lum-reels-enero-9x16/montaje/montar.py expediente-2 <carpeta-de-trabajo>
```

Las tomas de voz usadas y sus tiempos están en `../lum-reels-enero-9x16/montaje/voces/`: rehacer el montaje no gasta cuota.
