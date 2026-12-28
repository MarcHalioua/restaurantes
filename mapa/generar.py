# Genera los .json del mapa. Se ejecuta desde la raíz del repositorio.
# Necesita shapely y pyarrow, y en data/ los archivos segment, land_use, land, water y
# division (.parquet) de Overture Maps, versión 2026-12-16.0, recortados a
# -3.84,40.32,-3.56,40.53. Con «pip install overturemaps»:
#   overturemaps download --bbox=-3.84,40.32,-3.56,40.53 -f geoparquet --type=segment -o data/segment.parquet
import pyarrow.parquet as pq, json, shapely, collections, math, os
from shapely import from_wkb, box, make_valid
from shapely.geometry import mapping
from shapely.ops import linemerge, unary_union, transform
KX=math.cos(math.radians(40.42))*111320; KY=110950
B=box(-3.84,40.32,-3.56,40.53)
def load(t,cols): return pq.read_table(f'data/{t}.parquet',columns=cols+['geometry']).to_pylist()
def nm(r): return (r['names'] or {}).get('primary') if r['names'] else None
def area(g): return g.area*KX*KY
def rnd(c):
    if isinstance(c[0],(int,float)): return [round(c[0],5),round(c[1],5)]
    return [rnd(x) for x in c]
def out(name,fs):
    p=f'mapa/{name}.json'
    json.dump({'type':'FeatureCollection','features':fs},open(p,'w'),ensure_ascii=False,separators=(',',':'))
    import gzip; print(name,len(fs),os.path.getsize(p)//1024,'KB gz',len(gzip.compress(open(p,'rb').read()))//1024)
def feat(g,**p):
    m=mapping(g); return {'type':'Feature','properties':{k:v for k,v in p.items() if v is not None},'geometry':{'type':m['type'],'coordinates':rnd(m['coordinates'])}}
def polys(g):
    g=make_valid(g); return [x for x in shapely.get_parts(g).tolist() for x in ([x] if x.geom_type=='Polygon' else [y for y in getattr(x,'geoms',[]) if y.geom_type=='Polygon'])]
# verde
KEEP={'park','garden','grass','village_green','golf_course','recreation_ground','cemetery','forest','wood','scrub','grassland','meadow'}
parks=[];soft=[];plabels=[]
for t in ('land_use','land'):
    for r in load(t,['names','class','subtype']):
        if r['class'] not in KEEP: continue
        for g in polys(from_wkb(r['geometry']).intersection(B)):
            a=area(g)
            if a<900: continue
            (parks if r['class'] in('park','garden','forest','wood','golf_course','village_green') else soft).append(g)
            if nm(r) and a>60000 and r['class'] in ('park','garden','forest','wood'): plabels.append((a,nm(r),g))
def merged(gs,buf=1.5e-5,tol=1.5e-5,mn=900):
    u=unary_union([g.buffer(buf) for g in gs]).simplify(tol)
    return [g for g in polys(u) if area(g)>mn]
P=merged(parks); S=merged(soft)
ha=lambda g: round(area(g)/1e4,1)
out('parques',[feat(g,k='p',a=ha(g)) for g in P]+[feat(g,k='s',a=ha(g)) for g in S])
# agua
W=[];L=[]
for r in load('water',['names','class','subtype']):
    g=from_wkb(r['geometry']).intersection(B)
    if r['class'] in('swimming_pool','wastewater','basin','drain','ditch','fountain'): continue
    if 'Polygon' in g.geom_type: W+=[x for x in polys(g) if area(x)>700]
    elif r['class']=='river' and 'Line' in g.geom_type and not g.is_empty: L.append((nm(r),g))
out('agua',[feat(g,a=ha(g)) for g in merged(W,mn=700)]+[feat(g,n=n) for n,g in L])
# calles
CL={'motorway':1,'trunk':1,'primary':2,'secondary':3,'tertiary':4,'residential':5,'living_street':5,'unclassified':5,'pedestrian':6}
import re
CALLE=re.compile(r'(Calle|Plaza|Plazuela|Pasaje|Paseo|Costanilla|Traves|Callej|Avenida|Glorieta|Cuesta|Ronda|Carrera|Bulevar|Camino)',re.I)
G=collections.defaultdict(list)
for r in load('segment',['names','class','subtype','subclass','road_flags']):
    if r['subtype']!='road': continue
    if r['class'] not in CL:
        # Calles con nombre que en los datos figuran como paso peatonal o de servicio.
        if r['class'] in('footway','service','path','steps','unknown') and r['subclass'] not in('sidewalk','crosswalk') and CALLE.match(nm(r) or ''): CL2=6
        else: continue
    else: CL2=CL[r['class']]
    g=from_wkb(r['geometry'])
    if any('is_tunnel' in (f['values'] or []) and (not f['between'] or f['between'][1]-f['between'][0]>.6) for f in r['road_flags'] or []): continue
    k=CL2
    link=r['subclass']=='link'
    if link and k>2: k=5
    G[(k,None if link else nm(r),link)].append(g)
fs=[]
for (k,n,l),gs in G.items():
    m=linemerge(unary_union(gs)) if len(gs)>1 else gs[0]
    for g in shapely.get_parts(m).tolist():
        g=g.intersection(B)
        if g.is_empty: continue
        g=g.simplify(1.2e-5)
        fs.append((k,feat(g,k=k,n=n,l=1 if l else None)))
out('calles',[f for k,f in fs if k<=4]); out('callejero',[f for k,f in fs if k>4])
# plazas: superficie y nombre
Z=[];zn={}
for r in load('land_use',['names','class','subtype']):
    if r['subtype']!='pedestrian': continue
    for g in polys(from_wkb(r['geometry']).intersection(B)):
        if area(g)>250:
            Z.append(feat(g.simplify(1e-5),n=nm(r)))
            if nm(r): zn[nm(r)]=g.representative_point()
out('plazas',Z)
# nombres
RANK={'Chamberí':1,'Salamanca':1,'Retiro':1,'Centro':1,'Chamartín':1,'Tetuán':1,'Arganzuela':1,'Carabanchel':1,'Usera':1,'Moratalaz':1,'Hortaleza':1,'Latina':1,'Ciudad Lineal':1,'Puente de Vallecas':1,'Villaverde':1,'Vicálvaro':1,'Barajas':1,'Fuencarral':1,'Aravaca':1,'Pozuelo de Alarcón':1,'Villa de Vallecas':1,'San Blas - Canillejas':1,'La Moraleja':1,'Leganés':1,'Alcorcón':1,
'Malasaña':2,'Chueca':2,'Lavapiés':2,'Barrio de las Letras':2,'Barrio de la Latina':2,'Barrio de los Austrias':2,'Sol':2,'Argüelles':2,'Almagro':2,'Trafalgar':2,'Recoletos':2,'Goya':2,'Lista':2,'Castellana':2,'Ibiza':2,'Jerónimos':2,'El Viso':2,'Prosperidad':2,'Hispanoamérica':2,'Nueva España':2,'Cuatro Caminos':2,'Delicias':2,'Legazpi':2,'Pacífico':2,'Ríos Rosas':2,'Vallehermoso':2,'Guindalera':2,'Castillejos':2,'Costa Fleming':2,'Imperial':2,'Justicia':0,'Universidad':0}
REN={'Barrio de la Latina':'La Latina','Barrio de las Letras':'Las Letras','Barrio de los Austrias':'Los Austrias','San Blas - Canillejas':'San Blas'}
pt=[];seen=set()
for r in load('division',['names','subtype','local_type','cartography']):
    n=nm(r); lt=dict(r['local_type'] or []).get('en')
    k=RANK.get(n)
    if k is None:
        if lt=='quarter' and not n.startswith(('Plaza','Calle','Glorieta')) and ',' not in n: k=3
        elif n in('Las Tablas','Sanchinarro','Montecarmelo','Valdebebas','Alameda de Osuna','Puerta de Hierro','Ciudad Universitaria','Begoña','Manoteras','Villaverde Bajo'): k=3
        else: continue
    if not k or n in seen: continue
    seen.add(n); pt.append(feat(from_wkb(r['geometry']),n=REN.get(n,n),k=k))
print('faltan',[n for n,k in RANK.items() if k and n not in seen])
ps={}
for a,n,g in plabels:
    if n not in ps or ps[n][0]<a: ps[n]=(a,g)
PL=re.compile(r'(Plaza|Plazuela|Glorieta|Puerta)\b')
for r in load('division',['names','subtype','local_type','cartography']):
    if dict(r['local_type'] or []).get('en')=='square' and PL.match(nm(r)): zn.setdefault(nm(r),from_wkb(r['geometry']))
for n,g in zn.items():
    if PL.match(n): pt.append(feat(g,n=n,k='z'))
for n,(a,g) in ps.items(): pt.append(feat(g.representative_point(),n=n,k='p',a=round(a/1e4)))
out('nombres',pt); print(sorted([(round(a/1e4),n) for n,(a,g) in ps.items()],reverse=True)[:30])
