import json
S=49.2; OX,OY=135,465; LW=21.29
def d(px,py): return ((px-OX)/S,(py-OY)/S)
def R(px,py):  # drawing px -> real (north up), meters
    xd,yd=d(px,py); return (yd, LW-xd)
def rect(x1,y1,x2,y2):
    pts=[R(x1,y1),R(x2,y1),R(x2,y2),R(x1,y2)]
    xs=[p[0] for p in pts]; ys=[p[1] for p in pts]
    return min(xs),min(ys),max(xs)-min(xs),max(ys)-min(ys)
P=1.2  # padding
rooms=[ # id, nombre, rect px, fotos, texto
 ('sala','Sala y comedor',(676,790,793,1048),'68,34','Ambiente principal con sala y comedor, piso de cerámica y cielo raso. Dos tomacorrientes.'),
 ('cocina','Cocina (pantry)',(676,683,793,790),'42','Cocina tipo pantry integrada al comedor.'),
 ('pasillo','Pasillo',[(793,737,875,805),(793,805,830,1048)],'34','Pasillo que conecta la sala con los dormitorios y el baño.'),
 ('dorm1','Dormitorio 1',(797,600,970,737),'38,39','Dormitorio con ventana de aluminio y vidrio y 2 tomacorrientes.'),
 ('bano','Baño',(875,742,970,803),'40','Baño completo: inodoro, lavamanos y ducha con división corrediza; paredes con enchape de cerámica.'),
 ('dorm2','Dormitorio 2',(830,805,970,952),'35,36','Dormitorio con 2 tomacorrientes.'),
 ('dorm3','Dormitorio 3',(820,958,970,1103),'37,41','Dormitorio con 2 tomacorrientes. La habitación principal tiene aire acondicionado.'),
 ('porche','Porche',(676,1048,820,1108),'09,10,61','Porche techado en la entrada principal.'),
 ('lavado','Lavandería',(1070,467,1180,572),'05,04','Área de lavado independiente con lavandero (5.06 m²).'),
 ('emb1','Embaldosado de entrada',(676,1108,822,1200),'25,07,08','Embaldosado rústico de acceso peatonal.'),
 ('emb2','Embaldosado y huellas',(822,1108,1000,1200),'64,26','Embaldosado frente a los dormitorios y huellas vehiculares.'),
]
out=[]
lotW=15.0+2*P; lotH=LW+2*P
def T(p): return (p[0]+P,p[1]+P)
out.append(f'<svg class="interno-svg" viewBox="0 0 {lotW:.2f} {lotH+2.6:.2f}" role="img" aria-labelledby="intTit intDesc">')
out.append('<title id="intTit">Plano de distribución de la casa</title><desc id="intDesc">Casa de una planta con porche, sala y comedor, cocina, pasillo, tres dormitorios y un baño; patio a ambos lados, lavandería al fondo y garaje con huellas vehiculares.</desc>')
# lot outline: corners in px: TL(135,465) TR(1182,465) BR(1182,1200) curve start (668,1190)->(685,1200), diagonal from (135,465) to (655,1175)
pts=[R(135,465),R(1182,465),R(1182,1200),R(685,1200),R(655,1180),R(135,465)]
path='M'+' L'.join(f'{T(p)[0]:.2f} {T(p)[1]:.2f}' for p in pts)+'Z'
out.append(f'<path class="in-lote" d="{path}"/>')
# patios labels
pl=T(R(430,760)); pr=T(R(1070,800))
out.append(f'<text class="in-patio" x="{pl[0]:.2f}" y="{pl[1]:.2f}" text-anchor="middle">PATIO</text>')
out.append(f'<text class="in-patio" x="{pr[0]:.2f}" y="{pr[1]:.2f}" text-anchor="middle">PATIO</text>')
# huellas
for x1,x2 in ((1052,1080),(1110,1138)):
    x,y,w,h=rect(x1,995,x2,1176); x,y=T((x,y))
    out.append(f'<rect class="in-huella" x="{x:.2f}" y="{y:.2f}" width="{w:.2f}" height="{h:.2f}"/>')
gv=T(R(1100,1090)); out.append(f'<text class="in-chico" x="{gv[0]:.2f}" y="{gv[1]:.2f}" text-anchor="middle">GARAJE</text>')
# house outline
x,y,w,h=rect(676,597,975,1108); x,y=T((x,y))

datos={}
for rid,nom,rr,fotos,txt in rooms:
    if isinstance(rr,tuple): rr=[rr]
    cls='in-amb' if not rid.startswith('emb') else 'in-amb in-ext'
    out.append(f'<g class="{cls}" data-amb="{rid}" tabindex="0" role="button" aria-label="{nom}">')
    area=0
    for i,(x1,y1,x2,y2) in enumerate(rr):
        x,y,w,h=rect(x1,y1,x2,y2); x,y=T((x,y)); area+=w*h
        out.append(f'<rect x="{x:.2f}" y="{y:.2f}" width="{w:.2f}" height="{h:.2f}"/>')
        if i==0: bx,by,bw,bh=x,y,w,h
    x,y,w,h=bx,by,bw,bh
    cx,cy=x+w/2,y+h/2
    short={'sala':'Sala-comedor','cocina':'Cocina','pasillo':'Pasillo','dorm1':'Dorm. 1','bano':'Baño','dorm2':'Dorm. 2','dorm3':'Dorm. 3','porche':'Porche','lavado':'Lavado','emb1':'','emb2':''}[rid]
    if short:
        fs=0.62 if w>2.2 and h>1.6 else (0.5 if w>1.4 else 0.36)
        out.append(f'<text x="{cx:.2f}" y="{cy:.2f}" text-anchor="middle" dominant-baseline="middle" style="font-size:{fs}px">{short}</text>')
    out.append('</g>')
    datos[rid]={'nombre':nom,'area':round(area,1),'fotos':fotos.split(','),'texto':txt,'medidas':f'{w:.2f} × {h:.2f} m'}
# accesses labels (south/east side)
a1=T(R(796,1230)); a2=T(R(1100,1230))
# streets labels
out.append(f'<text class="in-calle" x="{lotW-0.35:.2f}" y="{lotH/2+1:.2f}" text-anchor="middle" transform="rotate(90 {lotW-0.35:.2f} {lotH/2+1:.2f})">AVENIDA No 8</text>')
out.append(f'<text class="in-calle" x="5.2" y="{lotH-0.2:.2f}" text-anchor="middle" transform="rotate(-35 5.2 {lotH-0.2:.2f})">CALLE No 10</text>')
# arrows for accesses
for (px,py,lab) in ((775,1200,'Acceso peatonal'),(1110,1200,'Acceso vehicular')):
    p=T(R(px,py)); out.append(f'<g class="in-acceso"><path d="M{p[0]+1.1:.2f} {p[1]:.2f} h-.9 m.35 -.35 l-.35 .35 l.35 .35"/><text x="{p[0]+1.25:.2f}" y="{p[1]+.18:.2f}">{lab}</text></g>')
# north arrow & scale
out.append(f'<g class="in-norte" transform="translate({lotW-1.6:.2f} {lotH-1.4:.2f})"><path d="M0 -1 L.5 .6 L0 .25 L-.5 .6Z"/><text y="1.5" text-anchor="middle">N</text></g>')
sy=lotH+1.6
out.append(f'<g class="in-escala"><path d="M1 {sy} h3 M1 {sy-.25} v.5 M4 {sy-.25} v.5"/><text x="2.5" y="{sy-.45}" text-anchor="middle">3 m</text></g>')
out.append('</svg>')
open('/tmp/casa/gen/interno.svg','w').write('\n'.join(out))
json.dump(datos,open('/tmp/casa/gen/ambientes.json','w'),ensure_ascii=False,indent=1)
for k,v in datos.items(): print(k,v['medidas'],v['area'])
