# Ejecutor en segundo plano sin administrar una máquina (opcional)

Un Worker de Cloudflare con una cola y una base D1 que acepta trabajos cerrados, los procesa aunque la sesión de Claude se cierre y guarda el resultado para consultarlo después. Usa el mismo contrato `/v1/trabajos` que el servidor propio.

**Estado: preparado y probado solo en simulación. No está desplegado y el plugin no lo necesita.** En el catálogo figura como ruta candidata: el código del plugin no permite ponerla en modo vivo hasta que se verifique.

```bash
node --test nube/pruebas/worker.test.mjs
```

Las 11 pruebas imitan D1 con SQLite local y usan dobles para la cola y el modelo. No demuestran el comportamiento real de Cloudflare.

## Qué hace y qué no

- Crea, consulta y cancela trabajos. Un reenvío con el mismo `cliente_id` devuelve el mismo trabajo.
- A la cola solo viaja el identificador. La cola puede entregar un mensaje dos veces: una transición atómica de estado con concesión temporal evita la doble ejecución.
- Una tarea programada cada 10 minutos recoge trabajos registrados sin encolar, reanuda los que esperaban cuota y retoma concesiones vencidas. La cola gratuita retiene 24 h: lo encolado hace más de 20 h se vuelve a enviar.
- El proyecto sale de la credencial, nunca del cuerpo. Solo acepta datos declarados públicos o sintéticos.
- El único cómputo es el enlace nativo de Workers AI con `@cf/google/gemma-4-26b-a4b-it`. No hace peticiones a otros destinos, no guarda claves de pago y no ejecuta FFmpeg ni modelos pesados.
- Un modelo retirado (error 5028, HTTP 410) deshabilita la ruta; la cuota gratuita agotada (error 3036) deja el trabajo en espera hasta el reinicio diario. No hay aviso automático a Claude: se consulta con el identificador.
- El resultado llega con `revision: pendiente`.

## Límites del plan gratuito (documentación oficial, 2026-12-11)

| Servicio | Límite gratuito | Al excederlo |
|---|---|---|
| Workers AI | 10.000 neuronas al día | falla con error 3036; no cobra |
| Workers | 100.000 peticiones al día, 10 ms de CPU por invocación, 50 subpeticiones, 5 tareas programadas | error 1027 |
| Queues | 10.000 operaciones al día, retención de 24 h | no documentado |
| D1 | 5 millones de filas leídas y 100.000 escritas al día, 5 GB | devuelve errores; no cobra |

Gemma cuesta 9.091 neuronas por millón de tokens de entrada y 27.273 por millón de salida: la asignación diaria alcanza para unos cientos de tareas cortas. El riesgo de cobro aparece **solo** si la cuenta pasa a Workers Paid. No lo hagas.

Sin verificar: que el consumidor de la cola quepa en 10 ms de CPU (la espera del modelo no cuenta como CPU, pero no se ha medido) y el comportamiento de Queues al superar su límite.

## Activación (tú, desde el navegador; nada de esto está hecho ni probado)

Hazlo solo si decides usarlo. Todo en el plan Free, sin tarjeta. Los nombres de los menús son orientativos: no he recorrido el panel de Cloudflare, así que pueden diferir.

1. Crea una cuenta gratuita en Cloudflare o usa la tuya. Comprueba en *Workers & Pages → Plans* que dice **Free**.
2. En el panel: *Workers & Pages → Create → Import a repository* y elige este repositorio con la carpeta raíz `nube`. Antes copia `wrangler.ejemplo.toml` a `wrangler.toml`.
3. Crea la base D1 `estudio-ia` (*Storage & Databases → D1*), pega su identificador en `wrangler.toml` y ejecuta `esquema.sql` en la pestaña *Console* de la base.
4. Crea la cola `estudio-ia-trabajos` (*Queues*).
5. Genera un token por proyecto (cualquier cadena aleatoria de 40 caracteres o más) y registra **solo su SHA-256** en la consola de D1:
   ```sql
   INSERT INTO credenciales(huella, proyecto, etiqueta) VALUES('SHA256_DEL_TOKEN', 'id-del-proyecto', 'claude-web');
   ```
   El token se guarda como Network secret del entorno de Claude Code web para el host exacto del Worker (cabecera `Authorization`, prefijo `Bearer`). No se copia al repositorio ni al chat.
6. Deja `MODO = "simulacion"`, despliega y prueba con un trabajo sintético. Solo entonces cambia a `"vivo"`.
7. Avísame para verificar el recorrido real y actualizar el catálogo; hasta entonces el plugin solo lo usa en simulación.

## Reversión

Borra el Worker, la cola y la base D1 desde el panel, y elimina el Network secret del entorno. El plugin sigue funcionando sin ellos.
