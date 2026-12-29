# Genera TINTA y TRAZOS de entrada.js: el recorrido del bolígrafo por cada letra.
# Sale del esqueleto de la letra y de unos puntos de paso puestos a mano (S).
# Uso, desde logo/: pip install fonttools brotli uharfbuzz scikit-image skia-pathops pillow
#   poner Parisienne en fonts/parisienne.woff2 (npm @fontsource/parisienne) y: python3 trazos.py
# Escribe trazos.json (los datos) y trazos.png (para revisarlos).
import io,json,math,re,sys
import numpy as np
from PIL import Image,ImageDraw
from skimage.morphology import skeletonize
from skimage.graph import route_through_array
from scipy.ndimage import distance_transform_edt,gaussian_filter1d,minimum_filter1d
import pathops
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.svgLib.path import parse_path
from letra import word
X0,Y0,W,H=-202,-758,2220,1077
w=word('parisienne')
def pop(d):
    p=pathops.Path(); parse_path(d,p.getPen()); return p
def svg(p):
    s=SVGPathPen(None,ntos=lambda v:f'{v:.1f}'.rstrip('0').rstrip('.')); p.draw(s); return s.getCommands()
D=[' '.join(c['d'] for c in g['c']) for g in w]
tail=pathops.op(pop(D[2]),pop('M885 -150H935L960 -210H1100V30H885Z'),pathops.PathOp.INTERSECTION)
D[2]=svg(tail)
dot=w[4]['c'][0]['d']; stem=w[4]['c'][1]['d']
def raster(d):
    p=pop(d); im=Image.new('L',(W,H)); 
    # relleno exacto con skia no hay: aplanar y rellenar por no-cero
    from fontTools.pens.recordingPen import RecordingPen
    acc=np.zeros((H,W),int)
    r=RecordingPen(); p.draw(r); cur=[];pt=None
    def flush():
        nonlocal cur,acc
        if len(cur)>2:
            a=sum(x1*y2-x2*y1 for (x1,y1),(x2,y2) in zip(cur,cur[1:]+cur[:1])); m=Image.new('1',(W,H)); ImageDraw.Draw(m).polygon([(x-X0,y-Y0) for x,y in cur],fill=1); acc+=np.array(m).astype(int)*(1 if a>0 else -1)
        cur=[]
    for op,a in r.value:
        if op=='moveTo': flush();cur=[a[0]]
        elif op=='lineTo': cur.append(a[0])
        elif op in('curveTo','qCurveTo'):
            P=[cur[-1],*a]; 
            if op=='qCurveTo' and len(P)>3:
                Q=[];s=P[0]
                for i in range(1,len(P)-1):
                    e=P[-1] if i==len(P)-2 else tuple((np.array(P[i])+P[i+1])/2); Q.append((s,P[i],e)); s=e
            else: Q=[P]
            for q in Q:
                q=np.array(q,float)
                for t in np.linspace(0,1,17)[1:]:
                    b=q.copy()
                    while len(b)>1:b=b[:-1]*(1-t)+b[1:]*t
                    cur.append(tuple(b[0]))
    flush(); return acc!=0
S=[ # letra, puntos de paso en orden de escritura
 (D[0],[(85,-240),(382,-577),(365,-725),(160,-429),(-153,278)]),
 (D[0],[(-33,-120),(3,-21),(53,-10),(267,-174)]),
 (D[1],[(431,-331),(262,-100),(332,3),(521,-125),(559,-265),(513,-347),(455,-249),(521,-125),(636,-174)]),
 (D[2],[(890,-122),(1001,-178)]),
 (D[3],[(1294,-334),(1220,-355),(1006,-117),(1088,-13),(1228,-100)]),
 (D[3],[(1524,-648),(1253,-117),(1302,-30),(1425,-117)]),
 (stem,[(1562,-327),(1425,-84),(1467,-18),(1623,-174)]),
 (D[5],[(1660,-125),(1804,-166),(1903,-298),(1845,-347),(1631,-100),(1738,15),(1985,-174)]),
 (dot,[(1640,-450),(1612,-385)])]
# cuánto se prolonga cada punta: mucho si está libre, poco si acaba dentro de otro trazo
J,L_=1.0,2.1
LIBRE=[(J,L_),(2.2,J),(L_,L_),(L_,J),(.6,.6),(L_,J),(L_,J),(.6,L_),(0,0)]
out=[]; cache={}; dbg=np.zeros((H,W,3),np.uint8)
for d,pts in S:
    if d not in cache:
        m=raster(d); sk=skeletonize(m); cache[d]=(m,sk,distance_transform_edt(m))
    m,sk,dt=cache[d]; yy,xx=np.nonzero(sk); dbg[m]=(60,60,60)
    if d==dot: rt=[(p[1]-Y0,p[0]-X0) for p in np.linspace(pts[0],pts[1],8)]
    else:
        node=[]
        for x,y in pts:
            k=np.argmin((xx-(x-X0))**2+(yy-(y-Y0))**2); node.append((yy[k],xx[k]))
            e=math.hypot(xx[k]-(x-X0),yy[k]-(y-Y0)); 
            if e>25: print('punto lejos',x,y,round(e))
        cost=np.where(sk,1.,np.where(m,60.,1e4)); rt=[node[0]]
        for a,b in zip(node,node[1:]): rt+=route_through_array(cost,a,b,fully_connected=True,geometric=True)[0][1:]
    rt=np.array(rt,float); r=np.array([dt[int(round(y)),int(round(x))] for y,x in rt])
    # el radio se hincha en los cruces: mínimo local y suavizado
    if d!=dot: r=gaussian_filter1d(minimum_filter1d(r,25,mode='nearest'),14,mode='nearest')
    if len(out)==1: r[:55]=30 # la gota de la izquierda de la f
    s=5 if d!=dot else .1
    x=gaussian_filter1d(rt[:,1],s,mode='nearest'); y=gaussian_filter1d(rt[:,0],s,mode='nearest')
    # en las puntas el esqueleto se bifurca: se recorta un radio y se prolonga recto
    if len(x)>120:
        k0,k1=int(r[0]*1.1),int(r[-1]*1.1); x,y,r=x[k0:-k1],y[k0:-k1],r[k0:-k1]
    def ext(i,j,F):
        v=np.array([x[i]-x[j],y[i]-y[j]]); v/=np.hypot(*v) or 1; return x[i]+v[0]*r[i]*F,y[i]+v[1]*r[i]*F
    q=min(25,len(x)-1); F0,F1=LIBRE[len(out)]; a=ext(0,q,F0); b=ext(-1,-1-q,F1)
    x=np.r_[a[0],x,b[0]]; y=np.r_[a[1],y,b[1]]; r=np.r_[r[0],r,r[-1]]
    L=np.r_[0,np.cumsum(np.hypot(np.diff(x),np.diff(y)))]; n=max(4,int(L[-1]/12)); t=np.linspace(0,L[-1],n)
    out.append(np.c_[np.interp(t,L,x)+X0,np.interp(t,L,y)+Y0,np.interp(t,L,r)])
out[1]=np.vstack([[-30,-118,38],[-24,-108,38],out[1][3:]]) # la gota de la izquierda de la f, entera
MARG=float(sys.argv[1]) if len(sys.argv)>1 else 7
full=np.zeros((H,W),bool)
for m,_,_ in cache.values(): full|=m
im=Image.new('1',(W,H)); dr=ImageDraw.Draw(im); g=Image.fromarray(dbg); gd=ImageDraw.Draw(g)
for k,st in enumerate(out):
    for i,(x,y,r) in enumerate(st):
        r+=MARG
        for f in(0,.5):
            if i+1<len(st): X=x+(st[i+1][0]-x)*f;Y=y+(st[i+1][1]-y)*f
            else: X,Y=x,y
            dr.ellipse((X-X0-r,Y-Y0-r,X-X0+r,Y-Y0+r),fill=1)
    gd.line([(x-X0,y-Y0) for x,y,_ in st],fill=[(255,90,90),(90,200,255),(255,220,90),(120,255,120),(255,120,255)][k%5],width=5); gd.text((st[0][0]-X0,st[0][1]-Y0),str(k),fill='white',font_size=60)
cov=np.array(im); miss=full&~cov; print('sin cubrir %.2f%%'%(100*miss.sum()/full.sum())); a=np.array(g); a[miss]=(255,0,0); Image.fromarray(a).save('trazos.png')
print('puntos',sum(map(len,out)),'largo',[round(sum(np.hypot(*np.diff(s[:,:2],axis=0).T))) for s in out])
json.dump(dict(tinta=' '.join(D[:4])+' '+stem+' '+dot+' '+D[5],trazos=[[round(v) for p in s for v in(p[0],p[1],p[2]+MARG)] for s in out]),open('trazos.json','w'))
