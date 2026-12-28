"""Recorta Archivo a los signos del español y a los pesos y anchos que usa la app.

Uso: pip install fonttools brotli && python herramientas/letra.py
Origen: @fontsource-variable/archivo (licencia OFL 1.1, sin nombre reservado).
"""
from pathlib import Path
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

raiz = Path(__file__).resolve().parent.parent
origen = raiz / "node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2"
destino = raiz / "src/letra/archivo.woff2"

signos = "".join(chr(c) for c in range(0x20, 0x7F)) + "áéíóúüñÁÉÍÓÚÜÑ¿¡°ªº·×÷±≤≥–—…“”‘’«»•→←↑↓€\u00a0"
f = TTFont(origen)
f = instantiateVariableFont(f, {"wght": (400, 400, 800), "wdth": (100, 100, 125)})
o = Options()
o.flavor = "woff2"
o.layout_features = ["kern", "liga", "tnum", "calt", "ccmp", "locl", "mark"]
s = Subsetter(o)
s.populate(text=signos)
s.subset(f)
f.flavor = "woff2"
f.save(destino)
print(destino.name, round(destino.stat().st_size / 1024, 1), "KB", len(f.getGlyphOrder()), "signos")
h = f["hhea"]; print("ascenso", h.ascent, "descenso", h.descent, "em", f["head"].unitsPerEm, "ancho medio", f["OS/2"].xAvgCharWidth)
