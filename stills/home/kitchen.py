"""Canton Road • Galley, viewed from the removed living room partition.
The window is at +Y. +X points back to the front entrance.
Room clear 1.380 by 1.670 m, 855 mm worktop, 560 mm service return.
"""
import bmesh
from math import exp, tan, atan2
tau = pi*2
B=box
L=lathe

def roundpath(m,x,y,z,rad,t=.001,axis='z'):
    def F(a):
        u,v=cos(a)*rad,sin(a)*rad
        return (x+u,y+v,z) if axis=='z' else (x+u,y,z+v) if axis=='y' else (x,y+u,z+v)
    return wire('Turned lip',m,[[F(tau*i/80) for i in range(80)]],t,True)
def sphere(m,x,y,z,a,b,d,n=36):
    obj=L('Turned detail',m,x,y,z,[(a*sin(pi*i/24),-d*cos(pi*i/24)) for i in range(25)],n)
    obj.scale.y=b/a
    return obj
def tube(m,pts,r,name='Bent profile'):
    vec=[Vector(p) for p in pts]
    vec=[vec[0]*2-vec[1]]+vec+[2*vec[-1]-vec[-2]]
    result=[]
    for a,b,d,e in zip(vec,vec[1:],vec[2:],vec[3:]):
        for i in range(16):
            f=i/16
            result.append(tuple(b+.5*f*(d-a+f*(2*a-5*b+4*d-e+f*(3*(b-d)+e-a)))))
    result.append(tuple(vec[-2]))
    return wire(name,m,[result],r)
def border(x,y,width,length,radius):
    pts=[]
    for k,(sx,sy) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
        for j in range(21):
            a=pi*.5*(k+j/20)
            pts.append((x+(width*.5-radius)*sx+cos(a)*radius,y+(length*.5-radius)*sy+sin(a)*radius))
    return pts
def mould(n,m,x,y,profile,r=0):
    vs=[(i,j,h) for dx,dy,fil,h in profile for i,j in border(x,y,dx,dy,fil)]
    fs=[]
    for k in range(len(profile)-1):
        for i in range(84):
            a=k*84+i;b=k*84+(i+1)%84
            fs.append((a,b,b+84,a+84))
    fs.extend([tuple(reversed(range(84))),tuple(range(len(vs)-84,len(vs)))])
    ob=mesh(n,vs,fs,m,smooth=True)
    ob.data.polygons[-1].use_smooth=False
    ob.data.polygons[-2].use_smooth=False
    return bevel(ob,r)
def subtract(a,b):
    ctx=bpy.context.view_layer
    ctx.objects.active=a
    md=a.modifiers.new('Machined opening','BOOLEAN')
    md.operation='DIFFERENCE'
    md.object=b
    bpy.ops.object.modifier_apply(modifier=md.name)
    bpy.data.objects.remove(b,do_unlink=True)
def lightmat(col,power):
    m=mat('Diffusing glass',col,.42)
    inp['Emission Color'].default_value=(*rgb(col),1)
    inp['Emission Strength'].default_value=power
    return m
def glaze(n,a,b,r=.23):
    m=textured(n,a,b,r,6.5,255,.000071)
    inp['Coat Weight'].default_value=.31
    inp['Coat Roughness'].default_value=.245
    return m
def brushed(n,col,rough=.25):
    m=mat(n,col,rough,1)
    inp['Anisotropic'].default_value=.28
    link(ramp(noise(442),(.75*rough,)*3,(rough*1.26,)*3),inp['Roughness'])
    bump(noise(1650),.000029,.24)
    return m

plaster=textured('Lime plaster','d9cfc1','f9f7ef',.74,2.2,392,.00042)
slab=textured('French limestone','bbb1a0','ebe3d0',.51,11,215,.00062)
grout=mat('Almond grout','c5bba9',.82)
quartz=mat('Ivory quartz','f4ecdd',.29)
vein=node('MixRGB');vein.inputs[0].default_value=.54
link(noise(6),vein.inputs[1]);link(noise(367),vein.inputs[2])
link(ramp(vein.outputs[0],'c5b8a8','fffaf1',.19,.70),inp[0]);bump(noise(880),.00025,.34)
inp['Coat Weight'].default_value=.155
lacquer=mat('Sage | satin lacquer','86947f',.391)
bump(noise(272),.00016,.23);inp['Coat Weight'].default_value=.084
lacquer2=mat('Sage | end grain','788974',.413)
brass=brushed('Living brass','d8ab69',.294)
bronze=brushed('Burnished patina','936336',.32)
inox=brushed('Hairline stainless','b2b5b3',.282)
pewter=brushed('Pewter','676766')
al=mat('Bronze casement','2b2b27',.299,.58)
rubber=mat('Insulator','242522',.62)
gap=mat('Joinery reveal','222420',.7)
black=mat('Soft black','20201f',.339)
glass=mat('Black ceramic','121619',.125)
inp['Coat Weight'].default_value=.46
chalk=mat('Warm white lacquer','f5ecdb',.36)
opal=lightmat('ffe4b4',4.)
panel=oak('Fumed oak',(0,2),(.94,.61),'oak_veneer_01',5)
edge=oak('French oak',(1,2),(.83,.69),'oak_veneer_01',2)
butcher=oak('Wild oak',(1,0),(.73,.71),'oak_veneer_01',7)
timber=oak('Sawn oak',(0,1),(1.2,.58),'white_oak_veneer',1)
teak=oak('Spoonwood',(1,2),(2.32,.94),'oak_veneer_01',3)
jasper=glaze('Olive glaze','5e6952','87916b')
milk=glaze('Seladon','ded2b4','fff4d9')
tobacco=glaze('Tenmoku','703b21','9d5228',.19)
emerald=glaze('Forest enamel','243d36','49634d',.143)
china=glaze('Eggshell enamel','e8dcc2','fff6e4',.169)
swatches=[]
for k,col in enumerate(['ebe6d6','ddd9c9','efebdd','ded9c6','eae3d3','f5efdf']):
    m=glaze('Ivory handmade brick %02d'%k,'d1cec0',col,.207)
    bump(noise(48,2),.00268,.32)
    swatches.append(m)

def shell():
    B('Lintel',plaster,.69,.064,2.57,1.38,.128,.44)
    B('Side of window',grout,.036,.064,1.719,.072,.128,1.28)
    B('Sill',grout,.349,.064,.54,.698,.128,1.08)
    B('Stove wall',grout,1.039,.064,1.18,.682,.128,2.36)
    B('Upper',plaster,1.15,-.84,2.82,3.53,1.68,.06)
    B('Partition',plaster,.69,-1.716,1.4,4.3,.092,2.8).visible_camera=False
    for x in [-.05,1.43]:
        B('Service return',grout,x,-.31,1.40,.10,.62,2.80)
        B('Architrave',plaster,x,-1.565,1.387,.10,.21,2.774)
        B('Door header',plaster,x,-1.015,2.436,.1,1.31,.675)
    for i in range(-2,4):
        for j in range(4):
            B('Limestone',slab,.17+i*.44,-.22-j*.44,-.014,.438,.438,.028,.00069)
    for k in range(9):
        for j in range(20):
            if j in range(1,10) and k>0:continue
            tile=B('Stack bond',R.choice(swatches),.0345+j*.069,-.0038+U(-.00039,.00039),
                   .983+.194*k,.06695,.011,.1917,U(.0018,.0031))
            tile.rotation_euler.x=U(-.003,.003)
        for j in range(9):
            for xc in [.0039,1.3761]:
                tile=B('Tile return',R.choice(swatches),xc+U(-.00031,.00031),-.0345-.069*j,
                       .983+.194*k,.011,.0668,.19155,U(.0021,.0031))
                tile.rotation_euler.y=U(-.003,.003)
    for x in [.009,1.371]:
        B('Tile profile',brass,x,-.622,1.66,.012,.007,1.58,.001)
    # Both side door jambs remain outside the wet worktop.
    for sign,x in [(1,0),(-1,1.38)]:
        B('Trim opening',panel,x+sign*.005,-.642,1.06,.034,.040,2.12,.002)
        B('Door stop',panel,x-sign*.054,-.642,1.06,.108,.065,2.12,.002)
        B('Edge quirk',edge,x+sign*.017,-.635,1.06,.012,.026,2.12,.0017)
    B('Entry',plaster,2.38,-.99,1.4,.12,3,2.80)
    B('Return',plaster,1.89,.05,1.4,1,.1,2.80)
    B('Wall',plaster,-.65,-.01,1.38,1.2,.1,2.76)
    B('Service duct',plaster,-.42,-1.00,1.4,.10,2.0,3.0)
    B('Clerestory seal',plaster,1.86,.095,2.718,.97,.07,.178)
    # Narrow casement above the basin, with a deep stone shelf.
    for x in [.080,.684]:
        B('Window reveal',plaster,x,.049,1.71,.025,.141,1.27,.002)
    B('Window sill',quartz,.382,.024,1.088,.642,.236,.026,.002)
    for x in [.106,.661]:
        B('Outer frame',al,x,.061,1.724,.033,.072,1.245,.002)
        B('Inside lip',rubber,x,.022,1.724,.022,.009,1.245,.001)
        xx=x+(.021 if x<.38 else -.021)
        B('Opening light',al,xx,.036,1.729,.028,.076,1.202,.0017)
        B('Glazing rebate',rubber,xx+(.016 if x<.38 else -.016),.03,1.729,.007,.03,1.182,.001)
    for z in [1.12,2.33]:
        B('Outer frame',al,.383,.068,z,.535,.080,.033,.002)
        B('Rail',al,.383,.036,z+(.024 if z<1.9 else -.024),.485,.076,.022,.002)
    B('Latch',al,.634,-.007,1.458,.029,.018,.095,.003)
    rod(al,(.634,-.007,1.47),(.634,-.034,1.47),.009)
    B('Cam handle',al,.633,-.033,1.419,.018,.017,.119,.006)
    for z in [1.29,1.95]:
        B('Hinge',al,.12,.008,z,.036,.018,.093,.002)
        rod(pewter,(.115,-.001,z-.043),(.115,-.001,z+.043),.006)

def joinery():
    B('Kickboard',lacquer2,.69,-.265,.054,1.356,.500,.108,.003)
    B('Carcass',gap,.69,-.539,.453,1.350,.029,.717,.003)
    for x in [.023,1.357]:
        B('Filler',lacquer2,x,-.309,.45,.025,.532,.722,.002)
    def front(x,z,dx,dz):
        B('Sage recessed face',lacquer,x,-.565,z,dx,.023,dz,.0024)
        for xx in (x-dx/2+.020,x+dx/2-.020):
            B('Stile',lacquer,xx,-.58,z,.040,.010,dz,.00165)
        for zz in (z-dz/2+.020,z+dz/2-.020):
            B('Rail',lacquer,x,-.58,zz,dx-.077,.010,.04,.00145)
        y=-.612;zp=z+dz/2-.066
        for xx in (x-.063,x+.063):
            rod(bronze,(xx,-.576,zp),(xx,-.583,zp),.011)
            rod(brass,(xx,-.582,zp),(xx,y,zp),.0052)
        rod(brass,(x-.084,y,zp),(x+.084,y,zp),.0062)
        for xx in [x-.079,x+.079]:roundpath(bronze,xx,y,zp,.0062,.0007,'x')
    for x in [.1975,.525]:
        front(x,.458,.321,.711)
    for x,dx in [(.874,.363),(1.205,.287)]:
        front(x,.697,dx-.005,.232)
        front(x,.339,dx-.005,.472)
    # Three centimetre quartz, routed for an undermount sink.
    work=B('Ivory quartz | eased edge',quartz,.69,-.307,.839,1.365,.598,.032)
    core=mould('Cutout',rubber,.322,-.322,[(.413,.368,.045,.70),(.413,.368,.045,1.15)])
    subtract(work,core);bevel(work,.0023)
    B('Upstand',quartz,.69,-.021,.884,1.358,.023,.058,.002)
    for x in [.018,1.362]:
        B('Upstand',quartz,x,-.307,.884,.018,.579,.058,.0022)
    # Integrated fluted oak wall cabinets, recessed ventilation.
    B('Hood housing',panel,1.04,-.173,2.227,.647,.319,.989,.003)
    for x in [.881,1.202]:
        B('Routed door',panel,x,-.339,2.238,.316,.026,.944,.002)
        for j in range(20):
            B('Solid fluted oak',panel,x-.1501+.0158*j,-.354,2.24,.0145,.016,.937,.0059)
        B('Finger pull',brass,x,-.361,1.777,.310,.023,.012,.0021)
    B('Over-window storage',panel,.382,-.117,2.531,.654,.229,.343,.003)
    for x in [.218,.545]:
        B('Loft door',panel,x,-.241,2.531,.323,.022,.335,.002)
        B('Recessed tab',brass,x,-.256,2.381,.110,.014,.013,.002)
    B('Loft top',panel,.382,-.117,2.741,.658,.249,.088,.0015)
    B('Scribe',panel,.032,-.121,2.567,.045,.241,.442,.001)
    B('Crown',panel,1.04,-.173,2.749,.650,.342,.078,.002)
    B('Stone ledge',butcher,.382,-.118,2.349,.654,.241,.022,.0022)
    # Extractor with black glass touch control, twin mesh filters and LEDs.
    B('Vent',inox,1.039,-.219,1.714,.646,.405,.075,.005)
    B('Extract lip',pewter,1.039,-.413,1.701,.64,.044,.054,.003)
    B('Glass fascia',glass,1.039,-.438,1.706,.637,.009,.047,.002)
    B('Metal band',inox,1.039,-.436,1.68,.638,.009,.007,.001)
    for i in range(5):
        x=1.184+.031*i
        roundpath(inox,x,-.4428,1.704,.0084,.0007,'y')
        rod(pewter,(x,-.4429,1.704),(x,-.445,1.704),.00755)
    rod(opal,(1.144,-.4428,1.704),(1.144,-.444,1.704),.0016)
    for x in [.901,1.175]:
        B('Vent filter',gap,x,-.195,1.673,.266,.29,.012,.004)
        for i in range(40):
            B('Baffle',pewter,x-.126+.00646*i,-.195,1.666,.0037,.282,.0044,.0006)
        for y in [-.059,-.20,-.33]:
            B('Filter strap',inox,x,y,1.663,.257,.005,.003,.0008)
    for x in [.801,1.276]:
        rod(inox,(x,-.378,1.683),(x,-.378,1.663),.028)
        rod(opal,(x,-.378,1.6629),(x,-.378,1.6615),.024)
        light('Under hood',(x,-.378,1.657),(x,-.28,.85),.068,(1.,.708,.425),1.2).visible_glossy=False
    B('Undercabinet strip',opal,1.038,-.043,1.661,.559,.018,.005,.002)
    light('Soft work light',(1.038,-.045,1.653),(1.038,-.184,1.06),.542,(1.,.64,.30),2.9,.024).visible_glossy=False

def wash():
    x,y=.322,-.322
    mould('Drawn stainless bowl',inox,x,y,[(.382,.322,.053,.669),(.425,.378,.045,.822),
        (.425,.378,.045,.824),(.410,.366,.043,.824),(.407,.363,.042,.820),
        (.404,.360,.041,.800),(.399,.357,.042,.714),(.396,.354,.043,.699),
        (.389,.347,.043,.688),(.375,.332,.044,.681),(.353,.312,.043,.677),
        (.339,.296,.042,.676),(.154,.144,.063,.674)])
    for rad,z,m in [(.047,.674,pewter),(.044,.675,inox),(.039,.676,gap),(.0325,.677,inox)]:
        rod(m,(x,y,z),(x,y,z+.0013),rad)
    for k in range(20):
        a=k*tau/20
        rod(gap,(x+.023*cos(a),y+.023*sin(a),.67825),(x+.023*cos(a),y+.023*sin(a),.67895),.003)
    B('Overflow',pewter,x,-.144,.795,.068,.012,.015,.004)
    B('Overflow vent',gap,x,-.151,.794,.060,.002,.008,.0008)
    # Brushed brass single lever mixer, gooseneck arc and aerator.
    y=-.082
    L('Tap base',brass,x,y,.855,[(.028,0),(.028,.004),(.027,.006),(.019,.006),(.018,.008),(.018,.107),(.017,.109),(.015,.109),(.015,.132),(.012,.134)],80)
    for h,wid in [(.009,.018),(.112,.015),(.131,.014)]:
        roundpath(bronze,x,y,.855+h,wid,.0007)
    pts=[(x,y,.97),(x,y,1.086)]
    for k in range(81):
        a=pi*k/80
        pts.append((x,y-.098+.098*cos(a),1.111+.098*sin(a)))
    pts.append((x,y-.196,1.076))
    wire('Gooseneck',brass,[pts],.0117)
    L('Aerator',brass,x,-.278,1.031,[(.012,.0),(.013,.001),(.013,.043),(.012,.046),(.011,.047)])
    roundpath(bronze,x,-.278,1.069,.013,.0008)
    rod(gap,(x,-.278,1.03),(x,-.278,1.032),.010)
    rod(brass,(x,y,.933),(x+.033,y,.933),.019)
    rod(bronze,(x+.033,y,.933),(x+.035,y,.933),.018)
    rod(brass,(x+.035,y,.933),(x+.052,y,.933),.019)
    rod(brass,(x+.044,y,.94),(x+.044,y-.023,1.036),.0043)
    # Amber pump bottle and a sand cast dish.
    x=.164;y=-.080
    L('Soap tray',milk,x,y,.855,[(0,0),(.048,0),(.054,.005),(.053,.010),(.050,.010),(.046,.006),(0,.006)])
    L('Hand wash',tobacco,x,y,.861,[(0,0),(.030,0),(.034,.004),(.034,.108),(.032,.112),(.019,.119),(.013,.123),(.013,.134)])
    rod(black,(x,y,.988),(x,y,1.006),.015)
    rod(pewter,(x,y,1.005),(x,y,1.022),.0045)
    tube(black,[(x,y,1.018),(x,y,1.025),(x+.024,y,1.024),(x+.037,y,1.020)],.0045)
    L('Cream paper label',chalk,x,y,.891,[(.03412,0),(.03412,.055)])
    for i,d in enumerate([.03,.017,.014,.022]):
        B('Label mark',bronze,x,y-.0342,.934-.005*i,d,.0004,.001)


def shoot():
    # Existing skyline, viewed at a different depth from the kitchen window.
    source('../salon/view.py')
    for ob in s.collection.objects:
        if ob.name.startswith('Across the street'):
            ob.location=(4.60,-5.52,.5)
    bg.inputs[0].default_value=(.65,.808,1.,1.)
    bg.inputs[1].default_value=1.785
    light('Daylight',(.378,.157,1.694),(.775,-1.0,.807),.62,(.722,.874,1.),31.,1.17).visible_glossy=False
    light('Sun',(-4.22,6.93,6.),(0,0,0),.047,(1.,.81,.643),13.0,typ='SUN')
    light('Entrance spill',(1.864,-1.124,1.816),(.68,-.372,.99),.813,(1.,.895,.728),11.,1.661).visible_glossy=False
    light('Ceiling canopy',(.705,-1.052,2.701),(.72,-.51,.88),.275,(1.,.744,.50),8.)
    frame((.70,-2.105,1.268),(.689,0.,1.268),11.32,.01,5.6,1.82)


def induction():
    x=.864;y=-.287
    mould('Flush ceramic hob',glass,x,y-.040,[(.351,.425,.019,.855),(.350,.424,.019,.862),(.346,.420,.018,.864)],.0007)
    graphics=mat('Screen printed silver','adaeaa',.3,.29)
    for rad in [.094,.10,.126,.129]:
        roundpath(graphics,x,y,.86406,rad,.00036)
    for k in range(48):
        a=pi*k/24
        rod(graphics,(x+.120*cos(a),y+.120*sin(a),.86406),(x+.124*cos(a),y+.124*sin(a),.86406),.00027)
    for k in range(4):
        t=x-.118+k*.039
        roundpath(graphics,t,-.484,.86409,.0095,.0005)
        rod(graphics,(t-.0043,-.484,.8641),(t+.0043,-.484,.8641),.0005)
        if k%2:rod(graphics,(t,-.4883,.8641),(t,-.4797,.8641),.0005)
    B('LCD',rubber,x+.094,-.485,.86415,.067,.026,.00024,.0001)
    for k in range(3):
        B('Standby',pewter,x+.08+.014*k,-.485,.86438,.008,.0011,.00023)
    # Green enamel cast iron cocotte with cast handles and milled brass button.
    z=.865
    L('Enamel casserole',emerald,x,y,z,[(0,0),(.089,0),(.097,.003),(.101,.006),(.105,.015),(.107,.021),
        (.108,.047),(.111,.089),(.114,.099),(.115,.102),(.115,.105),(.113,.107),(.109,.107),(.106,.104),
        (.100,.024),(.094,.012),(0,.012)],120)
    roundpath(black,x,y,z+.105,.114,.0024)
    L('Domed lid',emerald,x,y,z+.106,[(0,0),(.109,0),(.115,.001),(.116,.005),(.114,.009),(.107,.012),(.097,.016),
            (.078,.021),(.069,.023),(.052,.025),(.022,.026),(.017,.029),(0,.029)],120)
    for rad,h in [(.045,.026),(.066,.023),(.082,.020),(.096,.016),(.108,.012)]:
        roundpath(emerald,x,y,z+.106+h,rad,.0017)
    L('Brass knob',brass,x,y,z+.135,[(0,0),(.013,0),(.013,.002),(.008,.004),(.007,.010),
        (.009,.013),(.017,.016),(.019,.019),(.020,.023),(.019,.026),(.015,.028),(0,.029)])
    for sign in [-1,1]:
        pts=[]
        for dx,dy in [(.106,-.043),(.127,-.044),(.148,-.042),(.155,-.028),(.155,.027),(.148,.042),(.127,.044),(.106,.043)]:
            pts.append((x+sign*dx,y+dy,z+.084+(dx-.106)*.16))
        tube(emerald,pts,.008)
    # Traditional patterned salt spoon rest beside the pot.
    L('Saucer',milk,.607,-.154,.855,[(0,0),(.03,0),(.05,.008),(.055,.018),(.052,.020),(.046,.013),(.028,.004),(0,.004)])
    roundpath(jasper,.607,-.154,.874,.053,.0016)
    for i in range(42):
        a=U(0,tau);r=sqrt(R.random())*.036
        sphere(china,.607+r*cos(a),-.154+r*sin(a),.863+U(0,.005),.005,.004,.003,10)

def kettle():
    x=1.204;y=-.313;z=.855
    red=lightmat('ff7234',1.85)
    L('Electric base',black,x,y,z,[(0,0),(.075,0),(.087,.004),(.091,.008),(.091,.021),(.088,.024),(0,.025)],100)
    roundpath(inox,x,y,z+.018,.091,.0019)
    B('Indicator',red,x,y-.091,z+.010,.013,.0008,.002,.0003)
    L('Cream pour-over',china,x,y,z,[(0,.024),(.080,.024),(.089,.028),(.089,.035),
        (.080,.083),(.067,.163),(.063,.190),(.060,.195),(.058,.196),(.056,.193),(.048,.181),(0,.181)],100)
    roundpath(inox,x,y,z+.033,.089,.0017)
    roundpath(black,x,y,z+.196,.056,.0018)
    L('Kettle lid',china,x,y,z+.197,[(0,0),(.058,0),(.059,.003),(.053,.008),(.038,.014),(.024,.016),(0,.016)])
    L('Walnut finial',butcher,x,y,z+.212,[(0,0),(.011,0),(.011,.003),(.016,.011),(.015,.018),(.012,.019),(0,.020)])
    tube(black,[(x+.05,y,z+.173),(x+.099,y,z+.184),(x+.122,y,z+.162),
                (x+.128,y,z+.11),(x+.116,y,z+.078),(x+.080,y,z+.057)],.013)
    # Curved taper, with dark bore and rolled lip.
    centers=[Vector((x-.063-.075*(1-cos(pi*t))*.5,y-.014-.023*t,z+.055+.124*t)) for t in (k/55 for k in range(56))]
    vs=[];fs=[]
    for i,p in enumerate(centers):
        axis=(centers[min(i+1,55)]-centers[max(i-1,0)]).normalized()
        a=axis.cross(Vector((0,1,0))).normalized();b=axis.cross(a)
        r=.011+.011*(1.-i/55)**2
        for j in range(32):
            vs.append(tuple(p+r*(a*cos(tau*j/32)+b*sin(tau*j/32))))
            if i:
                k=32*i+j;f=32*i+(j+1)%32
                fs.append((k-32,f-32,f,k))
    mesh('Pouring spout',vs,fs,china,smooth=True)
    p=centers[-1]
    roundpath(inox,*p,.0108,.0015)
    rod(black,p,p-Vector((0,0,.004)),.0097)
    # UK switched socket, plug, cable strain relief and cord.
    x0=1.226
    B('Switched socket',chalk,x0,-.019,1.117,.087,.025,.087,.0045)
    B('Socket bezel',chalk,x0,-.031,1.117,.082,.006,.082,.003)
    for d in [-1,1]:
        rod(inox,(x0+d*.032,-.034,1.117),(x0+d*.032,-.035,1.117),.0028)
    B('Rocker',chalk,x0+.024,-.038,1.141,.012,.012,.024,.002).rotation_euler.x=-.12
    B('Switch flag',tobacco,x0+.024,-.045,1.146,.007,.001,.002)
    B('BS 1363 plug',black,x0-.004,-.049,1.115,.047,.035,.048,.007)
    rod(black,(x0-.004,-.054,1.097),(x0-.004,-.054,1.073),.0063)
    tube(black,[(1.222,-.054,1.077),(1.236,-.074,.934),(1.287,-.107,.861),
                  (1.300,-.173,.861),(1.242,-.209,.864),(x,-.228,.866)],.0037)

def rack():
    # Side ledge with stoneware tea, rice and sugar jars. 
    B('Floating ledge',butcher,.097,-.317,1.416,.174,.475,.023,.0027)
    for y in [-.144,-.48]:
        B('Ledger',bronze,.019,y,1.34,.011,.02,.132,.0019)
        B('Flat iron',brass,.084,y,1.400,.131,.02,.008,.0017)
        rod(brass,(.022,y,1.295),(.144,y,1.399),.004)
        rod(pewter,(.024,y,1.328),(.026,y,1.328),.003)
    for i,(y,h,col) in enumerate([(-.174,.128,milk),(-.318,.172,jasper),(-.463,.142,milk)]):
        x=.1;z=1.428
        L('Glazed canister',col,x,y,z,[(0,0),(.040,0),(.050,.004),(.054,.009),(.054,h-.02),
            (.053,h-.014),(.049,h-.008),(.045,h-.007),(.044,h),(0,h)])
        for j in range(3):
            roundpath(col,x,y,z+.019+.005*j,.0538,.0009)
        L('Turned lid',butcher,x,y,z+h,[(0,0),(.045,0),(.05,.002),(.051,.006),(.051,.011),(.049,.014),(0,.014)])
        rod(brass,(x,y,z+h+.014),(x,y,z+h+.024),.006)
        sphere(brass,x,y,z+h+.025,.011,.011,.004)
    # Right hand pot rack.
    rod(bronze,(1.313,-.553,1.436),(1.313,-.129,1.436),.0085)
    for y in [-.531,-.149]:
        rod(brass,(1.366,y,1.436),(1.313,y,1.436),.0072)
        rod(bronze,(1.375,y,1.436),(1.364,y,1.436),.019)
    for k,y in enumerate([-.211,-.342,-.465]):
        x=1.314
        roundpath(brass,x,y,1.428,.018,.0026,'y')
        rod(teak,(x,y,1.412),(x,y,1.235),.0083)
        roundpath(bronze,x,y,1.393,.00835,.001)
        if k==1:
            ob=B('Spatula',teak,x,y,1.205,.009,.065,.099)
            for d in [-1,0,1]:
                subtract(ob,B('Punch',gap,x,y+d*.014,1.202,.03,.0058,.052))
            bevel(ob,.0025)
        else:
            vs=[];fs=[]
            for i in range(21):
                t=.0001+i/20
                for j in range(40):
                    a=tau*j/40
                    vs.append((x+.016*(1.-t*t),y+.032*t*cos(a),1.195+.054*t*sin(a)))
                    if i:
                        f=40*i+j;g=40*i+(j+1)%40
                        fs.append((f,g,g-40,f-40))
            obj=mesh('Walnut spoon',vs,fs,teak,smooth=True)
            obj.modifiers.new('Hand carved','SOLIDIFY').thickness=.0037
            bevel(obj,.0014)
    # Slim cheese board leaning against the splashback.
    board=B('Serving board',panel,.79,-.064,1.011,.180,.018,.313,.007)
    board.rotation_euler.x=-.128
    rod(panel,(.79,-.044,1.157),(.79,-.030,1.258),.017)
    sphere(panel,.79,-.030,1.258,.017,.017,.012)
    roundpath(bronze,.79,-.046,1.25,.006,.0018,'y')
    B('Cutting board',panel,.921,-.088,.988,.188,.031,.264,.014).rotation_euler.x=-.189
    for x in [.869,.970]:
        B('Inlay',butcher,x,-.103,.988,.003,.001,.256,.00037).rotation_euler.x=-.189


def passages():
    # Full-height enamel bifold, retained to make both circulation routes legible.
    champagne=brushed('Satin titanium','c6b28f',.439)
    B('Pocket',gap,-.063,-1.05,1.044,.028,.834,2.094,.001)
    B('Track',chalk,-.015,-1.05,2.075,.069,.868,.05,.0025)
    B('Top channel',champagne,.018,-1.05,2.055,.004,.868,.007,.001)
    for y in [-.642,-1.459]:
        B('Casing',chalk,-.025,y,1.035,.070,.046,2.07,.0024)
        B('Bead',champagne,.0115,y,1.034,.003,.012,2.049,.001)
    for yc in [-.864,-1.241]:
        B('Bifold',chalk,-.030,yc,1.031,.029,.372,2.026,.0028)
        for side in [-1,1]:
            B('Stile',chalk,-.010,yc+.163*side,1.031,.022,.042,2.026,.003)
        for z in [.045,.938,2.015]:
            B('Rail',chalk,-.01,yc,z,.022,.294,.061,.0022)
        for v,h in [(.49,.831),(1.477,1.016)]:
            for j in range(12):
                B('Embossed panel',chalk,-.015,yc+.0238*(j-5.5),v,.013,.0222,h,.0025)
    for z in [.20,.994,1.887]:
        rod(champagne,(-.002,-1.053,z-.053),(-.002,-1.053,z+.053),.006)
        roundpath(bronze,-.002,-1.053,z,.0062,.00096)
    B('Turn lock',champagne,-.003,-.990,.94,.019,.083,.054,.007)
    rod(brass,(.003,-.99,.94),(.027,-.99,.94),.016)
    B('Thumbturn',brass,.029,-.99,.94,.018,.039,.009,.004)
    for z in [1.036,1.194]:
        rod(bronze,(-.004,-1.025,z),(.014,-1.025,z),.012)
        rod(brass,(.002,-1.025,z),(.033,-1.025,z),.007)
    rod(brass,(.033,-1.025,1.024),(.033,-1.025,1.206),.0077)
    B('Front jamb',chalk,.015,-1.478,1.053,.047,.050,2.11,.002)
    B('Kitchen casing',panel,1.372,-1.469,1.054,.038,.063,2.104,.002)
    B('Kitchen jamb',edge,1.419,-1.469,1.054,.078,.063,2.104,.002)
    B('Head',panel,1.369,-1.049,2.087,.030,.901,.044,.0016)
    B('Fold casing',chalk,.010,-1.049,2.103,.031,.901,.042,.0016)
    B('Casement reveal',panel,1.437,-1.049,2.097,.116,.809,.042,.0016)
    B('Jamb rebating',panel,1.447,-.676,1.05,.061,.044,2.1,.002)
    B('Saddle',quartz,1.421,-1.045,.006,.087,.832,.014,.002)
    for sign,x in [(1,.009),(-1,1.371)]:
        B('Skirt',chalk,x,-1.58,.041,.018,.165,.082,.002)
    floor=oak('Plank',(0,1),(.64,.69),'white_oak_veneer',3)
    for i in range(7):
        B('Entry plank',floor,1.510+i*.140,-.818,-.009,.139,1.673,.025,.0009)
    B('Front door frame',panel,1.892,-.029,1.069,.879,.100,2.138,.003)
    B('Front door reveal',gap,1.89,-.082,1.026,.804,.007,2.044,.002)
    B('Solid front door',panel,1.89,-.089,1.026,.795,.042,2.035,.003)
    for x in [1.56,2.22]:
        B('Door detail',bronze,x,-.11,1.035,.003,.003,1.92,.0008)
    rod(brass,(1.89,-.11,1.514),(1.89,-.129,1.514),.015)
    rod(gap,(1.89,-.129,1.514),(1.89,-.13,1.514),.008)
    B('Deadbolt',bronze,1.60,-.120,1.143,.078,.041,.157,.006)
    B('Lock',black,1.60,-.143,1.143,.069,.012,.147,.004)
    rod(brass,(1.6,-.122,1.101),(1.6,-.170,1.101),.018)
    rod(brass,(1.6,-.166,1.101),(1.707,-.166,1.101),.010)
    B('Skirt',chalk,2.305,-.83,.042,.03,1.60,.084,.003)
    # Glimpse of the shallow, wall-hung entry console and mirror.
    B('Shoe cabinet',edge,2.231,-1.295,.4,.178,.657,.728,.005)
    for j in range(3):
        B('Drawer',edge,2.144,-1.295,.172+.233*j,.028,.650,.226,.002)
        B('Pull',brass,2.123,-1.295,.267+.233*j,.017,.127,.012,.002)
    B('Oak shelf',butcher,2.211,-1.295,.773,.216,.679,.030,.005)
    mirror=mat('Silvered mirror','efefea',.025,1.)
    for x,m,r,h in [(2.313,brass,.293,.043),(2.268,mirror,.288,.002)]:
        disk=L('Turned mirror',m,x,-1.27,1.454,[(0,0),(r-.0002,0),(r,.0002),(r,h-.0002),(r-.0002,h),(0,h)],160)
        for face in disk.data.polygons:face.use_smooth=False
        disk.rotation_euler.y=-pi/2
    roundpath(brass,2.267,-1.27,1.454,.292,.0037,'x')
    L('Thrown stoneware',tobacco,2.193,-1.15,.788,[(0,0),(.044,0),(.053,.014),(.059,.069),
        (.052,.12),(.031,.133),(.022,.141),(.022,.183),(.018,.183),(.018,.136),(.04,.105)])
    for i in range(6):
        x,y=2.19,-1.15
        theta=i*2.38
        tube(bronze,[(x,y,.879),(x+.009*cos(theta),y+.007*sin(theta),.97),
            (x+.034*cos(theta),y+.06*sin(theta),1.131),(x+.088*cos(theta),y+.148*sin(theta),1.31+.029*sin(i))],.0014)
        for j in range(5):
            p=sphere(jasper,x+.027*(j+1)*cos(theta)*.66,y+.022*(j+2)*sin(theta),1.13+.039*j+.025*sin(i),.012,.028,.005)
            p.rotation_euler=(U(-.82,.8),U(-.7,.9),U(-2,2))
    # Rocker near the bath entrance.
    B('Switch plate',chalk,.009,-1.577,1.158,.016,.087,.087,.0034)
    B('Switch',chalk,.025,-1.577,1.158,.017,.031,.046,.003).rotation_euler.y=.163
    B('Pilot',bronze,.036,-1.577,1.173,.002,.015,.004,.001)
    for sign in [-1,1]:
        rod(inox,(.017,-1.577+sign*.031,1.158),(.018,-1.577+sign*.031,1.158),.0024)
    # Recessed ceiling fitting.
    rod(chalk,(.69,-1.056,2.79),(.69,-1.056,2.778),.063)
    rod(opal,(.69,-1.056,2.779),(.69,-1.056,2.776),.055)

def diagonal():
    # Strip away the return immediately in front of the lens only.
    bpy.context.view_layer.update()
    for ob in s.collection.objects:
        if ob.type not in ['CURVE','MESH']:continue
        x,y,z=ob.matrix_world @ (sum((Vector(v) for v in ob.bound_box),Vector())/8)
        if (x>1.27 and x<1.6 and y<-1.4 and z>.01):
            ob.hide_render=True
    for x in [-.051,2.382]:
        B('Continued wall',plaster,x,-2.18,1.4,.109,1.13,2.8)
    B('Oak trim',edge,1.423,-1.945,2.097,.123,.99,.042,.001)
    B('Trim return',panel,1.369,-1.945,2.087,.030,.893,.044,.0013)
    B('Lintel',plaster,1.43,-1.934,2.438,.10,.637,.67)
    frame((.510,-2.105,1.291),(.960,-.45,1.291),10.42,.001,5.2,1.75)


def basil():
    soil=textured('Compost','271b12','593b2a',.93,234,240,.003)
    clay=textured('Terracotta','9f5137','d87a4f',.71,27,580,.00059)
    leaf=[]
    for a,b in [('27491e','64883c'),('57762f','93b850'),('285523','85a73f'),('475f20','658532')]:
        m=textured('Basil',a,b,.413,46,470,.00032)
        inp['Subsurface Weight'].default_value=.097
        inp['Subsurface Scale'].default_value=.0029
        leaf.append(m)
    vein=mat('Herb veins','799546',.59)
    x=.526;y=-.036;z=1.101
    L('Herb pot',clay,x,y,z,[(0,0),(.055,0),(.063,.004),(.066,.015),(.065,.02),(.063,.021),(.055,.012),(.044,.012),(.056,.073),(.061,.074),(.061,.092),(.056,.093),(.052,.089),(.052,.069),(.042,.022),(0,.022)])
    rod(soil,(x,y,z+.075),(x,y,z+.086),.052)
    for j in range(14):
        a=2.399*j
        wide=U(.038,.113)
        height=U(.214,.368)-.55*wide
        def stem(t):
            d=(.012+wide*t**1.55)
            return Vector((x+d*cos(a+.28*t),y+d*sin(a+.28*t)*.71-.028*t,z+.083+height*t))
        wire('Basil shoots',leaf[j%4],[[(*stem(i/20),1.0-.69*i/20)for i in range(21)]],.00191)
        for k in range(11):
            p=stem(.18+k*.08)
            angle=a+2.81*k+U(-.33,.31)
            span=U(.042,.078)*(1.-.016*k)
            f=Vector((cos(angle),sin(angle),0.))
            t=Vector((-sin(angle),cos(angle),0.))
            vs=[];fs=[];mid=[]
            tilt=U(-.43,.56)
            for iu in range(10):
                u=iu/9
                spread=.0002+span*.301*sin(pi*u)**.71
                center=p+f*span*u+Vector((0,0,(sin(u*pi*.90)*.34+tilt*u-.221*u*u)*span))
                mid.append(tuple(center))
                for iv in range(7):
                    v=(iv-3)/3
                    vs.append(tuple(center+v*spread*t+Vector((0,0,spread*(.28*abs(v)-.527*v*v+.182*v*sin(u*7+j))))))
                    if iu*iv:
                        kk=len(vs)-1
                        fs.append((kk-8,kk-1,kk,kk-7))
            mesh('Basil leaf',vs,fs,R.choice(leaf),smooth=True)
            wire('Vein',vein,[mid],.000186)
    # Herb scissors and a dark olive oil bottle by the chopping boards.
    oil=glaze('Dark olive bottle','253025','374226',.12)
    L('Olive oil',oil,.615,-.069,.855,[(0,0),(.03,0),(.035,.006),(.035,.137),(.033,.142),
        (.015,.157),(.011,.162),(.011,.197),(.013,.199),(.013,.202),(0,.203)])
    rod(black,(.615,-.069,1.055),(.615,-.069,1.067),.0135)
    L('Label',milk,.615,-.069,.901,[(.03513,.0),(.03513,.049)])
    B('Lot mark',jasper,.615,-.1043,.928,.018,.0004,.023,.0002)

def prep():
    board=mould('Oiled prep board',butcher,.589,-.367,[(.156,.294,.022,.855),(.156,.294,.022,.874)],.003)
    wire('Juice groove',bronze,[[(x,y,.874) for x,y in border(.589,-.367,.137,.274,.022)]],.0007,True)
    lemon=textured('Lemon peel','dca023','f8cd40',.394,65,721,.0022)
    tomato=textured('Campari cherry','8f2011','e44223',.269,17,574,.00016)
    stems=mat('Calyx','59733d',.58)
    fruit=sphere(lemon,.577,-.304,.909,.032,.048,.036)
    fruit.rotation_euler.z=-.51
    sphere(lemon,.554,-.345,.907,.006,.009,.007)
    for x,y,r in [(.561,-.415,.023),(.609,-.377,.026),(.614,-.435,.024),(.585,-.452,.016)]:
        sphere(tomato,x,y,.874+r*.92,r,r,r*.92)
        for k in range(5):
            a=tau*k/5
            sprig=sphere(stems,x+.005*cos(a),y+.005*sin(a),.874+r*1.82,.0072,.0018,.0015,12)
            sprig.rotation_euler.z=a
        rod(stems,(x,y,.874+r*1.83),(x+.002,y+.002,.874+r*1.831+.005),.001)

def towel():
    a=mat('Rinsed linen','efe4ce',.85)
    coords=node('TexCoord').outputs['UV']
    tex,rough,norm=textile('rough_linen',coords)
    link(ramp(tex,'b2a995','f9f4e9',.14,.76),inp[0])
    bump(tex,.00243,.64)
    inp['Sheen Weight'].default_value=.242
    b=textured('Rust ticking stripe','9b4a2d','c76843',.61,328,544,.002)
    path=[(-.595,.463),(-.596,.571),(-.599,.648),(-.600,.720),(-.601,.747),(-.604,.756),
          (-.611,.761),(-.620,.755),(-.624,.742),(-.624,.727),(-.622,.684),
          (-.621,.628),(-.619,.559),(-.619,.476),(-.617,.386),(-.615,.304)]
    def xyz_at(u,v):
        k=min(len(path)-2,int(v*(len(path)-1)))
        t=v*(len(path)-1)-k
        p0,p1=path[k:k+2]
        y=p0[0]*(1.-t)+p1[0]*t
        z=p0[1]*(1.-t)+p1[1]*t
        drop=max(0.,(v-.46)/.54)
        phase=u+.034*cos(8*v-3*u)+.030*sin(5*u+6*v)
        t=.018*exp(-((phase-.141)/.061)**2)+.024*exp(-((phase-.59)/.105)**2)+.013*exp(-((phase-.81)/.054)**2)
        x=.197+(.104+.074*drop)*(u-.5)+.008*sin(7*phase+v*3)*drop-.012*drop
        y-=t*(.09+1.37*drop)+.0035*drop*cos(14*u-2*v)
        z+=.0015*sin(19*u-4*v)+drop*(.031*(u-.57)+.01*sin(7*u+2.5))
        return x,y,z
    nu,nv=90,150
    vs=[xyz_at(i/nu,j/nv)for j in range(nv+1)for i in range(nu+1)]
    fs=[(k,k+1,k+nu+2,k+nu+1)for j in range(nv)for i in range(nu)for k in [j*(nu+1)+i]]
    ob=mesh('Hand towel',vs,fs,a,smooth=True)
    ob.data.materials.append(b)
    for face in ob.data.polygons:
        i,j=face.index%nu,face.index//nu
        if i in (3,7,8,9,81,82,83,87) or j in (143,144,147):
            face.material_index=1
    uv=ob.data.uv_layers.new(name='Huckaback')
    uv.data.foreach_set('uv',[v for f in fs for k in f for v in
        ((k%(nu+1))/nu*.55,(k//(nu+1))/nv*2.44)])
    ob.modifiers.new('Soft cloth','SOLIDIFY').thickness=.0016
    wire('Rolled hem',a,[[xyz_at(t/nu,1.) for t in range(nu+1)]],.0023)

shell()
joinery()
wash()
induction()
kettle()
rack()
passages()
basil()
prep()
towel()
shoot()
diagonal()
