"""Canton Road wet room. Standing inside the door looking along +Y.
Finished surfaces x +/-755, depth 2480, ceiling 2490 mm, all inferred."""
from math import tau
D,H,X = 2.48,2.49,.755
def satin(n,col,r=.22):
    a=mat(n,col,r,1)
    link(ramp(noise(356),(r-.035,)*3,(r+.07,)*3),inp["Roughness"])
    bump(noise(910),.000015)
    return a

def emit(n,color,power):
    a=mat(n,color,.27)
    inp['Emission Color'].default_value=(*color,1)
    inp['Emission Strength'].default_value=power
    return a

def pill(m,a,b,r,edge=.0008,n='Hardware',res=44):
    v=Vector(b)-Vector(a)
    g=lathe(n,m,*a,[(0,0),(r-edge,0),(r-edge*.24,edge*.23),(r,edge),
                      (r,v.length-edge),(r-.26*edge,v.length-.24*edge),(r-edge,v.length),(0,v.length)],res)
    g.rotation_euler=v.to_track_quat('Z','Y').to_euler()
    return g

def curve(n,m,pts,r):
    g=bpy.data.curves.new(n,'CURVE')
    g.dimensions='3D';g.resolution_u=12;g.bevel_depth=r;g.bevel_resolution=4;g.use_fill_caps=True
    sp=g.splines.new('BEZIER');sp.bezier_points.add(len(pts)-1)
    for k,v in zip(sp.bezier_points,pts):
        k.co=v[:3];k.handle_left_type=k.handle_right_type='AUTO'
        if len(v)>3:k.radius=v[3]
    ob=bpy.data.objects.new(n,g);s.collection.objects.link(ob);g.materials.append(m)
    return ob

def sculpt(n,m,loc,profile,expo=1,res=128):
    # Elliptical pottery sections; optional longitudinal offset moves basin drain.
    vs=[];fs=[]
    for k,p in enumerate(profile):
        a,b,z=p[:3];ox=p[3] if len(p)>3 else 0;oy=p[4] if len(p)>4 else 0
        for i in range(res):
            t=tau*i/res
            x=math.copysign(abs(cos(t))**expo,cos(t))
            y=math.copysign(abs(sin(t))**expo,sin(t))
            vs.append((a*x+ox,b*y+oy,z))
            iv=k*res+i;nexti=k*res+(i+1)%res
            if k:fs.append((iv-res,nexti-res,nexti,iv))
    fs.extend([tuple(reversed(range(res))),tuple(range(len(vs)-res,len(vs)))])
    ob=mesh(n,vs,fs,m,loc,True)
    for p in ob.data.polygons[-2:]: p.use_smooth=False
    return ob

def stoneware(n,col1,col2):
    m=mat(n,col1,.46)
    v=node("VectorMath");v.operation='MULTIPLY'
    link(xyz(),v.inputs[0]);v.inputs[1].default_value=(1,1,4.1)
    fac=noise(2.35,5,v.outputs[0])
    tone=ramp(fac,col1,col2,.24,.77)
    pores=noise(305,2)
    mix=node("MixRGB");mix.blend_type='MULTIPLY';mix.inputs[0].default_value=.46
    link(tone,mix.inputs[1]);link(ramp(pores,'84786a','ffffff',.205,.395),mix.inputs[2])
    link(mix.outputs[0],inp[0]);bump(pores,.00038)
    link(ramp(noise(45),(.34,)*3,(.54,)*3),inp['Roughness'])
    return m

def linen(n,a,b):
    m=textured(n,a,b,.84,530,725,.00134)
    inp['Sheen Weight'].default_value=.32
    return m

stone=stoneware('French limestone','cabbab','e3ddd0')
floor=stoneware('Honed travertine','a2907a','ccc2b0')
counter=stoneware('Ivory aggregate','d5cbba','f7f6ea')
trim=mat('Chalk white','efece2',.39)
putty=mat('Sand grout','988d7e',.73)
ink=mat('Black anodised aluminium','262924',.34,.64)
rubber=mat('Silicone','191b1b',.41)
brass=satin('Brushed champagne','b79c71',.272)
bronze=satin('Oil rubbed brass','86654a',.33)
nick=satin('Chrome','e2dfd9',.136)
china=mat('Fireclay','f8f9f5',.19)
inp['Coat Weight'].default_value=.245;inp['Coat Roughness'].default_value=.15
bump(noise(89),.000054)
oakV=oak('Smoked oak',(1,2),(.81,.78),'oak_veneer_01',4)
endgrain=oak('Quarter cut',(0,2),(.81,.78),'oak_veneer_01',4)
oakH=oak('Honey oak',(2,1),(.81,.79),'oak_veneer_01',9)
strip=emit('Warm diffuser',(1.0,.684,.368),6.5)
ivory=linen('Cotton','cbbca4','fefbf2')
moss=linen('Moss','374739','69755a')
rust=linen('Clay','9d4e35','cc8557')

# Cut the wall and finish all four returns at the privacy window.
wx=.024; wz=.974; ww=.55; top=2.339
l=wx-ww/2; r=wx+ww/2
box('Plenum',trim,0,1.22,H+.043,2,3,.086)
box('Screed',putty,0,1.22,-.065,2,3,.098)
for x in [-.56625,-.18875,.18875,.56625]:
    for k in range(5):
        box('Floor module',floor,x,(k+.5)*D/5,-.008,.376,.494,.016,.001)
for side in [-1,1]:
    box('Plaster',putty,side*(X+.079),1.15,H/2,.13,2.81,H)
    for j in range(5):
        for k in range(4):
            box('Vein cut',stone,side*(X+.007),D*(k+.5)/4,H*(j+.5)/5,.014,D/4-.00165,H/5-.00165,.00072)

greens=[]
for a,b in [('637268','899586'),('657163','959d8e'),('697865','88947d'),('69746a','9da597'),('6f7d70','899785')]:
    m=textured('Celadon glaze',a,b,.3,18,66,.00061)
    inp["Coat Weight"].default_value=.27;inp['Coat Roughness'].default_value=.18
    greens.append(m)
def back(x1,x2,z1,z2,n,k):
    box('Window reveal',stone,(x1+x2)/2,D+.093,(z1+z2)/2,x2-x1,.16,z2-z1)
    u=(x2-x1)/n;v=(z2-z1)/k
    for i in range(n):
        for j in range(k):
            box('Glazed finger tile',R.choice(greens),x1+u*(i+.5),D+.006+U(-.00046,.0003),z1+v*(j+.5),u-.002,.014,v-.002,.00165)
back(-X,l,0,H,8,11);back(r,X,0,H,7,11)
back(l,r,0,wz,9,4);back(l,r,top,H,9,1)
box('Window board',counter,wx,D+.081,wz,ww+.065,.22,.023,.004)
for x in [l+.018,r-.018]:
    box('Outer stile',ink,x,D+.072,(wz+top)/2,.036,.059,top-wz,.002)
    box('Glass stop',rubber,x+(1 if x<0 else -1)*.019,D+.068,(wz+top)/2,.009,.02,top-wz,.001)
for z in [wz+.025,1.47,1.924,top-.021]:
    box('Transom',ink,wx,D+.069,z,ww-.068,.061,.043,.002)
for x in [l+.044,r-.044]:
    box('Opening frame',ink,x,D+.046,1.697,.021,.025,.42,.002)
for z in [1.501,1.89]:
    box('Opening frame',ink,wx,D+.046,z,ww-.107,.025,.022,.002)
box('Catch',nick,r-.065,D+.017,1.601,.022,.037,.054,.003)
box('Lever',ink,r-.066,D-.004,1.615,.015,.016,.082,.004)
frost=mat('Frosted daylight','c4d3dc',.34)
zcoord=node("SeparateXYZ");link(xyz(),zcoord.inputs[0])
veil=node("MixRGB");veil.blend_type='MULTIPLY';veil.inputs[0].default_value=1.
link(ramp(zcoord.outputs[2],(.46,.57,.64),(.97,.996,1),1.,1.93),veil.inputs[1])
link(ramp(noise(7.),(.36,.49,.56),(.99,1,1),.182,.74),veil.inputs[2])
link(veil.outputs[0],inp['Emission Color'])
inp['Emission Strength'].default_value=4.9
bump(noise(267),.00058)
box('Acid etched glazing',frost,wx,D+.108,(top+wz)/2,ww,.006,top-wz)
# Recessed ventilator with radial hub, guard rings and scooped blades.
fanZ=2.128
for y,rad,col in [(2.493,.165,trim),(2.485,.152,ink),(2.478,.135,rubber)]:
    pill(col,(wx,y+.019,fanZ),(wx,y,fanZ),rad,.003,'Extract fan')
for j in range(5):
    vs=[];fs=[]
    for k in range(20):
        f=k/19
        a=j*tau/5 + .45*f
        radius=.031+.098*f
        for d in range(9):
            t=d/4-1
            angle=a+(.39+.21*(1-f))*t*min(1,(1-f)**.28*1.55)
            vs.append((wx+radius*cos(angle),2.461+t*.013-.008*sin(pi*f),fanZ+radius*sin(angle)))
            i=len(vs)-1
            if k*d:fs.append((i-10,i-9,i,i-1))
    mesh('Impeller',vs,fs,trim,smooth=True)
pill(trim,(wx,2.483,fanZ),(wx,2.424,fanZ),.044,.005)
for rad in [.071,.091,.109,.126,.144]:
    wire('Safety grille',trim,[[(wx+rad*cos(tau*i/72),2.427,fanZ+rad*sin(tau*i/72)) for i in range(72)]],.0017,True)
for j in range(5):
    a=tau*j/5
    rod(trim,(wx,2.428,fanZ),(wx+.156*cos(a),2.427,fanZ+.156*sin(a)),.0021)

# Two partially open door leaves, the narrow ribs face the kitchen.
for x1,x2 in [(-X,-.685),(.136,X)]:
    box('Entry cheek',stone,(x1+x2)/2,-.055,H/2,x2-x1,.11,H)
box('Head',trim,-.275,-.055,2.32,.82,.11,.36)
for x in [-.68,.134]:box('Jamb',trim,x,.001,1.07,.042,.14,2.14,.003)
for i in [0,1]:
    path=[(-.658,.009),(-.605,.398),(-.539,.009)]
    x1,y1=path[i];x2,y2=path[i+1]
    def part(x,z,w,h,d,m):
        ob=box('Bi-fold',m,x1+(x2-x1)*x,y1+(y2-y1)*x,z,w,d,h,.0025)
        ob.rotation_euler.z=math.atan2(y2-y1,x2-x1)
    part(.5,1.06,.39,2.09,.023,trim)
    for j in range(17):part((j+.5)/17,1.06,.021,2.055,.029,trim)
    for zz in [.05,1.03,2.068]:part(.5,zz,.39,.059,.048,trim)
    for xx in [.045,.955]:part(xx,1.06,.033,2.09,.047,trim)
pill(brass,(-.558,.028,1.03),(-.492,.039,1.03),.019)
# Back-to-wall pan and gently domed slimline lid.
cx=wx
box('Service wall',stone,0,2.407,.414,1.507,.148,.828,.003)
box('Ledge',counter,0,2.399,.834,1.507,.162,.021,.003)
box('Plate seal',ink,cx,2.33,.671,.211,.009,.131,.004)
box('Dual flush',brass,cx,2.323,.671,.208,.008,.126,.003)
for x,rad in [(cx-.034,.038),(cx+.041,.026)]:
    pill(bronze,(x,2.323,.671),(x,2.315,.671),rad,.001)
    pill(brass,(x,2.318,.671),(x,2.311,.671),rad-.002,.001)
box('Concealed mount',china,cx,2.254,.288,.325,.18,.221,.033)
sculpt('Wall hung porcelain',china,(cx,2.055,0),[
    (.078,.105,.132,0,.045),(.102,.134,.133,0,.043),(.117,.161,.145,0,.034),
    (.139,.19,.182,0,.025),(.158,.218,.224,0,.015),(.173,.236,.287),
    (.177,.24,.344),(.177,.24,.382),(.176,.239,.392),(.17,.232,.4),(.141,.2,.4)],.815)
for side in [-1,1]:
    pill(nick,(cx+side*.075,2.241,.389),(cx+side*.075,2.241,.414),.021)
for zz,rad in [(.402,.172),(.425,.177)]:
    sculpt('Seat' if zz<.42 else 'Soft close lid',china,(cx,2.051,zz),[
        (rad-.01,.222,0),(rad-.003,.232,.001),(rad,.235,.005),
        (rad,.235,.013),(rad-.004,.231,.018),(rad-.009,.226,.019),
        (rad-.07,.154,.021)],.80)
# Warm oak vanity, the board around the waste stays accessible.
vy=1.23
box('Floating vanity',endgrain,.543,vy,.469,.419,.691,.49,.009)
box('Recessed handles',bronze,.333,vy,.465,.012,.68,.477,.003)
for z in [.345,.593]:
    box('Drawer',oakV,.318,vy,z,.021,.686,.225,.004)
    for j in range(43):
        y=vy-.332+.01581*j
        box('Reeded oak',oakV,.303,y,z,.012,.0138,.222,.0059)
    box('Lip pull',brass,.3,vy,z+.107,.047,.18,.009,.002)
box('Vanity top',counter,.511,vy,.72,.484,.726,.039,.007)
box('Upstand',counter,.742,vy,.779,.022,.723,.089,.003)
box('Toe LED',strip,.358,vy,.227,.011,.623,.004)
light('Low level wash',(.396,vy,.205),(.428,vy,0),.54,(1,.59,.29),1.0,.09)
# Deck mounted, oval ceramic vessel with a real sloped inner surface.
sculpt('Vessel basin',china,(.476,vy,.739),[
    (.091,.157,0),(.105,.175,.003),(.117,.189,.011),(.137,.213,.031),
    (.151,.228,.06),(.161,.235,.098),(.163,.236,.121),(.162,.235,.126),
    (.159,.232,.129),(.154,.227,.129),(.151,.224,.126),(.15,.223,.12),
    (.146,.219,.093),(.133,.205,.062),(.119,.19,.046),(.096,.16,.033),
    (.072,.117,.028),(.042,.059,.025),(.024,.024,.022)],.858)
pill(rubber,(.476,vy,.757),(.476,vy,.764),.023)
pill(brass,(.476,vy,.763),(.476,vy,.769),.022,.0013)
for z1,z2,radius,col in [(.739,.746,.026,brass),(.746,.987,.02,brass),
                          (.985,.991,.019,bronze),(.991,1.025,.02,brass)]:
    pill(col,(.681,vy,z1),(.681,vy,z2),radius)
curve('Cast spout',brass,[(.681,vy,.964),(.595,vy,.964),(.553,vy,.963),(.538,vy,.953),(.537,vy,.942)],.011)
pill(bronze,(.537,vy,.943),(.537,vy,.938),.009)
box('Handle',brass,.639,vy,1.026,.11,.018,.008,.003)
# Arched cabinet and silvered mirror.
mirror=mat('Silvered glass',(.907,.944,.923),.013,1)
def arch(m,x,y,z,wid,h,d):
    rr=wid/2
    outline=[(-rr,0),(rr,0)]+[(rr*cos(pi*i/104),h-rr+rr*sin(pi*i/104)) for i in range(105)]
    n=len(outline)
    vs=[(xx,y+dy,z+dz) for xx in [x-d/2,x+d/2] for dy,dz in outline]
    fs=[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    bevel(mesh('Arched cabinet',vs,fs,m),.002)
arch(oakV,.695,vy,1.117,.566,.906,.122)
arch(strip,.715,vy,1.114,.59,.92,.009)
arch(brass,.625,vy,1.105,.61,.931,.021)
arch(mirror,.612,vy,1.114,.593,.914,.006)
box('Oak ledge',oakH,.651,vy,1.084,.196,.661,.027,.006)
light('Mirror return',(.7,vy,1.553),(.757,vy,1.553),.638,(1,.71,.452),3,.81)

# Hot water cylinder and exposed manifold on the original right wall.
hy=1.947
enamel=mat('Water heater enamel','eeeae4',.22)
box('Mount',trim,.724,hy,1.969,.075,.359,.589,.013)
box('Heater',enamel,.564,hy,1.964,.32,.401,.621,.042)
box('Lower service cover',trim,.563,hy,1.676,.317,.397,.069,.025)
for x in [.48,.598]:
    for i in range(10): box('Slot',ink,x,hy-.077+.017*i,1.641,.067,.004,.002,.0008)
for y,col in [(hy-.074,'b65c42'),(hy+.074,'364e6d')]:
    pill(nick,(.559,y,1.64),(.559,y,1.261),.009)
    for z in [1.591,1.621,1.31]:
        pill(brass,(.559,y,z),(.559,y,z+.019),.016,.0013,'Hex nut',6)
    pill(mat('Supply',col,.5),(.559,y,1.632),(.559,y,1.643),.019)
    curve('Elbow',nick,[(.559,y,1.32),(.559,y,1.25),(.576,y,1.231),(.752,y,1.231)],.01)
    pill(nick,(.732,y,1.231),(.758,y,1.231),.028)
    pill(brass,(.592,y,1.231),(.623,y,1.231),.015,.002,'Valve',6)
    pill(nick,(.607,y,1.231),(.607,y,1.197),.009)
    box('Lever',brass,.607,y,1.196,.058,.008,.007,.001)
for yy,rad,col in [(hy-.201,.065,ink),(hy-.205,.062,trim),(hy-.219,.034,nick),(hy-.223,.031,trim)]:
    pill(col,(.563,yy+.012,1.85),(.563,yy,1.85),rad,.002)
for i in range(26):
    a=.43+4.87*i/25
    rod(ink,(.563+.049*sin(a),hy-.206,1.85-.049*cos(a)),(.563+.055*sin(a),hy-.206,1.85-.055*cos(a)),.0009)
box('Thermostat',ink,.563,hy-.2232,1.872,.002,.001,.012)
pill(emit('Standby',(1,.244,.062),.84),(.563,hy-.199,1.757),(.563,hy-.202,1.757),.004)

engrav=mat("Ceramic black","383534",.38)
nozzle=mat("Grey silicone","938977",.43)
hose=satin("Braid","91826b",.38)
# Exposed thermostatic mixer and handheld rain head on a slide rail.
sy=.577
for z in [.938,1.684]:
    pill(brass,(.755,sy,z),(.738,sy,z),.03,.003)
    pill(brass,(.738,sy,z),(.666,sy,z),.013,.001)
    pill(engrav,(.666,sy,z-.018),(.666,sy,z+.018),.019)
pill(brass,(.666,sy,.91),(.666,sy,1.723),.0115)
for y in [sy-.077,sy+.077]:
    pill(brass,(.755,y,.836),(.738,y,.836),.033,.003)
    pill(brass,(.739,y,.836),(.631,y,.836),.016)
    pill(bronze,(.72,y,.836),(.7,y,.836),.02,.001,'Union',6)
pill(brass,(.637,sy-.149,.836),(.637,sy+.149,.836),.023,.002)
for side in [-1,1]:
    y=sy+side*.103
    pill(engrav,(.637,y-.002,.836),(.637,y+.002,.836),.024)
    pill(brass,(.637,y+.0025*side,.836),(.637,y+.058*side,.836),.024,.002)
    rod(engrav,(.614,y+.006*side,.844),(.614,y+.024*side,.844),.001)
    pill(bronze,(.637,y+.027*side,.854),(.637,y+.027*side,.864),.006)
    for j in range(52):
        a=tau*j/52
        x=.637+.024*cos(a);zz=.836+.024*sin(a)
        rod(brass,(x,y+.031*side,zz),(x,y+.052*side,zz),.00037)
pill(brass,(.637,sy,.814),(.637,sy,.762),.0115)
pill(engrav,(.637,sy,.777),(.637,sy,.796),.014)
pill(brass,(.666,sy,1.394),(.666,sy,1.445),.022,.003)
pill(bronze,(.666,sy,1.443),(.666,sy,1.449),.02)
pill(brass,(.666,sy,1.417),(.666,sy+.074,1.417),.017)
handY=sy+.064
pill(brass,(.662,handY,1.374),(.591,handY,1.588),.0145,.002)
pill(brass,(.653,handY,1.399),(.641,handY,1.435),.023,.002)
pill(engrav,(.664,handY,1.368),(.662,handY,1.383),.014)
pivot=Vector((.579,handY,1.593))
dirn=Vector((-.943,0,-.334)).normalized()
pill(brass,pivot-dirn*.013,pivot+dirn*.012,.056,.006)
pill(engrav,pivot+dirn*.012,pivot+dirn*.014,.051,.001)
for rad,n in [(.008,6),(.019,11),(.031,18),(.043,26)]:
    for j in range(n):
        aa=tau*j/n
        base=pivot + Vector((dirn.z*cos(aa),sin(aa),-dirn.x*cos(aa)))*rad+dirn*.014
        pill(nozzle,base,base+dirn*.0023,.0017,.00038,'Nozzles',10)
curve('Flexible hose',hose,[(.637,sy,.774),(.584,.488,.46),(.533,.508,.281),
          (.518,.585,.241),(.534,.667,.364),(.601,.69,.795),(.656,handY,1.112),(.665,handY,1.385)],.0083)
box('Linear drain',engrav,.202,.56,.001,.11,.47,.002,.00074)
for i in range(24):
    box('Drain rib',nick,.202,.56+(i-11.5)*.019,.002,.106,.016,.002,.00052)

# Slim paper holder.
paper=textured('Paper','dbd4c7','fffdf4',.86,69,534,.00041)
pill(brass,(-X,2.107,.691),(-.742,2.107,.691),.027)
pill(brass,(-.744,2.107,.691),(-.631,2.107,.691),.009)
pill(brass,(-.636,2.11,.691),(-.636,1.945,.691),.009)
pill(paper,(-.636,2.08,.691),(-.636,1.965,.691),.059,.0014,'Tissue')
pill(bronze,(-.636,1.9652,.691),(-.636,1.964,.691),.02,.00029)
pill(brass,(-.636,1.95,.68),(-.636,1.95,.707),.007)
vs=[];fs=[]
for i in range(23):
    t=i/22
    for j in [0,1]:
        vs.append((-.578+.011*t**3+j*.003*t,1.9655+.113*j,.702-.121*t+.004*j*t))
    if i:fs.append((2*i-2,2*i,2*i+1,2*i-1))
mesh('Tissue end',vs,fs,paper,smooth=True)

# Oak shelf with paired brass brackets. Towels drape over a brass rail.
box('Linen shelf',oakH,-.646,1.824,1.533,.214,.884,.027,.004)
for y in [1.477,2.163]:
    box('Bracket',brass,-.75,y,1.458,.012,.024,.137,.002)
    box('Bracket',brass,-.657,y,1.513,.19,.024,.013,.002)
    rod(brass,(-.741,y,1.407),(-.579,y,1.509),.004)
    pill(bronze,(-.746,y,1.444),(-.74,y,1.444),.004,.0006)
for i,f in enumerate([ivory,moss,ivory]):
    ob=box('Bath sheet',f,-.633,2.019+U(-.013,.01),1.583+.072*i,.185,.342,.074,.027)
    ob.rotation_euler.z=U(-.06,.03)
    box('Fold',f,-.549,2.016,1.584+.072*i,.034,.314,.035,.013)
    wire('Rolled hem',f,[[(-.534+U(-.002,.002),1.878+j*.012,1.588+.072*i+.0012*sin(j*.46)) for j in range(24)]],.0017)

for y in [.849,1.541]:
    pill(brass,(-X,y,1.182),(-.737,y,1.182),.031,.002)
    pill(brass,(-.742,y,1.182),(-.645,y,1.182),.01)
pill(brass,(-.65,.802,1.182),(-.65,1.59,1.182),.011)
def terry(y0,length,width,f,phase):
    nx,ny=134,211
    def pt(i,j):
        t=i/nx; k=j/ny
        a=pi*max(0,min(1,(k-.445)/.11))
        f=max(0,(.445-k)/.445,(k-.555)/.445)
        z=1.182+.017*sin(a) - f*(length*(.844 if k<.5 else 1.) +.019*cos(t*6+phase)+.021*t)
        y=y0+(t-.5)*width*(1+.033*f)+.009*f*sin(phase+f*2)
        y+=.0038*f*f*sin(t*17+f*6)
        wave=.013*sin(t*20+phase+f*.7)+.004*cos(t*48-1.55*f)+.0017*sin(t*77+f)
        x=-.65-(.017+.019*f)*cos(a)+wave*(.21+f)+.0025*sin(7*f+phase)
        x+=.003*f*sin(29*t+f*6)+.011*f**4*cos(12*t+phase)+.0016*f*cos(79*t-11*f)
        return (x,y,z)
    vs=[];fs=[]
    for j in range(ny+1):
        for i in range(nx+1):
            vs.append(pt(i,j));k=len(vs)-1
            if i*j:fs.append((k-nx-2,k-nx-1,k,k-1))
    ob=mesh('Draped cotton',vs,fs,f,smooth=True)
    ob.modifiers.new('Loop pile','SOLIDIFY').thickness=.0022
    ob.data.materials.append(ivory)
    bands=[ny-9,ny-8,ny-6]
    for row in bands:
        for i in range(nx):
            ob.data.polygons[row*nx+i].material_index=1
    for i in [0,nx]:
        wire('Edge',f,[[pt(i,j)for j in range(ny+1)]],.0022)
    for j in [0,ny]:
        wire('Hem',f,[[pt(i,j)for i in range(nx+1)]],.0033)
    # Short textile loops, swept over the outer surface along the warp.
    # A single contiguous mesh avoids evaluating tens of thousands of curves.
    import numpy as np
    rng=np.random.default_rng(round(phase*100))
    ii,jj=np.meshgrid(np.arange(0,nx,.86 if width>.25 else 1.21),np.arange(110,ny,.49))
    ii=ii.ravel();jj=jj.ravel()
    ii=np.clip(ii+rng.uniform(-.29,.29,len(ii)),0,nx-1e-5)
    jj=np.clip(jj+rng.uniform(-.18,.18,len(jj)),0,ny-1e-5)
    u=ii.astype('int32');v=jj.astype('int32')
    di=(ii-u)[:,None];dj=(jj-v)[:,None]
    grid=np.array(vs).reshape(ny+1,nx+1,3)
    a=grid[v,u];b=grid[v,u+1];d=grid[v+1,u];e=grid[v+1,u+1]
    pos=(1-dj)*(a*(1-di)+b*di)+dj*(d*(1-di)+e*di)
    def unit(vec):
        return vec/np.linalg.norm(vec,axis=1)[:,None]
    front=unit(np.cross(d-a,b-a))
    down=unit(d-a);across=unit(b-a)
    length0=len(pos)
    rad=rng.uniform(.00032,.00056,(length0,1))
    height0=rng.uniform(.00061,.00162,(length0,1))
    jitter=rng.uniform(-.0008,.0008,(length0,1))
    vtx=[]
    for ang in np.linspace(0,pi,5):
        for pp in [0,tau/3,2*tau/3]:
            vtx.append(pos+down*cos(ang)*(.001+rad*cos(pp))
                       +front*(.00204+sin(ang)*(height0+rad*cos(pp)))
                       +across*(jitter*sin(ang)+rad*sin(pp)))
    vtx=np.stack(vtx,axis=1).astype('float32')
    i0=np.arange(12)[None,:]+np.arange(length0)[:,None]*15
    i1=i0+np.where(i0%3==2,-2,1)
    quads=np.stack([i0,i1,i1+3,i0+3],axis=-1).astype('int32').reshape(-1,4)
    g=bpy.data.meshes.new('Cotton terry')
    g.vertices.add(vtx.size//3);g.vertices.foreach_set('co',vtx.ravel())
    g.loops.add(quads.size);g.loops.foreach_set('vertex_index',quads.ravel())
    g.polygons.add(len(quads));g.polygons.foreach_set('loop_start',4*np.arange(len(quads),dtype='int32'))
    g.materials.append(f);g.materials.append(ivory)
    g.polygons.foreach_set('material_index',np.repeat(np.isin(v,bands),12).astype('int32'))
    g.polygons.foreach_set('use_smooth',np.ones(len(quads),dtype=bool))
    g.update(calc_edges=True)
    s.collection.objects.link(bpy.data.objects.new('Cotton loops',g))
terry(1.074,.615,.338,moss,1.67)
terry(1.397,.542,.206,rust,3.65)

# Vitreous stoneware, amber glass and restrained paper labels.
crock=textured('Satin glaze','b9af96','e7e0ce',.27,78,680,.00011)
inp['Coat Weight'].default_value=.25
shot=textured('Speckle','3e443a','68705a',.32,39,413,.00014)
terra=textured('Earthenware','a6593c','b5704c',.4,23,444,.00056)
soil=textured('Potting soil','221911','4e3b29',.89,165,441,.00097)
glass=mat('Amber apothecary','6b361c',.205)
inp['Coat Weight'].default_value=.76
inp['Coat Roughness'].default_value=.097
inp['Transmission Weight'].default_value=.28
fontdir=Path('C:/Windows/Fonts')
def letters(label,m,pos,size,angle=0,face='arial',stretch=1.):
    d=bpy.data.curves.new('Silkscreen','FONT')
    f=fontdir/(face+'.ttf')
    if f.exists():d.font=bpy.data.fonts.load(str(f),check_existing=True)
    d.body=label;d.size=size;d.space_character=stretch
    d.align_x=d.align_y='CENTER'
    ob=bpy.data.objects.new('Silkscreen',d);s.collection.objects.link(ob)
    ob.location=pos;ob.rotation_euler=(pi/2,0,angle)
    ob.data.materials.append(m)
    return ob
def pump(x,y,z,m,k,angle):
    p=[(0,0),(.026,0),(.029,.001),(.03,.004),(.03,.098),(.029,.104),
       (.026,.109),(.021,.112),(.013,.115),(.012,.126),(0,.126)]
    lathe('Apothecary',m,x,y,z,[(a*k,b*k) for a,b in p],96)
    def band(label,col,r,h1,h2):
        lathe(label,col,x,y,z,[(.028*k,h1*k),(r*k,h1*k),(r*k,h2*k),(.028*k,h2*k)],96)
    band('Label',paper,.0302,.024,.086)
    for h in [.037,.05,.079]:
        band('Keyline',engrav,.03025,h,h+.00054)
    def text(body,h,size,font):
        letters(body,engrav,(x+.0305*k*sin(angle),y-.0305*k*cos(angle),z+h*k),size*k,angle,font)
    text('S A L T',.067,.0064,'times')
    text('BODY WASH',.045,.0038,'arial')
    text('250 ml',.031,.0038,'arial')
    for i in range(4):
        h=.054+.0017*i
        band('Imprint',engrav,.03024,h,h+.00046)
    for h1,h2,r,col in [(.122,.132,.014,engrav),(.132,.139,.013,bronze),(.139,.155,.0055,engrav)]:
        pill(col,(x,y,z+k*h1),(x,y,z+k*h2),r*k,.001)
    dx,dy=-cos(angle)*.039*k,-sin(angle)*.039*k
    handle=box('Pump nozzle',engrav,x+dx*.4,y+dy*.4,z+.157*k,.051*k,.013*k,.008*k,.003)
    handle.rotation_euler.z=angle
    pill(engrav,(x+dx,y+dy,z+.15*k),(x+dx,y+dy,z+.156*k),.004)
def jar(x,y,z,m,h,r):
    lathe('Glazed jar',m,x,y,z,[(0,0),(r-.004,0),(r,.005),(r,h-.004),(r-.003,h),(0,h)],96)
    pill(oakH,(x,y,z+h-.001),(x,y,z+h+.012),r+.0003,.003)

pump(.553,.974,.74,glass,1,-.85)
jar(.659,.962,.74,shot,.064,.041)
jar(.614,1.47,1.098,crock,.067,.036)
lathe('Toothbrush holder',crock,.615,1.051,1.098,[(0,0),(.03,0),(.035,.005),
      (.038,.084),(.037,.086),(.034,.086),(.033,.083),(.031,.01),(0,.01)])
for i,(y,col) in enumerate([(1.035,shot),(1.062,terra)]):
    yy=y+(-1 if i==0 else 1)*.017
    pill(oakH,(.614,y,1.113),(.606,yy,1.29),.0043)
    pill(col,(.612,y,1.154),(.61,y,1.179),.005)
    ob=box('Bamboo brush',oakH,.606,yy,1.288,.006,.011,.029,.002)
    ob.rotation_euler.x=.09 if i==0 else -.09
    for j in range(7):
        box('Bristles',paper,.6,yy,1.278+.0034*j,.01,.0092,.0028,.0008)
# Planters with hanging heart-shaped leaves. Tapered petioles, twisting blades.
foliage=[]
for a,b in [('23321e','5c6f3d'),('3c5026','849154'),('4a552e','96a055'),('273921','59723f')]:
    fol=textured('Pothos',a,b,.351,125,330,.00017)
    inp['Subsurface Weight'].default_value=.124
    inp['Subsurface Scale'].default_value=.0011
    foliage.append(fol)
def planter(x,y,z,k,pot):
    lathe('Planter',pot,x,y,z,[(a*k,b*k)for a,b in [(0,0),(.047,0),(.052,.006),(.062,.095),(.063,.121),(.06,.123),(.055,.122),(.053,.102),(0,.102)]])
    pill(soil,(x,y,z+.101*k),(x,y,z+.113*k),.055*k)
    base=Vector((x,y,z+.11*k))
    for i in range(27):
        angle=i*2.39996;v=Vector((cos(angle),sin(angle),0));up=Vector((0,0,1))
        breadth=Vector((-sin(angle),cos(angle),U(-.5,.5))).normalized()
        height=(.06+i/115)*k
        reach=(.137-.0027*i)*k
        anchor=base+v*reach+up*(height*.67-.06*k)
        anchor.x=min(.665,max(-.695,anchor.x))
        anchor.y=min(2.385,anchor.y)
        p0=base+v*.023*k
        curve('Petiole',foliage[1],[(*p0,1.25),(*((anchor+p0)*.5+up*.023*k),.94),(*anchor,.69)],.0014*k)
        vs,fs,vein=[],[],[]
        size=U(.051,.089)*k
        for j in range(21):
            t=j/20
            mid=anchor+v*t*size*.89+up*(.198*sin(t*pi)+t*(i/35-.58))*size
            mid.x=min(.713,max(-.709,mid.x))
            mid.y=min(2.432,mid.y)
            vein.append((*mid,.9-t*.83))
            width=size*.34*max(.001,sin(pi*t**.677))**.784
            for d in range(9):
                u=d/4-1
                p=mid+width*(breadth*u+up*(.182*abs(u)+.08*sin(17*t)*u*u)-v*.37*u*u*(1-t))
                vs.append(tuple(p))
                if j*d:
                    l0=len(vs)-1;fs.append((l0-10,l0-1,l0,l0-9))
        wire('Midrib',foliage[2],[vein],.00052)
        mesh('Leaf',vs,fs,R.choice(foliage),smooth=True)
planter(-.633,1.516,1.547,1.04,terra)
jar(-.64,1.738,1.547,crock,.106,.049)
planter(.498,2.4,.845,.91,crock)
# Boiler indicator markings and fastening screws.
letters('S T O R A G E',engrav,(.563,hy-.2016,2.091),.012,0,'arial')
letters('15   L',engrav,(.563,hy-.202,2.071),.009,0,'arial')
for x in [.459,.67]:
    pill(nick,(x,hy-.191,1.674),(x,hy-.201,1.674),.004)
    box('Slot',engrav,x,hy-.201,1.674,.005,.0006,.00083)

# False ceiling wash, diffused daylight and ambient bounce.
s.view_settings.exposure=-.875
bg.inputs[0].default_value=(.99,.92,.81,1)
bg.inputs[1].default_value=.835
light('Sky',(.026,2.408,1.593),(-.13,.13,1.08),.5,(.805,.908,1),59,1.22).visible_glossy=False
sunwash=light('Raking light',(.162,2.441,1.846),(-.709,.741,.984),.294,(1,.897,.729),16,.466)
sunwash.visible_glossy=False;sunwash.data.spread=.53
for yy in [.721,1.874]:
    pill(trim,(0,yy,H-.01),(0,yy,H),.057)
    pill(strip,(0,yy,H-.011),(0,yy,H-.004),.042)
    light('Downlight',(0,yy,H-.024),(0,yy,.5),.32,(1,.795,.607),4).visible_glossy=False
light('Entry bounce',(-.31,-.045,1.42),(.176,1.6,.934),.634,(1,.92,.792),4,1.75)
frame((-.184,-.145,1.184),(.147,2.31,1.184),14.4,-.011,7.1,1.94,-.009)

