# El naranjita desea feliz Navidad

Estado (24 dic 2026): **borrador completo para que Andrés lo revise**. Nada publicado.

- `naranjita-navidad.mp4` (con música) y `naranjita-navidad-sin-musica.mp4` (voz y efectos).
- `audio/`: voz, efectos y música por separado. `GUION.md`, `storyboard.jpg`, `fotogramas/`.
- Proyecto editable: `montaje/escena.html` (personaje y animación), `montaje/montar.py` (tiempos, sonido, subtítulos), `montaje/voces.json` (textos).

1080×1920, 30 fps, H.264, −14 LUFS.

- **Personaje:** es una mandarina original con gorro, no la mascota de Claude. Fue un criterio de la sesión que pasó el encargo; Andrés pidió «el dibujo de claude el naranjita» y falta que confirme.
- **Voz:** «narrador», ya autorizada en el catálogo, con el modelo expresivo v3 y bajada de tono por código. No imita a nadie. Falta confirmar la licencia comercial de ElevenLabs si se publica en una cuenta de marca.
- **Música:** «Jingle Bells» (1857, dominio público), sintetizada por código igual que los efectos.
- La voz se comprobó por transcripción; nadie la ha escuchado todavía.

Volver a montar: `python3 entregables/naranjita-navidad/montaje/montar.py <carpeta-de-trabajo>` (necesita `fuentes.css`, ver el encabezado del script). No gasta cuota de voz.
