"""The window seat, reading corner and ironmongery. Units are metres."""
edgeoak=oak('Solid lipping',(0,2),(.816,.92),'oak_veneer_01',7)
topoak=oak('End grain and top',(0,1),(.722,.88),'oak_veneer_01',9)
brass=mat('Satin brass','b6976a',.34,1)
nearblack=mat('Braided cable','211b18',.62)
plate=textured('Ivory thermoset','ddd6c5','fbf8f0',.26,52,385,.00009)
def socket(x,y,z,plug=False):
 box('Switch plate',plate,x,y,z,.013,.087,.087,.0038)
 side=1 if x<1 else -1
 for dy in [-.031,.031]:
  rod(metal,(x+side*.006,y+dy,z),(x+side*.007,y+dy,z),.0025)
  box('Screw slot',dark,x+side*.0071,y+dy,z,.0003,.003,.00042)
 if plug:
  box('Moulded plug',nearblack,x+side*.022,y,z-.005,.032,.049,.048,.009)
  rod(nearblack,(x+side*.022,y,z-.023),(x+side*.022,y,z-.044),.005)
 else:
  for dy in (-.012,.012):
   box('Reveal',seal,x+side*.0068,y+dy,z,.002,.021,.036,.001)
   box('Rocker',plate,x+side*.009,y+dy,z,.007,.0197,.034,.002).rotation_euler.y=.122*side
socket(.007,-2.824,.24,True)
socket(2.373,-2.319,1.194)
socket(2.373,-2.432,1.194)
lampx,lampy=.208,-2.948
def lead(points):
 curve=bpy.data.curves.new('Cable','CURVE');curve.dimensions='3D';curve.bevel_depth=.003;curve.bevel_resolution=3
 p=curve.splines.new('BEZIER');p.bezier_points.add(len(points)-1)
 for b,loc in zip(p.bezier_points,points):
  b.co=loc;b.handle_left_type=b.handle_right_type='AUTO'
 p.resolution_u=10;ob=bpy.data.objects.new('Silk flex',curve);s.collection.objects.link(ob);curve.materials.append(nearblack)
lead([(.029,-2.824,.198),(.043,-2.807,.093),(.068,-2.82,.023),(.06,-2.9,.004),(.05,-3.016,.0035),(.095,-3.038,.01),(.136,-3.012,.014)])
for a in range(3):
 v=Vector((cos(a*2*pi/3),sin(a*2*pi/3),0))
 rod(brass,Vector((lampx,lampy,1.443))+v*.012,Vector((lampx,lampy,1.461))+v*.113,.00145)
for z in [.04,.723,.735,1.281,1.301]:
 lathe('Knurled collar',brass,lampx,lampy,z,[(.01,0),(.017,0),(.017,.003),(.015,.0045),(.009,.0045)])
# Low window seat. Recessed toe-kick and a 17 mm return at the reveals.
def windowseat():
 x=1.207;y=-.237
 box('Inset plinth',ink,x,y,.038,1.072,.306,.076,.003)
 box('Carcase interior',ink,x,-.068,.195,1.127,.022,.298,.002)
 for z in [.082,.344]:
  box('Through grain',topoak,x,y,z,1.148,.363,.025,.003)
  box('Lip',edgeoak,x,-.417,z,1.145,.0065,.024,.002)
 for dx in [-.561,-.091,.561]:
  box('Seat rail',edgeoak,x+dx,y,.213,.022,.353,.241,.002)
 # Unaligned linen-bound photo books
 bookrand=random.Random(340)
 stocks=['d8ccb0','85452c','74745a','29211e','a09173','cabfae','e0ddce','413528','626855']
 paper=textured('Leaves','b7a687','ede1cf',.76,143,650,.00022)
 xx=.667
 for j in range(13):
  w=bookrand.uniform(.014,.034);h=bookrand.uniform(.144,.216)
  if j==5:xx+=.005
  yy=bookrand.uniform(-.393,-.364)
  l=bookrand.uniform(.165,.229)
  m=mat('Cloth cover',bookrand.choice(stocks),.84)
  box('Book block',paper,xx+w*.5,yy+l*.5,.095+h*.5,w-.0025,l-.007,h-.005,.0019)
  box('Cloth spine',m,xx+w*.5,yy,.095+h*.5,w,.007,h,.0031)
  for sx in [xx+.0009,xx+w-.0009]:box('Boards',m,sx,yy+l*.5,.095+h*.5,.0017,l,h,.00063)
  for mark in [.23,.79,.85]:
   box('Hot foil',brass,xx+w*.5,yy-.00353,.095+mark*h,w*.62,.0003,.0016)
  xx+=w+.00125
 # Slatted, inset timber drawer.
 box('Reveal',ink,1.448,-.369,.212,.627,.021,.236,.003)
 for j in range(32):
  box('Tambour',edgeoak,1.145+j*.0196,-.394,.213,.0178,.023,.23,.0064)
 box('Handle',brass,1.449,-.41,.232,.081,.018,.009,.002)
 # Bench cushion with a piped, slightly eased canvas edge.
 oat=upholstery.fabric('Flax seat',(.473,.391,.277),.32,.86,.59)
 welt=upholstery.fabric('Linen piping',(.309,.24,.167),.22,1,.47)
 upholstery.pad('Window bolster',oat,(x,-.237,.395),(1.125,.347,.081),.047,(0,0,0),38,welt,.57)
windowseat()
# Grooved ends, ventilation reveal and under-cabinet light.
for j in range(17):
 box('End return',wood,2.067+.017*j,-1.285,.381,.015,.014,.222,.005)
box('Undercut',ink,2.213,-.799,.265,.235,.894,.029,.003)
box('Bronze edge',brass,2.036,-.8,.49,.004,.96,.003,.001)
glow=mat('Warm opal','f4ddae',.38)
inp['Emission Color'].default_value=(1,.58,.252,1);inp['Emission Strength'].default_value=6
box('Cove',glow,2.216,-.801,.248,.012,.886,.004,.0018)
light('Cove bounce',(2.211,-.8,.242),(2.29,-.8,.02),.034,(1,.585,.235),1.18,.845)


# Bedroom door, veneered leaf with a shallow recessed shadow gap. Rose & escutcheon.
ydoor=-3.21
leaf=oak('Pale oak leaf',(1,2),(.73,.582),'white_oak_veneer',2)
box('Flush oak door',leaf,2.419,ydoor,1.057,.038,.794,2.094,.00235)
for j in [-1,1]:
 y=ydoor+.392*j
 box('Edge band',wood,2.399,y,1.057,.003,.007,2.093,.00072)
 box('Flank',leaf,2.399,y-.035*j,1.057,.003,.061,2.093,.0006)
 box('V groove',ink,2.399,y-.068*j,1.057,.002,.002,2.093,.0006)
def ferrule(n,m,x,y,z,profile):
 ob=lathe(n,m,x,y,z,profile)
 ob.rotation_euler.y=-pi/2
 return ob
satin=mat('Burnished lever','8c7256',.29,1)
oy=-2.897
for z in [.91,1.018]:
 ferrule('Door rose',dark,2.397,oy,z,[(0,0),(.028,0),(.028,.002),(.026,.004),(0,.004)])
 ferrule('Rolled edge',satin,2.394,oy,z,[(0,0),(.027,0),(.027,.004),(.025,.006),(.023,.0065),(0,.0065)])
ferrule('Privacy turn',dark,2.388,oy,.91,[(0,0),(.009,0),(.009,.003),(.008,.004),(0,.004)])
box('Thumbturn',brass,2.382,oy,.91,.009,.023,.005,.002)
ferrule('Lever',satin,2.388,oy,1.018,[(0,0),(.013,0),(.013,.006),(.01,.008),(.009,.042),(.01,.054),(.008,.061),(0,.061)])
rod(satin,(2.337,oy,1.018),(2.337,oy-.126,1.018),.0096)
rod(ink,(2.337,oy-.024,1.018),(2.337,oy-.119,1.018),.0101)
rod(brass,(2.337,oy-.12,1.018),(2.337,oy-.123,1.018),.0102)
# Shadow line and a narrow plaster cornice at the beam.
for x in [.013,2.367]:
 box('Coving',ceiling,x,-2.55,2.774,.026,4.78,.031,.003)
box('Pelmet lip',trim,1.19,-.297,2.319,2.373,.035,.044,.003)
box('Curtain pocket',cream,1.19,-.302,2.369,2.364,.008,.06,.001)
for z in [1.925,2.239]:
 box('Return trim',trim,1.841,-.152,z,.54,.007,.006,.0018)
for k in range(23):
 box('Fin',seal,1.603+.022*k,-.15,2.212,.0026,.008,.067,.0007)
for dz in [1.107,1.69]:
 for i in range(4):
  x=.161+.523*i
  box('Sash hinge',dark,x,-.008,dz,.025,.021,.058,.003)
  for p in [-.017,.017]:rod(satin,(x,-.021,dz+p),(x,-.023,dz+p),.002)
# Grooved sill with brushed-aluminium flashing.
box('Window sill nose',stone,1.18,-.059,.912,2.175,.036,.029,.004)
box('Undersill',trim,1.18,-.026,.891,2.141,.051,.018,.001)
box('Rail',dark,1.18,-.014,.939,2.139,.021,.003,.001)

# Enamel intake panel, sash hinges, condensing unit filler and maker mark.
for x in [1.56,2.205]:
 box('Insulated AC closure',plate,x,-.043,2.086,.018,.138,.391,.002)
for z in [1.939,2.084,2.201]:
 box('Datum',plate,1.843,-.161,z,.507,.003,.0016,.00038)
box('Airflow vane',dark,1.839,-.166,2.214,.011,.006,.077,.002)
box('Inspection sticker',mat('Sea green label','409685',.42),2.143,-.144,1.967,.045,.0018,.048,.001)
for j in range(3):box('Label mark',trim,2.145,-.145,1.953+.006*j,.033-j*.003,.0018,.002)
for x in [1.646,1.683]:
 box('Badge',trim,x,-.165,1.958,.033,.006,.012,.001)
for j in range(9):
 box('Registration',dark,1.631+j*.0033,-.169,1.958,.0016,.001,.006)
for j in range(5):
 box('Vent stop',plate,1.60+.119*j,-.16,2.214,.005,.007,.068,.001)
# Switchboard and lamp dimmer details
for dy in [-.012,.012]:
 for y in [-2.319,-2.432]:box('Indicator',mat('Ochre marker','953922'),2.357,y+dy,1.203,.001,.011,.0024)

# Small fillet and caulk beads along the foot of the two walls.
for x,spans in ((.0145,[(-5.01,-.039)]),(2.365,[(-4.99,-3.65),(-2.765,-2.195),(-1.295,-.015)])):
 for start,end in spans:
  rod(trim,(x,start,.074),(x,end,.074),.0025)
  box('Shoe moulding',trim,x,(start+end)*.5,.006,.009,end-start,.012,.0025)
# Mechanical catch and an inset pull for the book drawer.
for x in [1.411,1.486]:
 rod(brass,(x,-.415,.232),(x,-.397,.232),.002)
