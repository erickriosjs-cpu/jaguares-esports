import math
P={'494':(571457.382,1343960.199),'497':(571458.556,1343950.268),'502':(571459.882,1343939.055),
   '503':(571472.695,1343952.023),'504':(571473.259,1343953.666),'505':(571472.278,1343961.960)}
E0=min(e for e,n in P.values()); N0=max(n for e,n in P.values())
PADL,PADT=11,6
def xy(e,n): return (e-E0+PADL, N0-n+PADT)
Q={k:xy(*v) for k,v in P.items()}
def sub(a,b): return (a[0]-b[0],a[1]-b[1])
def add(a,b): return (a[0]+b[0],a[1]+b[1])
def mul(a,s): return (a[0]*s,a[1]*s)
def nrm(a): l=math.hypot(*a); return (a[0]/l,a[1]/l)
def f(p): return f'{p[0]:.2f} {p[1]:.2f}'
# arc center 503-504 (inside)
a,b=Q['503'],Q['504']; m=mul(add(a,b),.5); ch=sub(b,a); L=math.hypot(*ch); h=math.sqrt(4-(L/2)**2)
perp=nrm((-ch[1],ch[0])); cen=add(m,mul(perp,h)); 
cent=(sum(p[0] for p in Q.values())/6,sum(p[1] for p in Q.values())/6)
if math.hypot(*sub(add(m,mul(perp,h)),cent))>math.hypot(*sub(add(m,mul(perp,-h)),cent)): cen=add(m,mul(perp,-h))
# outward normals
d1=nrm(sub(Q['503'],Q['502'])); n1=(d1[1],-d1[0])   # for edge 502->503
if (n1[0]*(cent[0]-Q['502'][0])+n1[1]*(cent[1]-Q['502'][1]))>0: n1=mul(n1,-1)
d2=nrm(sub(Q['505'],Q['504'])); n2=(d2[1],-d2[0])
if (n2[0]*(cent[0]-Q['504'][0])+n2[1]*(cent[1]-Q['504'][1]))>0: n2=mul(n2,-1)
def street(off,ext1=7,ext2=6):
  r=2+off
  s=add(add(Q['502'],mul(d1,-ext1)),mul(n1,off)); t1=add(Q['503'],mul(n1,off)); t2=add(Q['504'],mul(n2,off)); e=add(add(Q['505'],mul(d2,ext2)),mul(n2,off))
  return f'M{f(s)} L{f(t1)} A{r} {r} 0 0 0 {f(t2)} L{f(e)}'
# figure sweep: compute cross
lot=f"M{f(Q['494'])} L{f(Q['497'])} L{f(Q['502'])} L{f(Q['503'])} A2 2 0 0 0 {f(Q['504'])} L{f(Q['505'])} Z"
out=[]
W=PADL+ (max(e for e,n in P.values())-E0) + 12; H=PADT+(N0-min(n for e,n in P.values()))+9
out.append(f'<svg class="plano-svg" viewBox="0 0 {W:.1f} {H:.1f}" role="img" aria-labelledby="planoTit planoDesc">')
out.append('<title id="planoTit">Plano del lote 2G-6</title><desc id="planoDesc">Lote esquinero de 229.41 metros cuadrados entre Avenida No 8 y Calle No 10, colindante con los lotes 2G-4, 2G-5 y 2G-7.</desc>')
out.append('<defs><pattern id="rejilla" width="1" height="1" patternUnits="userSpaceOnUse"><path d="M1 0H0V1" fill="none" stroke="currentColor" stroke-width=".02" opacity=".25"/></pattern></defs>')
out.append(f'<rect width="{W:.1f}" height="{H:.1f}" fill="url(#rejilla)"/>')
# streets: fill band between off 0 and 8
out.append(f'<path class="pl-via" d="{street(5)}" />')
out.append(f'<path class="pl-anden" d="{street(1)}" />')
out.append(f'<path class="pl-calle-borde" d="{street(2)}"/><path class="pl-calle-borde" d="{street(8)}"/>')
# neighbor lines
w494=add(Q['494'],(-PADL,0)); w497=add(Q['497'],(-PADL,0)); n494=add(Q['494'],(0,-PADT)); 
dN=nrm(sub(Q['505'],Q['504'])); n505=add(Q['505'],mul(dN,PADT/abs(dN[1])))
out.append(f'<path class="pl-vecino" d="M{f(w494)} L{f(Q["494"])} M{f(w497)} L{f(Q["497"])} M{f(Q["494"])} L{f(add(Q["494"],mul(nrm(sub(Q["494"],Q["497"])),PADT)))} M{f(add(Q["502"],(-PADL,0)))} L{f(Q["502"])}"/>')
out.append(f'<path class="pl-lote" d="{lot}"/>')
edges=[('494-497','494','497'),('497-502','497','502'),('502-503','502','503'),('503-504','503','504'),('504-505','504','505'),('505-494','505','494')]
dist={'494-497':'10.00','497-502':'11.29','502-503':'18.23','503-504':'1.79','504-505':'8.35','505-494':'15.00'}
for k,a,b in edges:
  A,B=Q[a],Q[b]
  if k=='503-504': d=f"M{f(A)} A2 2 0 0 0 {f(B)}"
  else: d=f"M{f(A)} L{f(B)}"
  out.append(f'<path class="pl-lado" data-linea="{k}" d="{d}"><title>Línea {k}: {dist[k]} m</title></path>')
# distance labels
for k,a,b in edges:
  if k=='503-504': continue
  A,B=Q[a],Q[b]; mid=mul(add(A,B),.5); dv=sub(B,A); ang=math.degrees(math.atan2(dv[1],dv[0]))
  if ang>90: ang-=180
  if ang<-90: ang+=180
  nv=nrm((-dv[1],dv[0])); 
  if (nv[0]*(cent[0]-mid[0])+nv[1]*(cent[1]-mid[1]))<0: nv=mul(nv,-1)
  p=add(mid,mul(nv,1.0))
  out.append(f'<text class="pl-dist" data-linea="{k}" x="{p[0]:.2f}" y="{p[1]:.2f}" transform="rotate({ang:.1f} {p[0]:.2f} {p[1]:.2f})">{dist[k]} m</text>')
# vertices
for k,p in Q.items():
  o={'494':(-1.3,-.8),'497':(-1.3,.3),'502':(-1.3,1.2),'503':(.9,1.3),'504':(1.0,.4),'505':(.8,-.7)}[k]
  out.append(f'<circle class="pl-punto" cx="{p[0]:.2f}" cy="{p[1]:.2f}" r=".35"/><text class="pl-num" x="{p[0]+o[0]:.2f}" y="{p[1]+o[1]:.2f}" text-anchor="middle">{k}</text>')
# labels
c=cent
out.append(f'<text class="pl-lote-nom" x="{c[0]-1:.2f}" y="{c[1]-1.6:.2f}" text-anchor="middle">2G-6</text>')
out.append(f'<text class="pl-area" x="{c[0]-1:.2f}" y="{c[1]+.6:.2f}" text-anchor="middle">229.41 m²</text>')
out.append(f'<text class="pl-area2" x="{c[0]-1:.2f}" y="{c[1]+2.2:.2f}" text-anchor="middle">325.39 v²</text>')
out.append(f'<text class="pl-vec" x="{Q["494"][0]-5.5:.2f}" y="{(Q["494"][1]+Q["497"][1])/2+.5:.2f}" text-anchor="middle">2G-4</text>')
out.append(f'<text class="pl-vec" x="{Q["497"][0]-5.5:.2f}" y="{(Q["497"][1]+Q["502"][1])/2+.5:.2f}" text-anchor="middle">2G-5</text>')
out.append(f'<text class="pl-vec" x="{(Q["494"][0]+Q["505"][0])/2:.2f}" y="{Q["494"][1]-2.6:.2f}" text-anchor="middle">2G-7</text>')
out.append(f'<text class="pl-vec" x="{Q["494"][0]-5.5:.2f}" y="{Q["494"][1]-2.6:.2f}" text-anchor="middle">2G-3</text>')
# street names
def lbl(txt,a,b,off,cls='pl-calle-nom'):
  A,B=Q[a],Q[b]; mid=mul(add(A,B),.5); dv=sub(B,A); ang=math.degrees(math.atan2(dv[1],dv[0]))
  if ang>90: ang-=180
  if ang<-90: ang+=180
  nn=n1 if a=='502' else n2
  p=add(mid,mul(nn,off))
  return f'<text class="{cls}" x="{p[0]:.2f}" y="{p[1]:.2f}" text-anchor="middle" dominant-baseline="middle" transform="rotate({ang:.1f} {p[0]:.2f} {p[1]:.2f})">{txt}</text>'
out.append(lbl('CALLE No 10','502','503',5))
out.append(lbl('AVENIDA No 8','504','505',5))
out.append(lbl('andén 2.00','502','503',1,'pl-anden-t'))
out.append(lbl('andén 2.00','504','505',1,'pl-anden-t'))
out.append(lbl('6.00 m','502','503',7.2,'pl-anden-t'))
out.append(lbl('6.00 m','504','505',7.2,'pl-anden-t'))
# north arrow
nx,ny=W-3.2,3.2
out.append(f'<g class="pl-norte" transform="translate({nx:.1f} {ny:.1f})"><path d="M0 -2.2 L1 1.2 L0 .5 L-1 1.2Z"/><text y="2.9" text-anchor="middle">N</text></g>')
# scale bar 5 m
sx,sy=2,H-2
out.append(f'<g class="pl-escala"><path d="M{sx} {sy} h5 M{sx} {sy-.4} v.8 M{sx+5} {sy-.4} v.8"/><text x="{sx+2.5}" y="{sy-.8}" text-anchor="middle">5 m</text></g>')
out.append('</svg>')
open('/tmp/casa/gen/plano.svg','w').write('\n'.join(out))
print(W,H,cen)
