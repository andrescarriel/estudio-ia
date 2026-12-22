"""Escribe GUION.md, PIE.md y LEEME.md de cada pieza a partir del mismo JSON que usa el montaje, para que no se desfasen."""
import sys, pathlib
sys.dont_write_bytecode = True
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import fondos
from montar import linea, RAIZ

GRAF = {'total': '«Pagó $32.40» se enciende con la lámpara', 'factura': 'factura nítida; se resaltan las dos líneas de aceite, «×2» y se tacha la que sobra',
        'aro': 'aro dorado sobre la línea repetida', 'sello': 'sello «CASO CERRADO»', 'cierre': 'logo LÜM con las dos monedas, lema y botón',
        'dosA': 'comprobante de transferencia sin marca, monto resaltado', 'dosB': 'factura con productos, comercio y QR resaltados', 'escaneo': 'marco y línea de escaneo',
        'versus': 'etiquetas «Súper $?» y «Barrio $?»', 'reglas': 'siete productos con su medida y la fuente', 'super': 'lista y total 16.28', 'barrio': 'lista comparada y total 21.79',
        'cafe': 'barras de diferencia: total 5.51, café 2.36', 'ir': '«+ pasaje», «+ tiempo»', 'precios': 'precios y cuenta regresiva 3-2-1', 'formula': 'precio ÷ gramos × 100 y las dos cuentas', 'resultado': '0.84 contra 0.89 por 100 g'}
UI = {'visor': 'visor de escaneo', 'detalle': 'detalle de factura', 'detalle3': 'detalle de factura', 'historial': 'lista de facturas', 'registrada': 'factura registrada, +10 Lümis', 'pago': '«Pago enviado», sin marca'}
VOZ = 'Nadie ha escuchado la voz todavía: la comprobación fue por transcripción, ritmo y tono (`../lum-reels-enero-9x16/montaje/VOZ.md`).'
LIC = 'Falta confirmar la licencia comercial de ElevenLabs. El plan de enero pide no publicar voz sintética hasta entonces.'
FIC = 'Factura, comercio, precios y pantallas del app son inventados y redibujados, nunca capturas reales.'
D = {
 'expediente-1': dict(fecha='15 de enero', ficha=['«Pagó $32.40» en grande sobre una mesa oscura, con sobre y lupa', 'se enciende la lámpara y el total brilla', 'algo en esa factura no cuadra', 'el mismo aceite cobrado dos veces; LÜM guarda la factura con sus productos y precios'],
   pie='Caso 1: pagó 32.40 y algo no le cuadraba. El total no dice nada; el detalle de la factura, sí. Revisa las líneas antes de salir de la caja. Caso recreado, personajes ficticios. ¿Te pasó algo parecido? Cuéntalo en comentarios (sin fotos de tu factura) y puede ser el caso 3.',
   pend=[VOZ, LIC, 'No promete reembolso: dice que la línea repetida es la prueba para reclamar en la caja.'], dato=FIC),
 'expediente-2': dict(fecha='19 de enero', ficha=['una mano muestra un teléfono con «Pago enviado $12.50»', 'el teléfono se acerca y entra «Pagó»', 'tiene el comprobante y no le sirvió', 'el comprobante dice cuánto; la factura dice qué, a quién y trae el QR de la DGI, y esa es la que LÜM registra'],
   pie='Caso 2: pagó, tiene el comprobante y aun así no le sirvió. El comprobante de transferencia dice cuánto pagaste; la factura dice qué compraste y a quién. Pídela siempre y escanéala con LÜM. Caso recreado, personajes ficticios. ¿Qué caso investigamos ahora?',
   pend=['Producto debe confirmar que LÜM rechaza los comprobantes de transferencia; la Ayuda no los nombra. **Sin esa confirmación no se publica.**', '«+10 Lümis» aplica a facturas recientes: confirmar que la regla siga vigente ese día.', VOZ, LIC], dato=FIC),
 'mismo-carrito': dict(fecha='11 y 13 de enero', ficha=['carrito lleno con las etiquetas «Súper $?» y «Barrio $?»', 'las etiquetas caen y el carrito se mueve', '¿en cuál tienda sale más barato el mismo carrito?', '16.28 contra 21.79, con el café como mayor diferencia; en LÜM comparas lo que pagas tú'],
   pie='Siete productos, mismo tamaño: 16.28 en supermercados y 21.79 en minisúper y abarroterías. Son precios promedio que publica ACODECO para la provincia de Panamá, segunda quincena de noviembre de 2026; tu tienda puede ser distinta. Falta sumar el pasaje y el tiempo de ir. ¿Qué carrito comparamos la próxima?',
   pend=['**Falta el plano 2B.** El generador de imágenes sigue rechazando todo; el tramo de «En el barrio» lleva un fondo rotulado como borrador. Al guardar `realista/2B.mp4` y correr el comando de abajo, el plano entra solo y el archivo deja de llamarse borrador.',
     'El plan pedía cinco productos comprados el mismo día en dos tiendas, con tickets reales. Esta versión usa promedios oficiales de siete productos porque no hay esa compra. Es otra evidencia: Andrés decide si le sirve.',
     'El promedio de supermercados de ACODECO incluye tiendas de Xtra, y el plan pide no usarlas. No se nombra ninguna tienda en pantalla. Andrés decide.',
     'ACODECO llama «rutas» a minisúper, abarroterías y tiendas de barrio; en pantalla dice «barrio».', VOZ, LIC],
   dato='Precios: [ACODECO, canasta básica, supermercados y rutas, 2.ª quincena de noviembre de 2026](https://www.acodeco.gob.pa/wp-content/uploads/2026/12/CBA_PreciosSupermercadosXRutas_2daNov2026.pdf), consultado el 22 de diciembre de 2026. Promedio simple de las tiendas con precio, calculado por código: `../lum-reels-enero-9x16/montaje/precios-acodeco.csv`. Las facturas del app son inventadas.'),
 'empaque-grande': dict(fecha='reserva', ficha=['góndola con dos etiquetas: $2.10 y $4.45', 'una mano inclina la caja y caen los precios', 'tienes tres segundos para decir cuál sale más barato', 'precio ÷ gramos × 100: el grande sale más caro; LÜM guarda cuánto pagaste'],
   pie='¿El grande siempre sale más barato? No siempre. Precio ÷ gramos × 100 te da cuánto cuestan 100 gramos. Guárdalo para tu próxima compra.',
   pend=['Los precios son inventados. El plan pedía usar los que diera la góndola: si Andrés los prefiere reales, se cambian en el JSON y se vuelve a renderizar.', VOZ, LIC], dato=FIC + ' Cuentas: 2.10 ÷ 250 × 100 = 0.84; 4.45 ÷ 500 × 100 = 0.89.')}

for p, x in D.items():
    P = linea(p)
    s = RAIZ / 'entregables' / P['id']
    s.mkdir(exist_ok=True)
    g = [f"# Guion · {P['titulo']}\n", f"{P['dur']:.1f} s · 9:16 · voz «{P['voz']}» · {x['fecha']}\n", '## Ficha 0–3\n']
    g += [f'- **{a}:** {b}.' for a, b in zip(('Primer cuadro', 'Cambio en 0–1.5 s', 'Promesa antes de 3 s', 'Pago y vínculo con LÜM'), x['ficha'])]
    g += ['\n## Escenas\n', '| Tiempo | Plano | Se compone encima | Voz | Sonido |', '|---|---|---|---|---|']
    for e in P['escenas']:
        c = e.get('clip') or (f"{e['fondo']} oscurecido" if e.get('fondo') else 'solo gráfico')
        en = [('la factura impresa en el papel' + (', aceite resaltado' if e.get('marca') else ''))] if e.get('imp') and e.get('g') not in ('dosA', 'dosB') else []
        en += [f"pantalla: {UI[e['ui']]}"] if e.get('ui') else []
        en += [GRAF[e['g']]] if e.get('g') else []
        son = ', '.join(dict.fromkeys(q[0] for q in e.get('sfx', [])))
        g.append(f"| {e['t0']:.1f}–{e['t0'] + e['d']:.1f} | {c} | {'; '.join(en) or '—'} | {e.get('t', '(sigue la anterior)' if 'sigue' in e else '—')} | {son} |")
    (s / 'GUION.md').write_text('\n'.join(g) + '\n')
    (s / 'PIE.md').write_text(f"# Pie de publicación · {P['titulo']}\n\n{x['pie']}\n\nAl publicar: activar la etiqueta de contenido con IA de Meta (planos realistas generados). En pantalla no lleva rótulo.\n")
    falta = not (fondos.CLIPS / '2B.mp4').exists() and p == 'mismo-carrito'
    n = P['id'] + ('-borrador-sin-2B' if falta else '')
    (s / 'LEEME.md').write_text(f"""# {P['titulo']}

Estado (22 dic 2026): **{'borrador, falta un plano' if falta else 'montada, lista para que Andrés la revise'}**. Nada publicado; nada se publica sin el sí de Andrés.

- `{n}.mp4`: con cama musical sintetizada. `{n}-sin-musica.mp4`: voz y efectos, para ponerle música en Canva.
- `audio/`: voz, efectos y cama por separado, ya alineados con el video.
- `GUION.md`, `PIE.md`, `storyboard.jpg`, `portada.jpg` y `fotogramas/` (uno por escena).
- Proyecto editable: `../lum-reels-enero-9x16/montaje/piezas/{p}.json` (textos, tiempos, sonidos) y `montaje/capa.html` (gráficos).

1080×1920, 30 fps, H.264, −14 LUFS. Los clips de Wan son de 480p ampliados: se ve suave en pantalla grande.

{x['dato']}

## Falta antes de publicar

""" + '\n'.join('- ' + q for q in x['pend']) + f"""

## Volver a montar

```bash
python3 entregables/lum-reels-enero-9x16/montaje/montar.py {p} <carpeta-de-trabajo>
```

Las tomas de voz usadas y sus tiempos están en `../lum-reels-enero-9x16/montaje/voces/`: rehacer el montaje no gasta cuota.
""")
    print(P['id'], P['dur'])
