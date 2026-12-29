"""Trims Archivo to the characters of English and Spanish, and to the weights and widths that the app uses.

Usage: pip install fonttools brotli && python tools/font.py
Source: @fontsource-variable/archivo (OFL 1.1 license, with no reserved name).
"""
from pathlib import Path
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

root = Path(__file__).resolve().parent.parent
source = root / "node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2"
target = root / "src/fonts/archivo.woff2"

characters = "".join(chr(c) for c in range(0x20, 0x7F)) + "áéíóúüñÁÉÍÓÚÜÑ¿¡°ªº·×÷±≤≥–—…“”‘’«»•→←↑↓€\u00a0"
f = TTFont(source)
f = instantiateVariableFont(f, {"wght": (400, 400, 800), "wdth": (100, 100, 125)})
o = Options()
o.flavor = "woff2"
o.layout_features = ["kern", "liga", "tnum", "calt", "ccmp", "locl", "mark"]
s = Subsetter(o)
s.populate(text=characters)
s.subset(f)
f.flavor = "woff2"
f.save(target)
print(target.name, round(target.stat().st_size / 1024, 1), "KB", len(f.getGlyphOrder()), "characters")
h = f["hhea"]; print("ascent", h.ascent, "descent", h.descent, "em", f["head"].unitsPerEm, "average width", f["OS/2"].xAvgCharWidth)
