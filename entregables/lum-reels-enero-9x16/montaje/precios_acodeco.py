"""Promedios por producto a partir del PDF oficial de ACODECO. Uso: python3 precios_acodeco.py <texto de pdftotext -layout>
Fuente: https://www.acodeco.gob.pa/wp-content/uploads/2026/12/CBA_PreciosSupermercadosXRutas_2daNov2026.pdf (consultado el 22 dic 2026)"""
import csv, pathlib, re, sys
L = open(sys.argv[1]).read().split('\n')
ini = next(i for i, l in enumerate(L) if 'en Rutas' in l)   # «Rutas» = minisúper, abarroterías y tiendas de barrio
P = [('Café', '425 g', 'Café Molido'), ('Tomate', '1 kg', 'Tomate Nacional'), ('Cebolla', '1 kg', 'Cebolla Amarilla'), ('Cereal', '300 g', 'Hojuelas de Ma'),
     ('Arroz', '1 kg', 'Arroz de Primera'), ('Atún', '142 g', 'Tuna en Agua'), ('Sardinas', '155 g', 'Sardina en Salsa')]
with open(pathlib.Path(__file__).parent / 'precios-acodeco.csv', 'w', newline='') as f:
    w = csv.writer(f)
    w.writerow('producto medida super_promedio super_min super_max super_tiendas barrio_promedio barrio_min barrio_max barrio_tiendas'.split())
    for n, m, clave in P:
        r = [n, m]
        for a, b in ((0, ini), (ini, len(L))):
            v = [float(x) for l in L[a:b] if l.strip().startswith(clave) for x in re.findall(r'\d+\.\d\d', re.split(r'\d+ (?:Kilogramo|Gramos)', l, maxsplit=1)[1])]
            r += [f'{sum(v) / len(v):.2f}', min(v), max(v), len(v)]
        w.writerow(r)
