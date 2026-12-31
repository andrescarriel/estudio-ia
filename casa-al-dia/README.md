# Casa al día

Memoria privada de la casa: qué hay, cuándo se compró, cuánto dura y qué falta reponer. Implementa la primera versión del plan «Memoria de Casa». Es independiente del plugin estudio-ia, de LÜM y de Estantiva.

| Carpeta | Qué contiene |
|---|---|
| `web/nucleo.js` | Reglas del inventario, sin pantalla ni red |
| `web/app.js`, `estilo.css`, `index.html` | Pantalla. Se cargan en un artifact privado de Claude; este repositorio no contiene datos de ninguna casa |
| `esquemas/import-v1.json`, `ejemplos/` | Contrato JSON v1 y muestras ficticias |
| `web/local.js`, `publica.js` | Versión pública: guarda en el navegador de cada persona. `node casa-al-dia/publica.js` la arma en `docs/casa-al-dia/` para GitHub Pages |
| `pruebas/` | Aceptación (apartado 10 del plan) y recorridos en un teléfono simulado |

```bash
node --test casa-al-dia/pruebas/nucleo.test.js
```
```bash
node casa-al-dia/pruebas/pantalla.e2e.js
```
```bash
node casa-al-dia/pruebas/usuario.e2e.js
```
```bash
node casa-al-dia/publica.js && node casa-al-dia/pruebas/publica.e2e.js
```

`usuario.e2e.js` simula a una persona y cuenta toques, letras y preguntas por tarea. El tiempo que muestra es una estimación, no una medición.

## Decisiones

1. **Artifact privado en vez de FastAPI y SQLite.** Se abre ya en el celular, sin servidor ni costo mensual. A cambio, necesita la cuenta de Claude y conexión, y el espacio es de 100 MB y 25.000 documentos.
2. **Una confirmación es un documento que no se edita.** La base no tiene transacciones, así que un registro de 20 productos se guarda entero o no se guarda. Las existencias se calculan siempre desde el historial.
3. **Identificadores repetibles.** El mismo archivo produce el mismo identificador, y un reintento de red escribe en el mismo sitio. Deshacer agrega `rev-<id>`; no borra.
4. **Un solo saldo por producto para toda la casa.** El plan lo separa por ubicación. Aquí el lugar es una etiqueta para no preguntar «¿de dónde lo sacaste?» en cada toque. Por eso el recuento pide el total de la casa.
5. **Si un período empieza en cero, el tiempo corre desde que volvió a haber.** Así aprende quien solo toca «Se acabó».
6. **La fecha prevista parte del último recuento**, no del día en que se mira.
7. **Libras y onzas** se aceptan además de las unidades del contrato v1. Las onzas no se convierten, porque pueden ser peso o volumen.
8. **Vencimientos:** se guardan y se exportan, sin alertas, como pide el plan para esta etapa.
9. **Nombres y marcas.** Mismo nombre: se reconoce solo. Sinónimo, abreviatura, o marca o tamaño que faltaba: pregunta una vez y recuerda. Marca distinta: pregunta si se llevan juntas o aparte. Tamaño distinto: va aparte. Nada se une sin respuesta. El orden de las palabras no importa («pollo muslo» es «muslo de pollo»). Los cortes de carne van siempre separados entre sí y del animal a secas.
10. **Si queda otra marca o tamaño con el mismo nombre, no se manda a comprar.**
11. **Una línea puede llevar su propio tipo (`t`)**, para que «compré 2 leches, se acabó el cloro, usé 2 huevos» sea un solo registro.
12. **Unir repetidos suma lo de ambos.** Desde ahí, un recuento fija el total. `sameAt` guarda cuándo se unieron.
13. **La versión pública no comparte datos.** Compartir el artifact daría a otros la misma base, con permiso de escribir. Por eso la pública es una página aparte: sin cuenta, sin lectura de fotos, y con los datos solo en el navegador de cada quien. La copia de seguridad sirve para pasar de una a otra.
14. **Carga masiva: tres formas en una pantalla.** Foto (solo con Claude), dictar, o pedírselo a otra IA. La otra IA recibe un pedido listo y devuelve una tabla legible: `nombre | marca | cantidad | tamaño | precio total`. La app tolera saludos, bloques de código, tabuladores, «12 rollos», «6 x 355 ml» y casillas vacías. El JSON v1 sigue entrando.
    En la versión pública, el botón «Foto» abre el menú de compartir del teléfono con la imagen y el pedido; si no se puede, deja el pedido copiado.
    «Hablar» está en la barra de abajo. En la versión pública escucha el navegador; en la privada, el dictado de Claude donde exista (navegador Chromium y app de escritorio), y si no, el micrófono del teclado. No hay que elegir antes: «compré…», «tengo…», «se acabó…» y «usé…» deciden cada línea; sin verbo, pregunta si llegó o es lo que hay.
15. **El dictado no necesita comas.** Si aun así queda enredado y hay Claude, lo ordena él; si no, queda lo que entendió la app. Las facturas copiadas como texto entran sin totales ni pagos.
16. **Contar y subir la factura el mismo día** pregunta una vez si la compra ya estaba, para no sumarla doble.
17. **Pendiente:** una planilla con compras de varias fechas se anota con una sola; la app lo avisa.

## Página pública compartida con Entrenador

GitHub Pages sale de la rama `claude/eager-bell-3vn4jz`, carpeta `docs/`. Ahí viven dos apps: `docs/entrenador` y `docs/casa-al-dia`.

- Cada una cambia solo su carpeta. Antes de subir, `git fetch` y unir; nunca `--force` ni rehacer la rama.
- Si cambia la rama o carpeta de Pages, las dos carpetas van juntas.
- Comparten el almacenamiento del navegador. Esta app usa solo claves `casa-al-dia:`; Entrenador usa la base `entrenador-hipertrofia`, claves `eh` y cachés `entrenador-`. Nada de `localStorage.clear()` ni de borrar lo ajeno.

## Datos y mudanza a un servidor

Colecciones: `registros/<id>` (`t`, `at`, `rec`, `src`, `lines`), `productos/<id>` (cambios hechos a mano) y `lista/<id>`. Los tipos de movimiento son los del plan (`PURCHASE`, `COUNT`, `CONSUMED`, `WASTE`, `REVERSAL`…). Cantidades en milésimas enteras y dinero en centavos.

«Más > Traer o llevar datos > Descargar todo» entrega esas tres colecciones completas. En el modelo del plan, cada registro es un `import_batch` y cada línea un `stock_event`; `d` define la presentación y `al` es el alias confirmado. Conviene mudarse antes de unos 5.000 registros; la app avisa al pasar de 4.000.

## Pruebas del plan que no aplican a esta versión

- **8, segunda parte:** lotes con vencimientos distintos. No hay lotes todavía.
- **9:** contenedor, SQLite, acceso sin contraseña y CSRF. El acceso lo controla Claude.
- **10:** RAM y CPU del servidor. Sí se midió el cálculo con 2.000 productos y 50.000 movimientos.
