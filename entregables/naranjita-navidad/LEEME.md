# El naranjita desea feliz Navidad

Estado (24 dic 2026): **segunda versión, en 3D, para que Andrés la revise**. **Uso interno:** no se publica en ningún lado, es solo para enviarlo al equipo de desarrolladores (Andrés, 24 dic 2026).

- `naranjita-navidad-chat.mp4`: copia ligera (720p) para mandar por chat.
- `naranjita-navidad.mp4` (con música) y `naranjita-navidad-sin-musica.mp4` (voz y efectos).
- `audio/`: voz, efectos y música por separado. `GUION.md`, `storyboard.jpg`, `fotogramas/`.
- Proyecto editable: `montaje/escena3d.js` (personaje, sala, luces y animación), `montaje/escena.html` (página, textos y cierre), `montaje/montar.py` (tiempos, sonido, subtítulos), `montaje/voces.json` (textos).

1080×1920, 30 fps, H.264, −14 LUFS.

- **Personaje:** naranja original hecha de cubitos, con silueta de fruta y bufanda; el gorro le tapa toda la cabeza, hoja incluida. No es la mascota de Claude ni usa nada de Minecraft. Fue un criterio de la sesión que pasó el encargo; Andrés pidió «el dibujo de claude el naranjita» y falta que confirme.
- **Mundo:** caricatura realista en 3D: arbolito, medias, luces, regalos, chocolate caliente, ventana con nieve y un PC de escritorio sin marca. Todo modelado por código; no se usó Wan ni imágenes generadas.
- **Voz:** «narrador», ya autorizada en el catálogo, con el modelo expresivo v3 y bajada de tono por código. No imita a nadie.
- **Música:** «Jingle Bells» (1857, dominio público), sintetizada por código igual que los efectos.
- La voz se comprobó por transcripción; nadie la ha escuchado todavía.

Volver a montar: `python3 entregables/naranjita-navidad/montaje/montar.py <carpeta-de-trabajo>` (necesita `fuentes.css` y, al lado de esa carpeta, `tres/` con `npm i three esbuild`, ambos de licencia MIT; ver el encabezado del script). No gasta cuota de voz.
