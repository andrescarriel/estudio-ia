# Video navideño familiar (personal, no es de LÜM)

Reel vertical 9:16 (1080×1920, 30 fps, ~58 s) con 13 fotos familiares, nieve, luces, transiciones y texto letra por letra.

**Las fotos y el video NO se guardan en el repositorio** (son personales). Las fotos están en el artefacto
«Video navideño familiar: mockup» (img/f01.jpg … f12.jpg); el borrador se entrega a Andrés directamente.

## Estado (2026-12-19, borrador v4)

- Montaje completo (13 fotos + pantalla dibujada de Panamá con el Puente de las Américas), ~59 s.
- Voces: narrador (ElevenLabs, alias `narrador`, 182 caracteres) y notas de voz reales de Tomás, papá y mamá
  (`navidad-tomas|papa|mama.mp3`, fuera del repo). El texto en pantalla sigue lo que dijeron de verdad
  (transcrito localmente), no el guion original; los tiempos `ty` de `escenas.json` están calados con cada nota.
- Texto: sin efectos de letras; cada palabra aparece suave cuando se dice. Las palabras marcadas con *asteriscos* en `escenas.json` van grandes y doradas, el resto más pequeño.
- Fuentes: Tomás, papá y mamá en Nunito Black (sustituto libre de Avenir, que es de pago); narrador Henny Penny; títulos Titan One.
- Sin música (la pone Andrés).
- Pendiente: visto bueno de Andrés; voz de narrador más «crooner» requiere que autorice una voz nueva; imagen realista de Panamá cuando vuelva el generador.

## Cómo reconstruir

    node fuente/construir.js <fotos> <node_modules/@fontsource> <carpeta-audio> <carpeta-trabajo> <salida.mp4>

Fuentes: `npm i @fontsource/titan-one @fontsource/lilita-one @fontsource/henny-penny @fontsource/nunito`.
Audio del narrador: `.estudio-ia/salidas/navidad-narr1..4.mp3` (no versionado; se regenera con `voz locucion`).
