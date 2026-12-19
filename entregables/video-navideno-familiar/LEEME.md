# Video navideño familiar (personal, no es de LÜM)

Reel vertical 9:16 (1080×1920, 30 fps, ~58 s) con 13 fotos familiares, nieve, luces, transiciones y texto letra por letra.

**Las fotos y el video NO se guardan en el repositorio** (son personales). Las fotos están en el artefacto
«Video navideño familiar: mockup» (img/f01.jpg … f12.jpg); el borrador se entrega a Andrés directamente.

## Estado (2026-12-19)

- Borrador v2 hecho (suma f13 y pantalla dibujada de Panamá con el Puente de las Américas): montaje completo + voz del narrador (ElevenLabs, alias `narrador` del catálogo autorizado, 182 caracteres).
- Sin música (la pone Andrés).
- Falta: notas de voz de Tomás, papá y mamá. Al llegar, guardarlas como `navidad-<nombre>.mp3` y poner `"audio": "<nombre>"`
  en su escena de `fuente/escenas.json`; ajustar `d` (duración) de cada escena a la nota.
- Pendiente de decidir: voz del narrador más «crooner» (requiere que Andrés autorice una voz nueva en el catálogo).

## Cómo reconstruir

    node fuente/construir.js <fotos> <node_modules/@fontsource> <carpeta-audio> <carpeta-trabajo> <salida.mp4>

Fuentes: `npm i @fontsource/titan-one @fontsource/lilita-one @fontsource/henny-penny`.
Audio del narrador: `.estudio-ia/salidas/navidad-narr1..4.mp3` (no versionado; se regenera con `voz locucion`).
