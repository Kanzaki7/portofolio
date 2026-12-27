# Modélise tous les objets du jeu et les exporte en un seul GLB. Usage : blender -b -P assets.py -- sortie.glb
import bpy, bmesh, sys, math, random
from mathutils import Vector, Matrix, Euler
OUT=sys.argv[-1]; random.seed(7); pi=math.pi; tau=math.tau
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
mats={}
for n in('toon','glow','glass'):
    m=bpy.data.materials.new(n); m.use_nodes=True; mats[n]=m
def lin(h): h=h.lstrip('#'); return [((int(h[i:i+2],16)/255+.055)/1.055)**2.4 for i in(0,2,4)]+[1]
cur=[]
def done(me,c,kind='toon'):
    o=bpy.data.objects.new('o',me); S.collection.objects.link(o); me.materials.append(mats[kind])
    for p in me.polygons: p.use_smooth=True
    a=me.color_attributes.new('Color','FLOAT_COLOR','CORNER'); v=lin(c)*len(me.loops); a.data.foreach_set('color',v); me.color_attributes.active_color=a
    cur.append(o); return o
def xf(o,p=(0,0,0),r=(0,0,0),s=(1,1,1)): o.data.transform(Matrix.LocRotScale(Vector(p),Euler(r),Vector(s) if not isinstance(s,(int,float)) else Vector((s,)*3))); return o
def grid(rows,closed,c,kind='toon',caps=False):
    n=len(rows[0]); V=[v for r in rows for v in r]; F=[]
    for i in range(len(rows)-1):
        for j in range(n if closed else n-1): k=(j+1)%n; F.append((i*n+j,i*n+k,(i+1)*n+k,(i+1)*n+j))
    if caps: F.append(tuple(range(n))[::-1]); F.append(tuple((len(rows)-1)*n+j for j in range(n)))
    me=bpy.data.meshes.new('m'); me.from_pydata(V,[],F); b=bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b,verts=b.verts,dist=1e-5); bmesh.ops.recalc_face_normals(b,faces=b.faces)
    if b.calc_volume(signed=True)<0: bmesh.ops.reverse_faces(b,faces=b.faces)
    b.to_mesh(me); b.free(); return done(me,c,kind)
def spline(P,k=5):
    P=[Vector(p) for p in P]; Q=[P[0]*2-P[1]]+P+[P[-1]*2-P[-2]]; R=[]
    for i in range(1,len(Q)-2):
        for t in range(k):
            t/=k; a,b,c,d=Q[i-1:i+3]; R.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return R+[P[-1]]
def lathe(prof,c,p=(0,0,0),r=(0,0,0),s=1,n=22,k=3,kind='toon',warp=None):
    pr=[(max(v.x,0),v.y) for v in spline([(a,b) for a,b in prof],k)] if k else prof
    o=grid([[Vector((a*math.cos(j*tau/n),a*math.sin(j*tau/n),z)) for j in range(n)] for a,z in pr],True,c,kind)
    if warp:
        for v in o.data.vertices: v.co=warp(v.co.copy())
    return xf(o,p,r,s)
def tube(P,rad,c,n=10,k=6,kind='toon'):
    Q=spline(P,k); m=len(Q); R=rad if callable(rad) else (lambda t:rad); rows=[]; up=Vector((.13,.2,1)).normalized()
    for i,q in enumerate(Q):
        d=(Q[min(i+1,m-1)]-Q[max(i-1,0)]).normalized(); a=d.cross(up)
        if a.length<.1: a=d.cross(Vector((1,0,0)))
        a.normalize(); b=d.cross(a); up=b if False else up; f=R(i/(m-1))
        rows.append([q+(a*math.cos(j*tau/n)+b*math.sin(j*tau/n))*f for j in range(n)])
    return grid(rows,True,c,kind,True)
def ball(r,p,c,s=(1,1,1),rot=(0,0,0),n=20,kind='toon'):
    return xf(grid([[Vector((r*math.sin(i*pi/(n*.6))*math.cos(j*tau/n),r*math.sin(i*pi/(n*.6))*math.sin(j*tau/n),r*math.cos(i*pi/(n*.6)))) for j in range(n)] for i in range(int(n*.6)+1)],True,c,kind),p,rot,s)
def rbox(x,y,z,p,c,r=(0,0,0),b=.06,kind='toon',warp=None,cuts=0):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(x,y,z),verts=bm.verts); b=min(b,min(x,y,z)*.45)
    bmesh.ops.bevel(bm,geom=bm.edges[:],offset=b,segments=2,profile=.5,affect='EDGES')
    me=bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); o=done(me,c,kind)
    if warp:
        for v in o.data.vertices: v.co=warp(v.co.copy())
    return xf(o,p,r)
def torus(R,r,p,c,rot=(0,0,0),arc=1,kind='toon',s=(1,1,1),n=28):
    rows=[[Vector(((R+r*math.cos(j*tau/8))*math.cos(i*tau*arc/n),(R+r*math.cos(j*tau/8))*math.sin(i*tau*arc/n),r*math.sin(j*tau/8))) for j in range(8)] for i in range(n+1)]
    return xf(grid(rows,True,c,kind,arc<1),p,rot,s)
def eye(r,p,look=(0,-1,0),c='#fffbe8',lid=None):
    ball(r,p,c); d=Vector(look).normalized(); ball(r*.5,Vector(p)+d*r*.72,INK,n=14); ball(r*.15,Vector(p)+d*r*1.17+Vector((-r*.14,0,r*.18)),'#ffffff',n=8,kind='glow')
    if lid: ball(r*1.09,Vector(p)+Vector((0,.02*r,r*.12)),lid,(1,1,.98)) if False else None
class asset:
    def __init__(s,n): s.r=bpy.data.objects.new(n,None); S.collection.objects.link(s.r); s.n=n; cur.clear()
    def part(s,n,piv=(0,0,0)):
        """Fusionne ce qui vient d'être modelé en une pièce articulée autour de piv."""
        bpy.ops.object.select_all(action='DESELECT')
        for o in cur: o.select_set(True)
        bpy.context.view_layer.objects.active=cur[0]
        if len(cur)>1: bpy.ops.object.join()
        o=bpy.context.object; o.name='g_'+s.n+'_'+n; o.data.transform(Matrix.Translation(-Vector(piv))); e=bpy.data.objects.new(s.n+'_'+n,None); S.collection.objects.link(e); e.location=piv; e.parent=s.r; o.parent=e; cur.clear()  # pivot séparé : la compression ne touche que le maillage
INK='#241a38'; CREAM='#fff1d6'; RED='#ff4d3d'; ORG='#ff8a2b'; YEL='#ffcf33'; LIME='#b9e832'; TEAL='#1fc7b6'; PINK='#ff6fae'; VIO='#7a4dff'; BLUE='#3d8bff'; COP='#e07a3e'; STEEL='#b8c0d9'; DST='#6b6f96'; WOOD='#8d4a35'

# ---- Le touriste : une poire verte, trois yeux, une chemise à fleurs, des chaussettes dans ses claquettes
a=asset('alien')
lathe([(0,.52),(.2,.53),(.36,.66),(.35,.86),(.22,1.1),(.13,1.24),(.12,1.36),(0,1.37)],RED)
for i in range(13):
    t=i*2.4; h=.64+(i%4)*.12; r=.375-(max(0,h-.72))*.36
    x,y=math.cos(t)*r,math.sin(t)*r
    for q in range(4): ball(.034,(x+math.cos(q*pi/2)*-math.sin(t)*.045,y+math.cos(q*pi/2)*math.cos(t)*.045,h+math.sin(q*pi/2)*.045),YEL if i%2 else CREAM,n=6)
rbox(.26,.13,.17,(.0,-.42,.86),INK,b=.03); lathe([(.075,0),(.085,.05),(.06,.1),(0,.1)],STEEL,(0,-.47,.86),(pi/2,0,0),k=0,n=14); ball(.05,(0,-.56,.86),BLUE,(1,.4,1),n=10); rbox(.06,.05,.04,(.08,-.42,.965),RED,b=.01)
tube([(-.12,-.38,.9),(-.2,-.2,1.12),(0,.16,1.24),(.2,-.2,1.12),(.12,-.38,.9)],.022,INK,n=6); a.part('body',(0,0,.55))
tube([(0,0,1.28),(0,.02,1.42),(0,0,1.55)],.095,LIME)
ball(.34,(0,0,1.68),LIME,(1.2,.86,.66)); tube([(-.24,-.235,1.64),(-.1,-.31,1.555),(.09,-.31,1.55),(.27,-.225,1.68)],.02,INK,n=6); rbox(.07,.04,.065,(.07,-.31,1.525),CREAM,(0,.1,0),b=.012)
for x,z,t in((-.27,2.06,-.15),(.02,2.2,0),(.29,1.99,.15)): tube([(x*.6,0,1.8),(x*.95,.02,1.92),(x,0,z)],.04,LIME,n=8); eye(.125 if x!=.02 else .155,(x,-.02,z+.07))
lathe([(.2,0),(.19,.03),(.125,.05),(.115,.15),(0,.17)],CREAM,(.02,-.01,2.345),(.12,.16,0),n=18); torus(.122,.016,(.027,-.01,2.4),PINK,(.12,.16,0)); a.part('head',(0,0,1.34))
for s,n in((-1,'armL'),(1,'armR')):
    tube([(s*.2,0,1.08),(s*.33,0,1.0),(s*.42,.0,.86)],lambda t:.09-.0*t,RED); tube([(s*.36,0,.93),(s*.5,.02,.72),(s*.47,-.05,.52)],.045,LIME,n=8)
    for q in(-.05,0,.05): tube([(s*.47,-.05,.54),(s*.48+q,-.08,.46),(s*.47+q*1.5,-.1,.4)],.026,LIME,n=6)
    a.part(n,(s*.2,0,1.06))
for s,n in((-1,'legL'),(1,'legR')):
    lathe([(.0,.62),(.17,.6),(.16,.44),(.15,.42),(0,.43)],BLUE,(s*.15,0,0),n=14); tube([(s*.15,0,.48),(s*.16,.01,.3),(s*.16,0,.2)],.05,LIME,n=8)
    lathe([(.068,.26),(.072,.1),(.06,.06)],CREAM,(s*.16,0,0),n=12); torus(.068,.012,(s*.16,0,.235),RED); torus(.068,.012,(s*.16,0,.195),RED)
    ball(.1,(s*.16,-.07,.085),CREAM,(.85,1.5,.62),n=12); rbox(.21,.4,.05,(s*.16,-.06,.025),INK,b=.02); tube([(s*.16-.1,-.12,.04),(s*.16,-.12,.175),(s*.16+.1,-.12,.04)],.034,ORG,n=8)
    a.part(n,(s*.15,0,.55))

# ---- L'astronaute perdu : une chaussette à l'air, câble coupé, regard paniqué
a=asset('astro')
rbox(.72,.5,.82,(0,0,0),CREAM,b=.18); rbox(.6,.3,.74,(0,.36,.04),STEEL,b=.08); rbox(.4,.08,.24,(0,-.27,.04),DST,b=.03)
for x,c in((-.12,RED),(0,YEL),(.12,LIME)): ball(.035,(x,-.32,.08),c,n=8,kind='glow')
rbox(.24,.02,.07,(0,-.315,-.03),INK,b=.01); torus(.27,.05,(0,0,.44),ORG); tube([(.22,.5,.2),(.6,.8,.5),(.4,1.3,.1),(.9,1.7,.4),(1.3,1.8,.1)],.04,ORG,n=8)
for q in(-.05,0,.05): tube([(1.28,1.8,.1),(1.42,1.83+q,.05+q)],.012,YEL,n=5,k=2)
a.part('body')
ball(.46,(0,0,.78),CREAM); ball(.39,(0,-.13,.78),'#3b3570',(1.02,.92,.86)); ball(.05,(0,-.3,.7),'#e9a57f',n=8)
for s in(-1,1): ball(.115,(s*.13,-.44,.86),'#fffdf2',(1,.6,1.15),n=14); ball(.036,(s*.13+(.03 if s>0 else -.02),-.515,.84+s*.03),INK,n=8); tube([(s*.06,-.45,1.04+(.03 if s>0 else 0)),(s*.21,-.42,1.0+(.09 if s>0 else -.02))],.017,'#5a3a2e',n=6,k=2)
ball(.09,(0,-.46,.6),INK,(1.15,.5,.8),n=12); ball(.05,(0,-.495,.575),PINK,(1,.4,.5),n=8)
rod=tube([(.3,.1,1.12),(.36,.12,1.36),(.46,.1,1.42)],.018,DST,n=6); ball(.055,(.47,.1,1.43),RED,n=8,kind='glow'); a.part('head',(0,0,.44))
for s,n in((-1,'armL'),(1,'armR')):
    tube([(s*.34,0,.26),(s*.55,0,.2),(s*.8,-.03,.24)],.135,CREAM); torus(.135,.03,(s*.8,-.03,.24),ORG,(0,pi/2,0)); ball(.15,(s*.95,-.04,.26),DST,(1.1,.8,1),n=12); tube([(s*.92,-.05,.36),(s*.94,-.08,.46)],.05,DST,n=8,k=2); a.part(n,(s*.34,0,.26))
for s,n in((-1,'legL'),(1,'legR')):
    tube([(s*.19,0,-.34),(s*.21,0,-.6),(s*.21,0,-.84)],.155,CREAM); torus(.155,.03,(s*.21,0,-.62),ORG)
    if s<0: rbox(.33,.5,.2,(s*.21,-.07,-.98),DST,b=.08); rbox(.35,.52,.07,(s*.21,-.07,-1.07),INK,b=.02)
    else:
        tube([(.21,0,-.82),(.21,0,-1.02),(.21,-.12,-1.1),(.21,-.33,-1.09)],lambda t:.105-.02*t,RED); 
        for z in(-.88,-.96): torus(.108,.014,(.21,0,z),CREAM)
        ball(.055,(.21,-.42,-1.07),'#e9a57f',n=8)
    a.part(n,(s*.19,0,-.36))

# ---- L'OVNI de location : cabossé, rafistolé, valises sur le toit
a=asset('ufo')
w=lambda v:Vector((v.x,v.y,v.z+.05*math.sin(v.x*2.3+1)*min(1,v.length)))
lathe([(0,-.3),(.55,-.28),(.95,-.13),(1.42,.02),(1.45,.07),(1.0,.2),(.62,.32),(.6,.36),(0,.35)],VIO,n=36,warp=w); lathe([(1.3,.0),(1.46,.045),(1.3,.09)],INK,n=36,k=2,warp=w)
rbox(.42,.3,.03,(-.75,-.6,.225),YEL,(.32,-.3,.6),b=.01); rbox(.34,.09,.035,(-.9,-.75,.17),CREAM,(.3,-.2,-.4),b=.01); rbox(.34,.09,.035,(-.6,-.5,.27),CREAM,(.25,-.2,-.4),b=.01)
for s in(-1,1): tube([(s*1.2,-.5,.1),(s*1.45,-.62,.3)],.03,INK,n=6,k=2); ball(.12,(s*1.5,-.65,.36),STEEL,(1,.5,.8),n=12)
torus(.6,.05,(0,0,.36),YEL); tube([(0,.62,.35),(0,.8,.7),(.1,.78,1.5)],.025,INK,n=6); ball(.07,(.1,.78,1.52),RED,n=8,kind='glow')
rbox(.95,.5,.05,(0,.98,.32),DST,(-.1,0,0),b=.01); rbox(.62,.36,.36,(-.12,.98,.54),WOOD,(-.1,0,.1),b=.06); rbox(.645,.05,.37,(-.12,.86,.54),YEL,(-.1,0,.1),b=.01); rbox(.4,.3,.22,(-.05,.96,.83),TEAL,(-.05,.12,-.2),b=.05); lathe([(0,0),(.05,.05),(.05,.5),(0,.55)],PINK,(.36,.98,.42),(.1,.25,0),n=10)
for x,y,r in((.32,0,.2),(-.32,0,.2)): pass
rbox(.5,.4,.12,(0,.15,.36),RED,b=.05); a.part('body')
for i in range(12): t=i*tau/12; ball(.085,(math.cos(t)*1.12,math.sin(t)*1.12,-.09),YEL if i%2 else PINK,n=10,kind='glow')
a.part('lights')
lathe([(.58,.36),(.57,.62),(.42,.9),(.2,1.02),(0,1.05)],'#a8fff0',n=26,kind='glass'); a.part('dome')

# ---- Brasserie en surchauffe
a=asset('bbp')
bend=lambda k,b=0:(lambda v:Vector((v.x*(1+b*math.sin(v.z*2)),v.y*(1+b*math.sin(v.z*2)),v.z))+Vector((k*v.z*v.z,.3*k*v.z*v.z,0)))
def tank(x,y,h,r,c,k):
    lathe([(0,.3),(r*.5,.34),(r*.95,.6),(r*1.12,h*.45),(r*.92,h*.8),(r*.5,h),(0,h*1.03)],c,(x,y,0),n=24,warp=bend(k))
    lathe([(r*1.1,h*.4),(r*1.16,h*.45),(r*1.12,h*.5)],INK,(x,y,0),n=24,k=2,warp=bend(k)); lathe([(r*.99,h*.7),(r*1.05,h*.735),(r*.97,h*.77)],INK,(x,y,0),n=24,k=2,warp=bend(k))
    for i in range(3): t=i*tau/3+.4; tube([(x+math.cos(t)*r*.6,y+math.sin(t)*r*.6,.5),(x+math.cos(t)*r*1.1,y+math.sin(t)*r*1.1,0)],.07,INK,n=7,k=3)
tank(-1.5,.5,3.0,.68,STEEL,-.07); tank(-.05,1.0,3.9,.74,CREAM,.045); tank(1.45,.6,2.6,.66,YEL,.1)
lathe([(0,.16),(.6,.18),(.95,.55),(.98,.95),(.7,1.4),(.38,1.62)],COP,(-.8,-.95,0),n=26); torus(.96,.05,(-.8,-.95,.8),INK); rbox(.44,.1,.36,(-.8,-1.9,.75),INK,b=.05); 
for x in(-.95,-.8,-.65): ball(.05,(x,-1.955,.8),RED if x<-.9 else LIME,n=8,kind='glow')
for P,c in(([(-.85,.9,3.75),(-.4,1.2,4.4),(-1.2,.9,4.5),(-1.9,.4,3.6),(-2.3,-.2,2),(-1.7,-.8,1.1)],RED),([(.6,1.1,4.1),(1.2,1.0,4.6),(2.0,.7,4.0),(1.7,.6,3.3),(2.2,.8,2.9)],TEAL),([(.2,.3,1.6),(.6,-.5,2.2),(0,-.9,2.6),(-.5,-.4,2.2),(.4,-.2,1.4),(1.1,.0,1.0)],PINK)): tube(P,.1,c,n=9,k=7)
lathe([(0,.05),(.85,.06),(.9,.2),(.86,1.3),(.95,1.36),(.8,1.34),(.78,1.1),(0,1.1)],YEL,(1.35,-1.25,0),n=26,k=2); torus(.42,.12,(2.25,-1.25,.72),YEL,(pi/2,0,0))
for i in range(15): t=i*2.4; r=.72*math.sqrt(i/15); ball(.27-.05*(i%3),(1.35+math.cos(t)*r,-1.25+math.sin(t)*r,1.3+.05*(i%2)),'#fffaf0',n=12)
tube([(1.95,-1.75,1.35),(2.1,-1.95,1.1),(2.12,-1.98,.6)],lambda t:.17-.05*t,'#fffaf0'); a.part('base')
lathe([(.5,0),(.44,.1),(.2,.2),(.12,.3),(.16,.42),(0,.5)],COP,(-.8,-.95,1.6),n=20); torus(.45,.045,(-.8,-.95,1.62),INK); a.part('lid',(-.8,-.95,1.6))
ball(.3,(1.35,-1.25,1.62),'#ffdf2e',(1,1.25,.75)); ball(.2,(1.35,-1.45,1.95),'#ffdf2e'); ball(.09,(1.35,-1.68,1.93),ORG,(1.3,1,.4),n=10); tube([(1.35,-.95,1.7),(1.35,-.82,1.86)],lambda t:.12*(1-t)+.02,'#ffdf2e',k=3,n=8)
rbox(.34,.03,.1,(1.35,-1.64,2.03),INK,b=.02); a.part('duck',(1.35,-1.25,1.5))

# ---- Le moulin geek : lunettes, dents, nœud papillon
a=asset('mill')
L=lambda v:v+Vector((.05*v.z*v.z*.5,0,0))
lathe([(0,0),(1.25,.0),(1.3,.12),(1.05,1.2),(.86,2.4),(.78,3.1),(.82,3.2),(0,3.25)],CREAM,n=28,warp=L); lathe([(.95,3.05),(.98,3.15),(.85,3.6),(.4,3.98),(0,4.05)],VIO,n=28,warp=L)
for x,z,r in((-.9,.5,.2),(.85,1.0,.17),(-.6,1.3,.14),(.55,.35,.22)): y=-math.sqrt(max(0,(1.22-.16*z)**2-x*x)); rbox(r*2,.06,r,(x+.03,y,z),ORG,(0,.1,x*.75),b=.03)
for s in(-1,1): ball(.36,(s*.42+.15,-.72,2.25),'#fffdf2',(1,.55,1.05)); torus(.42,.075,(s*.45+.15,-.93,2.25),INK,(pi/2,0,s*.12)); tube([(s*.85+.15,-.88,2.3),(s*1.02+.13,-.2,2.4)],.05,INK,n=7,k=3)
tube([(.08,-.98,2.3),(.15,-1.02,2.36),(.22,-.98,2.3)],.05,INK,n=7,k=3); rbox(.1,.1,.07,(.15,-1.05,2.35),CREAM,b=.01)
lathe([(0,0),(.17,.05),(.15,.2),(0,.3)],PINK,(.12,-.95,1.8),(pi/2,0,0),n=14)
tube([(-.4,-.93,1.52),(-.1,-1.06,1.35),(.3,-1.05,1.36),(.62,-.86,1.6)],.05,INK,n=7)
for x in(-.0,.21): rbox(.19,.09,.26,(x,-1.08,1.24),'#fffdf2',(0,.04,0),b=.03)
for s in(-1,1): lathe([(.05,0),(.24,.42),(0,.44)],RED,(.08,-1.17,.92),(0,s*pi/2,0),n=12,k=0)
ball(.1,(.08,-1.2,.92),YEL,n=10); rbox(.5,.1,.62,(.05,-1.27,.32),INK,b=.12); tube([(.35,.3,3.9),(.42,.3,4.5),(.6,.2,4.75)],.035,INK,n=6); ball(.09,(.62,.2,4.78),LIME,n=8,kind='glow'); a.part('base')
for s in(-1,1): ball(.14,(s*.42+.15,-.97,2.25),INK,(1,.5,1),n=12); ball(.04,(s*.42+.11,-1.04,2.31),'#ffffff',n=6,kind='glow')
a.part('pupils',(.15,-.9,2.25))
ball(.2,(.32,-1.25,3.45),YEL,n=14); tube([(.32,-.6,3.45),(.32,-1.25,3.45)],.09,INK,n=8,k=2)
for i in range(4):
    t=i*pi/2+.3; d=Vector((math.cos(t),0,math.sin(t))); e=Vector((-math.sin(t),0,math.cos(t))); O=Vector((.32,-1.3,3.45)); tube([O,O+d*.9+e*.05,O+d*1.85-e*.08],.05,WOOD,n=6,k=3)
    for q in range(5): rbox(.24,.035,.58-.03*q,O+d*(.5+q*.28)+e*.33,[RED,CREAM][q%2] if i%2 else [TEAL,CREAM][q%2],(0,-t,0),b=.012)
a.part('sails',(.32,-1.3,3.45))

# ---- La tour de paperasse
a=asset('cpas')
off=[0,.12,-.08,.2,.05]
for i in range(5):
    x=off[i]; c=[DST,TEAL,DST,ORG,DST][i]; rbox(1.6,1.25,.86,(x,0,.45+i*.88),c,(0,(i%2-.5)*.06,(i*1.7%1-.5)*.35),b=.06)
    if i not in(1,3): rbox(1.36,.06,.62,(x-.03,-.66,.45+i*.88),STEEL,(0,(i%2-.5)*.06,(i*1.7%1-.5)*.35),b=.03); rbox(.4,.09,.09,(x-.03,-.72,.52+i*.88),INK,(0,0,(i*1.7%1-.5)*.35),b=.03)
for i in range(26): t=i*2.4; r=.95+.75*((i*.37)%1); rbox(.44,.58,.02,(math.cos(t)*r,math.sin(t)*r,.03+.012*(i%5)),'#fffdf2' if i%4 else '#ffe9a6',(random.uniform(-.12,.12),random.uniform(-.1,.1),t),b=.004)
for i in range(9): rbox(.6,.78,.07,(.1+random.uniform(-.06,.06),random.uniform(-.05,.05),4.52+i*.085),['#fffdf2','#ffe9a6',PINK][i%3],(0,0,random.uniform(-.4,.4)),b=.01)
lathe([(0,0),(.42,.02),(.42,.18),(.12,.3),(.1,.62),(.2,.8),(0,.95)],RED,(.1,0,5.28),(.1,.12,0),n=18,k=2)
ball(.55,(1.85,-.75,.35),LIME,(1,1,.8)); eye(.17,(1.7,-1.18,.72)); eye(.13,(2.05,-1.08,.68)); tube([(1.62,-1.27,.38),(1.85,-1.32,.3),(2.1,-1.2,.42)],.025,INK,n=6); rbox(.7,.55,.05,(1.75,-1.0,.05),CREAM,b=.01); a.part('base')
for n,i in(('drawerA',1),('drawerB',3)):
    z=.45+i*.88; x=off[i]; rbox(1.36,1.0,.6,(x,-.35,z),STEEL,b=.04); rbox(1.42,.08,.7,(x,-.87,z),[0,YEL,0,PINK][i],b=.04); rbox(.4,.1,.1,(x,-.95,z+.08),INK,b=.03)
    for q in range(6): rbox(1.05,.025,.55,(x+random.uniform(-.08,.08),-.75+q*.12,z+.3+random.uniform(-.08,.1)),'#fffdf2' if q%2 else '#ffe9a6',(random.uniform(-.25,.25),random.uniform(-.12,.12),0),b=.005)
    a.part(n,(x,0,z))

# ---- Leyline : un repas de famille qui a mal tourné, tout le monde est relié
a=asset('leyline')
N=[(0,0,2.1,.62,ORG),(-1.45,-.2,1.15,.46,VIO),(1.5,-.1,1.35,.5,PINK),(-1.05,.3,3.1,.42,TEAL),(1.1,.2,3.25,.44,YEL),(.1,-.9,.55,.4,LIME)]
for i,j,c in((0,1,INK),(0,2,RED),(0,3,INK),(0,4,INK),(1,3,RED),(2,4,INK),(0,5,INK),(2,5,RED),(1,5,INK)): p,q=Vector(N[i][:3]),Vector(N[j][:3]); m=(p+q)/2+Vector((0,.3,-.25)); tube([p,m,q],.055,c,n=7,k=8)
tube([(0,.1,2),(.15,.3,1.1),(0,.2,0)],lambda t:.11+.12*t*t,INK); lathe([(0,.1),(.5,.09),(.75,0)],INK,(0,.2,0),n=20,k=2); a.part('links')
for i,(x,y,z,r,c) in enumerate(N):
    ball(r,(x,y,z),c); g=1 if x<=0 else -1
    if i==1: eye(r*.5,(x,y-r*.72,z+r*.2),(.6,-1,.2))
    else:
        for s in(-1,1): eye(r*(.27 if s*g>0 else .21),(x+s*r*.34,y-r*.8,z+r*.25),(g*.7 if i else s*-.8,-1,-.1 if i else .1))
    for s in(-1,1): tube([(x+s*r*.12,y-r*1.0,z+r*(.5 if i%2 else .72)),(x+s*r*.62,y-r*.86,z+r*(.78 if i%2 else .55))],r*.05,INK,n=6,k=2)
    if i%3==0: ball(r*.24,(x,y-r*.88,z-r*.33),INK,(1.2,.45,.9),n=12)
    else: tube([(x-r*.3,y-r*.9,z-r*.42),(x,y-r*.98,z-r*.26),(x+r*.3,y-r*.9,z-r*.42)],r*.06,INK,n=6)
    if i==0: lathe([(.42,0),(.4,.05),(.27,.06),(.25,.5),(0,.52)],INK,(x+.08,y,z+.52),(0,.18,0),n=20,k=0); torus(.262,.035,(x+.095,y,z+.61),RED,(0,.18,0))
    if i==2:
        for q in range(7): ball(.17,(x+math.cos(q*.52)*r*.9,y+.05,z+r*.35+math.sin(q*.52)*r*.75),'#5a2b7a',n=10)
    a.part('n%d'%i,(x,y,z))

# ---- FPL : baby-foot géant
a=asset('fpl')
rbox(4.2,2.5,.5,(0,0,1.1),WOOD,b=.12); rbox(3.8,2.1,.06,(0,0,1.36),'#36b35a',b=.01); 
for x in(-1.33,0,1.33): rbox(.64,2.1,.062,(x,0,1.362),'#4fd070',b=.005)
rbox(.05,2.1,.066,(0,0,1.363),'#ffffff',b=.005); torus(.4,.022,(0,0,1.395),'#ffffff')
for s in(-1,1):
    rbox(4.3,.14,.42,(0,s*1.18,1.5),RED,b=.05); 
    for t in(-1,1): tube([(s*1.75,t*.95,1.0),(s*1.9,t*1.1,.5),(s*2.05,t*1.2,0)],lambda q:.17-.05*q,INK)
    rbox(.14,2.5,.42,(s*2.08,0,1.5),RED,b=.05); rbox(.1,.8,.3,(s*2.0,0,1.5),INK,b=.02)
for i in range(8): ball(.09,(-1.4+i*.4,-1.3,1.6),YEL if i<5 else INK,n=10)
ball(.17,(.35,-.35,1.56),'#ffffff'); 
for d in((0,-1,.3),(.8,-.3,.5),(-.8,-.4,.3),(0,.1,1)): ball(.07,Vector((.35,-.35,1.56))+Vector(d).normalized()*.125,INK,n=8)
a.part('base')
for k,(x,c,n) in enumerate(((-1.35,BLUE,2),(-.45,ORG,3),(.45+.1,BLUE,3),(1.35,ORG,2))):
    tube([(x,-1.75,1.95),(x,1.75,1.95)],.045,STEEL,n=8,k=2); tube([(x,-1.72,1.95),(x,-2.1,1.95)],.1,INK,k=2)
    for i in range(n):
        y=(i-(n-1)/2)*.68; lathe([(0,-.5),(.12,-.48),(.1,-.3),(.17,-.1),(.2,.12),(.09,.22),(0,.23)],c,(x,y,1.95),n=12); ball(.16,(x,y,2.32),['#f0b48a','#8a5638',LIME][(i+k)%3],n=12)
        for s in(-1,1): ball(.045,(x+(.13 if k%2==0 else -.13),y+s*.06,2.35),INK,n=6)
        rbox(.2,.2,.06,(x,y,2.47),INK if i%2 else YEL,b=.02)
    a.part('rod%d'%k,(x,0,1.95))

# ---- Tweetz : le smartphone influenceur, en plein selfie
a=asset('tweetz')
rbox(1.75,.34,3.1,(0,0,2.35),INK,b=.16); rbox(1.55,.06,2.6,(0,-.17,2.4),'#57e0d2',b=.03); rbox(1.55,.065,.75,(0,-.175,1.48),VIO,b=.03); rbox(.5,.07,.1,(0,-.18,3.76),INK,b=.03)
for s in(-1,1):
    eye(.29,(s*.36,-.2,2.92),(s*-.12+.35,-1,.35)); tube([(s*.14,-.36,3.32+(.05 if s>0 else 0)),(s*.62,-.32,3.36+(.12 if s>0 else -.02))],.05,INK,n=7,k=3)
    ball(.13,(s*.6,-.2,2.45),PINK,(1.2,.3,.8),n=12)
ball(.2,(.02,-.26,2.36),INK,(.95,.4,.8),n=14); ball(.13,(.02,-.33,2.36),RED,(1.1,.5,.75),n=12)
for i,(x,c) in enumerate(((-.5,PINK),(0,YEL),(.5,LIME))): rbox(.38,.08,.38,(x,-.22,1.5),c,b=.1); ball(.08,(x,-.27,1.5),INK,(1,.5,1),n=8)
for s in(-1,1): tube([(s*.45,0,.95),(s*.5,.02,.5),(s*.48,0,.16)],.1,INK,n=9); rbox(.5,.78,.24,(s*.5,-.12,.13),[RED,YEL][s>0],b=.1); rbox(.52,.8,.08,(s*.5,-.12,.04),CREAM,b=.02)
tube([(-.85,0,2.3),(-1.35,-.1,1.95),(-1.0,-.32,1.6)],.1,INK,n=9); ball(.17,(-.96,-.34,1.58),CREAM,n=12)
a.part('body')
tube([(0,0,0),(.55,-.25,.1),(.95,-.55,.5)],.1,INK,n=9); ball(.18,(.98,-.57,.53),CREAM,n=12); tube([(.9,-.5,.2),(1.15,-.85,1.35)],.045,STEEL,n=7,k=2); rbox(.5,.08,.85,(1.18,-.92,1.7),RED,(.35,0,-.5),b=.05); ball(.08,(1.05,-.83,1.95),INK,(1,.6,1),n=10)
for o in cur: o.data.transform(Matrix.Translation((.87,0,2.4)))
a.part('arm',(.87,0,2.4))
def heart(p,r,c):
    for s in(-1,1): ball(r,(p[0]+s*r*.62,p[1],p[2]+r*.35),c,(1,.6,1),(0,s*.5,0),n=14)
    lathe([(0,-1.25),(.55,-.55),(1.05,.05),(.9,.3),(0,.4)],c,p,(0,0,0),r*1.25,n=16)
heart((-1.35,-.1,3.7),.26,PINK); heart((-1.0,.1,4.45),.18,RED); heart((1.0,.1,4.7),.22,PINK); a.part('likes',(0,0,4))

# ---- Demain Sélection : l'armoire gloutonne et ses habits d'enfants
a=asset('demain')
rbox(2.3,1.15,3.1,(0,.25,1.75),ORG,b=.12); rbox(1.95,.2,2.55,(0,-.26,1.8),'#4a2440',b=.05); rbox(2.6,1.35,.26,(0,.22,3.38),WOOD,b=.08); rbox(2.5,1.3,.24,(0,.22,.3),WOOD,b=.07)
for s in(-1,1):
    for y in(-.25,.68): lathe([(0,0),(.12,.02),(.19,.14),(.12,.24),(0,.25)],WOOD,(s*1.0,y,0),n=12)
    eye(.36,(s*.5,-.42,3.82),(s*-.25,-1,-.3)); lathe([(0,.36),(.38,.0),(.4,-.06),(0,-.02)],WOOD,(s*.5,-.38,3.86),(-.35,s*.3,0),n=16,k=0)
for i in range(6): lathe([(.13,0),(0,-.3)],CREAM,(-.8+i*.32,-.4,3.1),n=10,k=0)
for i in range(6): lathe([(.13,0),(0,.28)],CREAM,(-.8+i*.32,-.4,.5),n=10,k=0)
tube([(0,-.1,.75),(.05,-.55,.62),(.15,-1.0,.42),(.25,-1.65,.1),(.2,-2.1,.12)],.17,RED,n=10)
for q in range(4): torus(.18,.03,(.16+q*.03,-1.05-q*.25,.4-q*.095),CREAM,(1.15,0,0))
tube([(-.95,-.42,2.75),(.95,-.42,2.75)],.045,STEEL,n=8,k=2); a.part('base')
for s,n in((-1,'doorL'),(1,'doorR')):
    rbox(1.0,.1,2.55,(s*(1.0+.5),-.3,1.8),YEL,b=.04); rbox(.7,.05,.9,(s*1.5,-.36,2.4),ORG,b=.03); rbox(.7,.05,.9,(s*1.5,-.36,1.2),ORG,b=.03); ball(.09,(s*1.9,-.4,1.8),INK,n=10); a.part(n,(s*1.0,-.3,0))
def hanger(x): torus(.07,.016,(x,-.42,.08),INK,(pi/2,0,0),n=12); tube([(x-.2,-.42,-.12),(x,-.42,0),(x+.2,-.42,-.12)],.018,INK,n=5,k=2)
for i,(x,c) in enumerate(((-.62,TEAL),(-.02,PINK),(.6,LIME))):
    hanger(x)
    rbox(.42,.2,.52,(x,-.44,-.42),c,b=.08)
    for s in(-1,1): tube([(x+s*.17,-.44,-.24),(x+s*.33,-.46,-.45)],.085,c,n=8,k=2)
    if i==0: rbox(.43,.21,.09,(x,-.44,-.45),CREAM,b=.02)
    if i==1: lathe([(.2,0),(.36,-.32),(0,-.3)],PINK,(x,-.44,-.6),n=14,k=0); ball(.07,(x,-.56,-.38),YEL,n=8)
    if i==2:
        for s in(-1,1): tube([(x+s*.1,-.44,-.62),(x+s*.11,-.44,-.95)],.09,BLUE,n=8,k=2)
    for o in cur: o.data.transform(Matrix.Translation((0,0,2.75)))
    a.part('cloth%d'%i,(x,-.42,2.75))

# ---- One Crew : le bateau pirate qui a raté la mer
a=asset('onecrew')
rows=[]
for i in range(15):
    t=i/14; y=-1+2*t; w=.95*math.sqrt(max(.0,1-abs(y)**2.6))+.03; z0=.25+.75*abs(y)**2.4; top=1.35+.75*abs(y)**2.2
    ring_=[]
    for j in range(17):
        q=j/16*pi; ring_.append(Vector((y*2.3,-math.cos(q)*w,top-(top-z0)*math.sin(q)**.7)))
    rows.append(ring_)
grid(rows,True,WOOD,caps=True)
for s in(-1,1):
    tube([(( -1+2*i/10)*2.28,s*(.95*math.sqrt(max(0,1-abs(-1+2*i/10)**2.6))+.05),1.38+.75*abs(-1+2*i/10)**2.2) for i in range(11)],.085,YEL,n=8,k=2)
    for x in(-.9,0,.9): lathe([(.17,0),(.2,.1),(.15,.3),(.1,.28),(0,.1)],INK,(x,s*.72,.98),(s*-pi/2 if s>0 else pi/2,0,0),n=14,k=0)
ball(.24,(-2.35,0,2.0),YEL); eye(.13,(-2.5,-.13,2.12),(-.6,-1,0)); tube([(-2.2,0,1.8),(-2.9,0,2.2),(-3.3,0,2.55)],.07,WOOD,n=8,k=3); lathe([(0,0),(.16,.1),(.1,.3),(0,.42)],ORG,(-2.55,0,1.98),(0,-1.7,0),n=12)
rbox(1.0,1.15,.75,(1.55,0,2.0),ORG,b=.1); rbox(1.15,1.3,.14,(1.55,0,2.42),RED,b=.05)
for y in(-.3,.3): rbox(.05,.3,.32,(1.03,y,2.05),'#ffe08a',b=.02,kind='glow')
for x in(1.35,1.75): rbox(.26,.05,.28,(x,-.58,2.05),'#ffe08a',b=.02,kind='glow')
for x,z in((-.75,3.4),(.55,4.3)): tube([(x,0,1.2),(x+.03,0,z)],.085,INK,n=8,k=2)
torus(.24,.07,(.58,0,4.0),WOOD); 
for i,(t,c) in enumerate(((.2,LIME),(2.0,BLUE),(4.0,PINK))): ball(.21,(-.1+i*.45,-.25+.22*i,1.72),c,n=14); eye(.08,(-.16+i*.45,-.44+.22*i,1.8),(0,-1,0)); eye(.08,(.0+i*.45,-.44+.22*i,1.8),(0,-1,0)); torus(.17,.035,(-.1+i*.45,-.25+.22*i,1.87),YEL if i else RED); ball(.16,(-.1+i*.45,-.25+.22*i,1.88),YEL if i else RED,(1,1,.7),n=12)
for i in range(9): t=i*tau/9; ball(.42,(math.cos(t)*2.5,math.sin(t)*1.25,.05),'#7fe0ff',(1,1,.5),n=12); ball(.2,(math.cos(t+.2)*2.75,math.sin(t+.2)*1.5,.15),'#ffffff',n=8)
a.part('hull',(0,0,.5))
def sail(x,z,w,h,c):
    rows=[[Vector((x-.12-.42*math.sin(i/10*pi)*math.sin(.25+j/10*2.6),(j/10*2-1)*w*(1-.12*i/10),z+(i/10-.5)*h)) for j in range(11)] for i in range(11)]
    back=[[v+Vector((.07,0,0)) for v in r[::-1]] for r in rows]; grid([a_+b_ for a_,b_ in zip(rows,back)],True,c,caps=True); tube([(x,-w*1.08,z+h/2),(x,w*1.08,z+h/2)],.055,WOOD,n=7,k=2)
sail(-.75,2.75,.85,1.0,CREAM); sail(.55,3.2,1.15,1.5,CREAM)
for s in(-1,1): ball(.15,(.06,s*.36,3.42),INK,(.35,1,1.15),n=12)
tube([(.04,-.5,3.05),(-.0,-.2,2.85),(-.0,.2,2.85),(.04,.5,3.05)],.05,INK,n=7); a.part('sails',(0,0,2))
rows=[[Vector((i/8*1.0,.13*math.sin(i/8*5),z)) for z in(0,.5*(1-.3*i/8))] for i in range(9)]
grid([r+[r[1]+Vector((0,.03,0)),r[0]+Vector((0,.03,0))] for r in rows],True,INK,caps=True); 
for o in cur: o.data.transform(Matrix.Translation((.6,0,3.85)))
a.part('flag',(.6,0,3.85))

# ---- Memoria : le crâne en sucre, fleurs et bougies
a=asset('memoria')
def skullwarp(v): k=1-.16*max(0,-v.z); return Vector((v.x*k,v.y*(1-.1*max(0,-v.z)),v.z))
o=ball(1.45,(0,0,0),'#fffaf2',(1,.95,.98),n=36)
for v in o.data.vertices: v.co=skullwarp(v.co)+Vector((0,0,2.35))
rbox(1.5,1.1,.7,(0,-.35,1.25),'#fffaf2',b=.24)
for s in(-1,1):
    ball(.44,(s*.56,-1.16,2.32),INK,(1,.42,1.05)); ball(.17,(s*.56,-1.36,2.32),YEL,n=12,kind='glow')
    for i in range(11): t=i*tau/11; ball(.125,(s*.56+math.cos(t)*.53,-1.18+.06*abs(math.cos(t)),2.32+math.sin(t)*.55),[PINK,ORG][i%2],(1,.5,1),n=8)
    lathe([(0,.0),(.3,.03),(.34,.12),(0,.2)],TEAL,(s*1.12,-.78,1.72),(pi/2,0,s*.75),n=16)
    for i in range(3): tube([(s*(.25+i*.14),-1.22+.07*i,3.0+.1*i),(s*(.42+i*.16),-1.02+.11*i,3.25-.02*i),(s*(.58+i*.17),-.92+.13*i,3.08-.1*i)],.045,[VIO,RED,TEAL][i],n=6)
    tube([(s*.09,-1.45,1.92),(s*.14,-1.44,1.72)],.075,INK,n=8,k=2)
heart((0,-1.32,3.0),.16,RED)
for i in range(6): rbox(.2,.16,.27,(-.55+i*.22,-.92,.98),'#ffffff',b=.05)
for i in range(9):
    t=-.35+i*(pi+.7)/8; x,z=math.cos(t)*1.32,2.75+math.sin(t)*1.05; c=[RED,ORG,PINK,YEL,VIO][i%5]
    for q in range(6): u=q*tau/6; ball(.17,(x+math.cos(u)*.2,-.25,z+math.sin(u)*.2),c,(1,.7,1),n=8)
    ball(.13,(x,-.42,z),YEL if c!=YEL else ORG,n=8)
a.part('head',(0,0,1))
lathe([(0,0),(1.05,0),(1.1,.1),(.8,.2),(0,.2)],VIO,(0,-.1,0),n=28,k=0); rbox(1.35,1.0,.34,(0,-.38,.48),'#fffaf2',b=.15)
for i in range(6): rbox(.2,.15,.22,(-.55+i*.22,-.88,.68),'#ffffff',b=.05)
a.part('jaw',(0,.2,.5))
for i,(x,y,h,c) in enumerate(((-1.65,-.7,.7,PINK),(-1.95,-.1,.45,TEAL),(1.7,-.65,.55,YEL),(1.95,0,.8,RED))): lathe([(.2,0),(.2,h),(.12,h-.04),(0,h-.06)],c,(x,y,0),n=14,k=0); tube([(x,y,h-.05),(x,y,h+.08)],.02,INK,n=5,k=2)
a.part('candles')
for x,y,h in((-1.65,-.7,.7),(-1.95,-.1,.45),(1.7,-.65,.55),(1.95,0,.8)): lathe([(0,0),(.09,.1),(.05,.25),(0,.38)],YEL,(x,y,h+.04),n=10,kind='glow')
a.part('flames',(0,0,.6))

# ---- À propos : la cabane-cinéma
a=asset('about')
rbox(2.0,1.5,1.5,(-.7,.35,.8),TEAL,b=.08)
for s in(-1,1): rbox(1.35,1.85,.16,(-.7+s*.56,.35,1.92),RED,(0,s*.62,0),b=.05)
rbox(.62,.08,1.0,(-1.15,-.42,.58),WOOD,b=.05); ball(.06,(-.95,-.5,.55),YEL,n=8); rbox(.55,.07,.5,(-.25,-.42,1.0),'#ffe08a',b=.03,kind='glow'); rbox(.06,.1,.5,(-.25,-.44,1.0),INK,b=.01); rbox(.55,.1,.06,(-.25,-.44,1.0),INK,b=.01)
rbox(.3,.3,.8,(-1.2,.6,2.4),WOOD,b=.05); rbox(1.1,.7,.1,(-1.0,-.75,.05),CREAM,b=.03)
for s in(-1,1): tube([(1.35+s*.75,.55,0),(1.35+s*.75,.55,1.2)],.06,INK,n=7,k=2)
rbox(2.0,.14,1.35,(1.35,.5,1.7),INK,b=.06)
lathe([(.2,0),(.29,.5),(.24,.46),(0,.4)],RED,(.55,-.75,0),n=14,k=0)
for i in range(9): t=i*2.4; r=.07*math.sqrt(i); ball(.09,(.55+math.cos(t)*r,-.75+math.sin(t)*r,.52),'#fff6d0',n=7)
rbox(.75,.35,.28,(1.55,-.85,.28),VIO,b=.09); rbox(.75,.14,.55,(1.55,-1.02,.5),VIO,b=.07)
a.part('base')
rbox(1.8,.05,1.15,(1.35,.41,1.7),'#fff3c0',b=.02,kind='glow'); a.part('screen',(1.35,.41,1.7))
ball(.34,(0,0,0),'#ffffff',n=20)
for d in((0,-1,.1),(.9,-.2,.4),(-.9,-.3,.4),(0,.2,1),(.55,.2,-.8),(-.55,-.2,-.8),(0,1,-.1)): ball(.13,Vector(d).normalized()*.26,INK,n=8)
a.part('ball')

# ---- Flore et bricoles
a=asset('eyeplant'); tube([(0,0,0),(.1,.05,.45),(-.06,0,.9),(0,0,1.25)],lambda t:.12-.05*t,TEAL)
for i in range(5): t=i*tau/5; tube([(0,0,.05),(math.cos(t)*.32,math.sin(t)*.32,.24),(math.cos(t)*.6,math.sin(t)*.6,.06)],lambda q:.1*(1-q)+.012,'#12a08f',n=7)
a.part('stem')
ball(.3,(0,0,0),'#fffbe8'); ball(.16,(0,-.2,0),PINK,n=14); ball(.09,(0,-.3,0),INK,n=10); ball(.03,(-.05,-.38,.06),'#ffffff',n=6,kind='glow')
for i in range(7): t=-.2+i*(pi+.4)/6; tube([(math.cos(t)*.27,.02,math.sin(t)*.27),(math.cos(t)*.44,-.04,math.sin(t)*.44)],lambda q:.05*(1-q)+.012,TEAL,n=6,k=2)
a.part('eye',(0,0,0))
a=asset('tentacle')
for i,(h,c) in enumerate(((2.9,VIO),(2.1,'#9a5cff'),(1.5,VIO))):
    t=i*2.2+.4; P=[(0,0,-.1),(math.cos(t)*.3,math.sin(t)*.3,h*.35),(math.cos(t+.7)*.55,math.sin(t+.7)*.55,h*.7),(math.cos(t+1.5)*.9,math.sin(t+1.5)*.9,h),(math.cos(t+2.6)*.75,math.sin(t+2.6)*.75,h*.98),(math.cos(t+2.6)*.6,math.sin(t+2.6)*.6,h*.85)]
    tube(P,lambda q:.26*(1-q)+.04,c,n=9,k=6); Q=spline(P,6)
    for q in range(4,22,3): r=.26*(1-q/30)+.03; ball(r*.42,Q[q]+Vector((math.cos(t+1.5),math.sin(t+1.5),-.2)).normalized()*r*.85,PINK,n=6)
a.part('all')
a=asset('mushroom'); tube([(0,0,-.05),(.05,0,.3),(0,0,.62)],lambda t:.2-.05*t,CREAM); a.part('stem')
lathe([(0,.52),(.5,.5),(.78,.58),(.72,.78),(.4,1.0),(0,1.08)],PINK,n=18)
for i in range(7): t=i*2.4; r=.2+.07*i; ball(.12-.007*i,(math.cos(t)*r,math.sin(t)*r,1.05-.62*r*r),CREAM,(1,1,.45),n=7)
a.part('cap',(0,0,.52))
a=asset('rock')
o=ball(.7,(0,0,.28),'#7b4fb5',(1.1,.9,.8),n=12)
for v in o.data.vertices: v.co*=1+.16*math.sin(v.co.x*5+1)*math.cos(v.co.y*6)+.1*math.sin(v.co.z*8)
o=ball(.36,(.62,-.28,.15),'#9468cc',n=10); a.part('all')
a=asset('tuft')
for i in range(6): t=i*tau/6; tube([(math.cos(t)*.05,math.sin(t)*.05,-.04),(math.cos(t)*.13,math.sin(t)*.13,.28),(math.cos(t)*.34,math.sin(t)*.34,.42+.1*(i%2))],lambda q:.055*(1-q)+.008,[LIME,TEAL][i%2],n=5,k=3)
a.part('all')
a=asset('sock'); tube([(0,.02,.55),(0,0,.2),(0,-.06,.02),(0,-.36,-.04)],lambda t:.14 if t<.85 else .12,RED); ball(.12,(0,-.38,-.04),CREAM,n=10); ball(.13,(0,.02,.03),CREAM,n=10)
for z in(.5,.4,.3): torus(.142,.022,(0,.015,z),CREAM)
a.part('all')
a=asset('pad'); lathe([(0,.1),(1.75,.1),(1.9,.05),(1.95,-.2),(0,-.25)],'#4a3f78',n=32,k=0); torus(1.5,.06,(0,0,.11),YEL); torus(.85,.05,(0,0,.11),YEL)
for i in range(8): t=i*tau/8; ball(.09,(math.cos(t)*1.72,math.sin(t)*1.72,.13),LIME,n=8,kind='glow')
tube([(1.9,.7,0),(1.95,.72,1.2),(1.9,.7,2.0)],.05,INK,n=7); rbox(1.15,.09,.6,(1.9,.66,1.75),YEL,(0,.1,.0),b=.05); rbox(1.0,.03,.1,(1.9,.6,1.86),INK,(0,.1,0),b=.01); rbox(.7,.03,.1,(1.88,.6,1.66),INK,(0,.1,0),b=.01); a.part('all')
a=asset('sat'); rbox(.9,.9,1.2,(0,0,0),YEL,b=.1); rbox(.95,.95,.12,(0,0,.2),CREAM,(0,.08,.0),b=.02); lathe([(0,0),(.3,.05),(.62,.25),(.6,.29),(.28,.1),(0,.05)],CREAM,(0,0,.65),(.25,.1,0),n=22,k=2); tube([(0,0,.6),(.1,-.1,1.2)],.03,INK,n=6,k=2); ball(.07,(.1,-.1,1.22),RED,n=8,kind='glow')
for s in(-1,1): tube([(s*.4,0,0),(s*.8,0,.05*s)],.05,INK,n=6,k=2)
for i in range(3): rbox(.52,.06,.86,(-1.08-i*.56,0,-.03),BLUE,(0,.03*i,0),b=.02)
rbox(.52,.06,.86,(1.08,0,.03),BLUE,b=.02); rbox(.52,.06,.86,(1.7,.1,-.25),BLUE,(.3,.7,.1),b=.02)
for s in(-1,1): eye(.17,(s*.19,-.47,-.12+s*.03),(s*-.3,-1,-.2))
tube([(-.18,-.47,-.4),(0,-.49,-.45),(.2,-.47,-.36)],.025,INK,n=6); a.part('all')

for r in [o for o in S.objects if o.type=='EMPTY']: pass
bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_texcoords=False,export_animations=False,export_cameras=False,export_lights=False)
print('TRIS',sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in S.objects if o.type=='MESH'))
