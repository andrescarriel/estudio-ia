---
name: video
description: Crea un video corto o su borrador (guion, planos, clips con Wan 2.2, voz opcional, montaje y subtítulos). Úsala cuando el usuario diga «crea un video», «haz un clip», «storyboard», «anima esto», «monta un video» o pida locución con subtítulos.
---

# Video

Reglas: lee `${CLAUDE_PLUGIN_ROOT}/referencia/reglas.md`. En los ejemplos, `estudio` abrevia este comando (úsalo completo): `python3 "${CLAUDE_PLUGIN_ROOT}/scripts/estudio.py"`.

1. **Pide solo lo imprescindible que falte**: audiencia, objetivo, duración, formato y derechos sobre los materiales. Nada de rostros ni voces de personas reales.
2. Comprueba el estado sin gastar: `estudio diagnostico` (modo de `wan` y `elevenlabs`, pausas por cuota).
3. Delega la producción en el subagente `productor-wan` con esos datos. Él escribe el guion técnico, genera primero **un plano breve de prueba**, y solo si es apto y hay cuota completa los demás de forma secuencial.
4. **Voz**: no se usa sin permiso expreso del usuario para esa pieza, voz autorizada con derechos confirmados y cuota suficiente. Si falta algo, la entrega es guion y montaje sin locución. El plan gratuito de ElevenLabs no incluye licencia comercial y exige atribución.
5. **Si Wan falla**: storyboard, prompts y, si sirve, una maqueta rotulada. Nunca se presenta como generada por Wan.
6. **Entrega privada**: MP4, guion y SRT quedan en `.estudio-ia/salidas/` (fuera de Git). Envíaselos al usuario con la herramienta de envío de archivos de la sesión, o registra el entregable en el servidor propio si existe. No publiques en redes.
7. Registra el entregable (sin el binario): `estudio memoria alta --tipo entregable --titulo "…" --texto "guion, prompts, semillas y sha256"`.

Informa qué clips son de Wan en vivo, cuáles maqueta o simulación, el resultado de la verificación (duración, aspecto, audio, subtítulos) y qué no se pudo inspeccionar.
