# Entrenador de hipertrofia

App para el celular, en español, que propone la sesión según tu tiempo y el equipo que hay, muestra la técnica ilustrada, registra cada serie y sugiere la siguiente carga con reglas explicables. Sin cuentas, telemetría ni servidor propio.

## Usarla

- **Artefacto de Claude:** el enlace privado que se entrega en el chat. Se abre desde el teléfono con tu sesión de Claude.
- **Web portátil:** los mismos archivos servidos por cualquier alojamiento estático.

```bash
npm install
```

```bash
npm run construir
```

```bash
npm run servir
```

El último comando muestra la dirección para abrirla desde el teléfono en el mismo Wi-Fi. Hazlo solo en una red de confianza: es HTTP sin cifrar. Por HTTP guarda datos, pero **no abre sin conexión**: eso exige HTTPS. Para tenerlo, sube `dist/web` a un alojamiento con HTTPS y ábrelo una vez con internet. El lector de fotos queda disponible sin conexión después de usarlo una vez.

Cada dirección (artefacto, web local, otro dominio) guarda por separado. Para pasar de una a otra: **Progreso → Guardar mi progreso**, y en la otra **Importar progreso**.

## Primer uso

1. Alias, edad, experiencia y cuidados.
2. Elige lo más parecido a tu gimnasio y si usa kg o libras. Queda listo con máquinas, mancuernas, barras, discos y bancos **típicos**, marcados «por revisar». Corrige cada uno cuando lo tengas enfrente: «Coincide», tres datos (placas, primera, cuánto suma), tabla, foto o lista. También se puede desde la serie en curso. En un lugar ya creado, **Completar con pesos típicos** llena solo lo que falta.
   ¿Entrenas en casa? Elige **Solo bandas elásticas** o agrega **Bandas elásticas** a cualquier lugar y marca cuáles de las 4 dificultades tienes: ligera, media, fuerte y extra fuerte. Hay 37 ejercicios con banda y ninguno necesita anclaje. Con un **mat** se suman más de abdomen y glúteos.
3. En **Hoy**, tiempo y foco → **Ver mi sesión** → marca lo que hoy no esté → **Empezar**.
4. Registra carga, repeticiones y margen → **Guardar serie**.

La rutina lleva siempre al menos 4 ejercicios por grupo grande y 3 por grupo pequeño. Si no cabe en tu tiempo, la app no quita ejercicios: ofrece usar más minutos, priorizar un grupo o entrenar otro que sí quepa completo. Cada ejercicio muestra su descanso y puedes ajustarlo; también verás el descanso entre ejercicios.

Arriba, en **Hoy**, eliges cómo descansar en toda la rutina, con los minutos de cada opción:

- **Normal:** lo sugerido.
- **Corto:** cerca de 1 minuto entre series.
- **Biseries:** dos ejercicios seguidos y descansas al terminar los dos. La app los alterna sola.

Durante la sesión se cambia tocando el reloj bajo la imagen del ejercicio.

Las explicaciones son una guía general y simple para quien ya entrena; no reemplazan a un entrenador ni a un profesional de la salud.

El modo principiante viene desactivado. Se activa en **Perfil → Editar mis datos**.

Puedes tener varios lugares. Cada máquina lleva su historial; las mancuernas se comparan entre lugares cuando la unidad es la misma.

## Placas desde una foto

En una máquina: **Con una foto** → encuadra las etiquetas → **Leer etiquetas**. Se lee en el teléfono, no se guarda ni se envía, y siempre revisas la tabla antes de confirmar. Si no lee, toca cada placa para contarlas o pega una lista.

Formato de lista (una por línea o separadas por comas; `?` = desconocido):

```
1=5 kg, 2=10, 3=15, 4=?
```

Instrucción para que Claude la extraiga de una foto: *«Lee las placas de esta foto y respóndeme solo con posición=peso y unidad, así: 1=5 kg, 2=10 kg; escribe ? donde no se vea».* En ese caso la foto sí se envía a Claude: es tu decisión.

## Datos

- Se guardan en el navegador (IndexedDB; si no responde, localStorage, y al volver se unen los dos). Si el navegador bloquea ambos, la app avisa «Aquí no se guarda tu progreso»: pasa en ventanas privadas o dentro de otras apps; ábrela en Safari o Chrome.
- Los perfiles de un dispositivo están separados, pero **no son cuentas protegidas**.
- **Tu archivo** es la forma de volver: «Guardar mi archivo» (al crear el perfil, al cerrar cada entrenamiento y en Perfil) y «Abrir mi archivo» en la primera pantalla. Lleva perfil, preferencias, gimnasios e historial. En iPhone queda en Archivos, carpeta Descargas; en Android, en Descargas.
- Safari no permite que una página lea o escriba archivos sola: hace falta un toque. Mientras tanto, el navegador guarda cada serie.
- En el enlace de Claude, quien entra desde otra cuenta o sin cuenta **no puede descargar archivos**: la app lo dice y ofrece copiar el progreso como texto. La versión `dist/web` en una dirección propia no tiene ese límite.
- La copia en la cuenta de Claude ya no se ofrece. Sigue funcionando para quien la activó antes.
- El respaldo JSON contiene datos personales legibles.
- iPhone y algunos navegadores pueden borrar datos de sitios sin uso. Guarda tu archivo con frecuencia.

## Pruebas

```bash
npm run probar
```

```bash
npm run construir && npm run probar:ui
```

Las de interfaz necesitan Playwright con Chromium. Emulan un teléfono: **no sustituyen una prueba en un teléfono físico**. Detalle en [docs/VERIFICACION.md](docs/VERIFICACION.md). Fuentes y límites en [docs/FUENTES.md](docs/FUENTES.md).
