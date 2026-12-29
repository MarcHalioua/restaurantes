import uharfbuzz as hb, json, io
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
def word(name,txt='foodie'):
    t=TTFont(f'fonts/{name}.woff2'); t.flavor=None; b=io.BytesIO(); t.save(b)
    f=hb.Font(hb.Face(b.getvalue())); buf=hb.Buffer(); buf.add_str(txt); buf.guess_segment_properties(); hb.shape(f,buf)
    gs=t.getGlyphSet(); k=1000/t['head'].unitsPerEm; x=0; out=[]
    for i,p in zip(buf.glyph_infos,buf.glyph_positions):
        g=t.getGlyphName(i.codepoint); r=DecomposingRecordingPen(gs); gs[g].draw(r)
        cs=[];cur=[]
        for op in r.value:
            cur.append(op)
            if op[0] in('closePath','endPath'): cs.append(cur);cur=[]
        L=[]
        for c in cs:
            sp=SVGPathPen(None,ntos=lambda v:f'{v:.1f}'.rstrip('0').rstrip('.')); bp=BoundsPen(None)
            for pen in(sp,bp):
                tp=TransformPen(pen,(k,0,0,-k,(x+p.x_offset)*k,-p.y_offset*k))
                for op,a in c: getattr(tp,op)(*a)
            L.append(dict(d=sp.getCommands(),b=[round(v) for v in bp.bounds]))
        out.append(dict(g=g,c=L)); x+=p.x_advance
    return out
