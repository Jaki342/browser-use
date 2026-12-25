"""Oleo Script nima črk č, š, ž, ć in đ, zato jih sestavimo iz obstoječih znakov (kljukica je obrnjena strešica). Licenca SIL OFL, zato pod drugim imenom."""
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.cu2quPen import Cu2QuPen

src = TTFont('node_modules/@fontsource/oleo-script/files/oleo-script-latin-700-normal.woff2')
cmap, gs, upm = src.getBestCmap(), src.getGlyphSet(), src['head'].unitsPerEm

def bounds(ch):
    p = BoundsPen(gs); gs[cmap[ord(ch)]].draw(p); return p.bounds

def put(ch, pen, m=(1, 0, 0, 1, 0, 0)):
    r = DecomposingRecordingPen(gs); gs[cmap[ord(ch)]].draw(r); r.replay(TransformPen(pen, m))

glyphs, metrics, chars = {'.notdef': TTGlyphPen(None).glyph()}, {'.notdef': (upm // 2, 0)}, {}
# vzorec za višino in zamik strešice sta ê in Ê
def anchor(base, accented):
    b, a = bounds(base), bounds(accented); return a[3], (b[0] + b[2]) / 2
for ch, base, mark in [('č', 'c', 'v'), ('š', 's', 'v'), ('ž', 'z', 'v'), ('Č', 'C', 'v'), ('Š', 'S', 'v'), ('Ž', 'Z', 'v'), ('ć', 'c', '´'), ('Ć', 'C', '´'), ('đ', 'd', '-')]:
    tt = TTGlyphPen(None); pen = Cu2QuPen(tt, upm / 1000, reverse_direction=False); put(base, pen)
    b = bounds(base); cx = (b[0] + b[2]) / 2 + (b[3] - b[1]) * 0.1; gap = upm * 0.055
    if mark == 'v':
        k = bounds('ˆ'); mid = (k[0] + k[2]) / 2; h = k[3] - k[1]
        # zasuk za 180° ohrani smer obrisov in nagib pisave
        put('ˆ', pen, (-1, 0, 0, -1, cx + mid, b[3] + gap + h + k[1]))
    elif mark == '´':
        k = bounds('´'); put('´', pen, (1, 0, 0, 1, cx - (k[0] + k[2]) / 2 + upm * 0.02, b[3] + gap - k[1]))
    else:
        k = bounds('-'); w = k[2] - k[0]; put('-', pen, (1.15, 0, 0, 0.75, b[2] - w * 1.0 - k[0] * 1.15, b[3] * 0.8 - (k[1] + k[3]) / 2 * 0.75))
    n = 'uni%04X' % ord(ch); glyphs[n] = tt.glyph(); chars[ord(ch)] = n; metrics[n] = (src['hmtx'][cmap[ord(base)]][0], 0)
fb = FontBuilder(upm, isTTF=True); fb.setupGlyphOrder(list(glyphs)); fb.setupCharacterMap(chars); fb.setupGlyf(glyphs)
g = fb.font['glyf']; fb.setupHorizontalMetrics({n: (metrics[n][0], getattr(g[n], 'xMin', 0)) for n in glyphs})
h = src['hhea']; fb.setupHorizontalHeader(ascent=h.ascent, descent=h.descent); fb.setupNameTable({'familyName': 'Daljave Dodatek', 'styleName': 'Bold'})
fb.setupOS2(sTypoAscender=h.ascent, sTypoDescender=h.descent, usWinAscent=h.ascent, usWinDescent=-h.descent, usWeightClass=700); fb.setupPost()
fb.font.flavor = 'woff2'; fb.save('src/fonts/naslovi-csz.woff2')
