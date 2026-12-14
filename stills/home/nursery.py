"""Front bedroom with a compact study by the window."""
ochre=mat('Ochre','d4a046',.61)
pale=mat('Duck egg','b1bbb6',.5)
green=mat('Juniper','36534c',.41)
terra=mat('Clay','bd6240',.48)
cork=textured('Cork','876341','c59869',.77,53,500,.00092)
# Window desk and oak-lined shelves
box('Desk',edgetop,.734,-.333,.735,1.258,.559,.04,.014)
box('Apron',grain,.734,-.147,.661,1.137,.028,.153,.005)
for i in [-1,1]:
 for j in [-1,1]:
  a=(.734+i*.548,-.322+j*.198,.716);b=(.734+i*.573,-.322+j*.216,.012)
  rod(grain,a,b,.025)
  lathe('Foot',brass,*b,[(0,-.011),(.025,-.011),(.026,.032),(.025,.038),(0,.038)])
box('Slide',grain,.736,-.316,.674,1.13,.512,.082,.008)
for i in [-1,1]:
 x=.737+i*.281
 box('Drawer',cream,x,-.574,.675,.556,.019,.071,.005)
 rod(brass,(x,-.581,.674),(x,-.61,.674),.013)
for x in [.134,.538]:box('Tower',vertical,x,-.231,1.342,.022,.314,1.173,.006)
for z in [.77,1.129,1.501,1.917]:
 box('Oak shelf',edgetop,.336,-.231,z,.391,.312,.027,.004)
shelfbooks(.159,-.349,.785,10);shelfbooks(.186,-.337,1.144,5)
plant(.342,-.243,1.932,.72)
for j,m in enumerate([terra,pale,ochre]):
 box('Wood toy',m,.431,-.248,1.176+j*.065,.09,.096,.065,.01).rotation_euler.z=U(-.34,.34)
for j,m in enumerate([green,pale,cream,ochre,terra]):
 r=.055+j*.024
 pts=[(.336+r*cos(i*pi/80),-.33,1.516+r*sin(i*pi/80)) for i in range(81)]
 wire('Stacking arches',m,[pts],.0128)
# Anglepoise reading lamp
lathe('Lacquer',green,.675,-.226,.756,[(0,0),(.083,0),(.087,.009),(.085,.014),(.054,.027),(.021,.028),(0,.028)])
for dx in [-.013,.013]:
 rod(brass,(.676+dx,-.228,.775),(.616+dx,-.24,1.068),.0063)
 rod(brass,(.616+dx,-.24,1.068),(.902+dx,-.334,1.209),.005)
for pt in [(.614,-.238,1.068),(.903,-.334,1.209),(.674,-.226,.785)]:
 oval('Swivel',green,pt,(.023,.018,.023))
 rod(brass,Vector(pt)+Vector((0,-.024,0)),Vector(pt)+Vector((0,.024,0)),.01)
start=set(bpy.data.objects)
lathe('Enamel',green,0,0,0,[(.105,-.14),(.106,-.137),(.105,-.13),(.058,-.062),(.045,-.036),(.044,-.005),(.042,.003),(.026,.007),(.021,.022),(0,.022)])
lathe('Enamel lining',cream,0,0,0,[(.104,-.14),(.101,-.13),(.05,-.064),(0,-.058)])
oval('Desk light',led,(0,0,-.104),(.049,.049,.036))
o=apart('Task light',start,(.902,-.333,1.193));o.rotation_euler=(.132,-.342,0)
light('Book pool',(.945,-.327,1.048),(.983,-.36,.738),.141,(1,.696,.398),1.65,.117).visible_glossy=False
# A notebook, drawn sailboats, pencil mug and a pair of crayons
for side in [-1,1]:
 box('Sketchbook',terra,.956+side*.09,-.455,.758,.181,.222,.006,.003)
 box('Page',cream,.956+side*.09,-.455,.766,.177,.217,.014,.003)
for i in range(14):
 xx=.955;yy=-.552+i*.015
 wire('Loop',brass,[[(xx+.009*cos(t*tau/28),yy,.768+.011*sin(t*tau/28)) for t in range(29)]],.00078)
for dx,dy,m in [(-.09,-.022,pale),(.084,.021,terra)]:
 pts=[(.956+dx+a,-.453+dy+b,.7732) for a,b in [(-.047,-.005),(.047,-.005),(.03,-.021),(-.025,-.021),(-.005,0),(-.005,.055),(.036,0)]]
 mesh('Little boats',pts,[(0,1,2,3),(4,5,6)],m)
rod(ochre,(1.062,-.538,.779),(1.141,-.413,.779),.0047)
lathe('Stoneware pencil pot',cream,1.227,-.208,.755,[(0,0),(.04,0),(.042,.108),(.041,.111),(.037,.109),(.036,.013),(0,.013)])
for j,m in enumerate([terra,green,pale,ochre,grain,green,terra]):
 tip=Vector((1.227+.048*cos(j*2.4),-.208+.04*sin(j*2.4),U(.898,.952)))
 rod(m,(1.227,-.208,.77),tip,.0044)
 oval('Point',grain,tip,(.0043,.0042,.009))
plant(1.196,-.474,.756,.571)
# Shaped oak chair
start=set(bpy.data.objects)
for i in [-1,1]:
 for j in [-1,1]:rod(grain,(i*.176,j*.165,.019 if (j==-1 and i==1) else .003),(i*.127,j*.137,.424),.022)
 rod(grain,(i*.157,-.14,.405),(i*.172,-.197,.782),.016)
box('Seat rail',edgetop,0,0,.41,.411,.393,.041,.02)
upholstery.pad('Seat cushion',fern,(0,0,.45),(.397,.38,.062),.068,(0,0,0),23,sage,.43)
box('Yoke',grain,0,-.199,.728,.434,.047,.151,.021).rotation_euler.x=.16
apart('Side chair',start,(.881,-.867,0),-.29)
# Thick braided cotton play rug 
lathe('Carpet',cotton,.777,-1.532,0,[(0,.001),(.502,.001),(.51,.008),(.508,.014),(.495,.018),(0,.018)],160)
for j in range(103):
 r=.006+j*.00487
 path=[(.777+r*cos(i*tau/260),-1.532+r*sin(i*tau/260),.017+.00066*sin(i*1.3+j*4)) for i in range(260)]
 wire('Plait',blush if j in [80,81,89,90,93,94,95,99,100] else oat if j%7==0 else cotton,[path],.00267,True)
# Plywood stars, moon and scalloped fabric bunting, at the head of the bed
def wallshape(y,z,outline,mt,depth):
 vs=[(x,y+dy,z+dz) for x in (2.471-depth,2.471) for dy,dz in outline]
 n=len(outline);fs=[list(range(n)),list(range(n,2*n))[::-1]]
 for j in range(n):fs.append((j,(j+1)%n,n+(j+1)%n,n+j))
 ob=mesh('Carved relief',vs,fs,mt)
 bevel(ob,.0022)
phase=.32*pi
moon=[(.211*cos(t),.211*sin(t)) for t in np.linspace(phase,2*pi-phase,111)]
moon+=[(.211*cos(phase)-.173*cos(t),.211*sin(phase)*sin(t)) for t in np.linspace(-pi/2,pi/2,71)]
wallshape(-1.395,1.537,moon,ochre,.026)
for i,(y,z,r) in enumerate([(-.745,1.628,.044),(-.921,1.36,.038),(-1.105,1.681,.056),(-1.678,1.323,.036),(-1.904,1.645,.059),(-2.105,1.476,.038),(-.679,1.269,.027)]):
 wallshape(y,z,[(cos(j*pi/5+.33)*r*(.48 if j%2 else 1),sin(j*pi/5+.33)*r*(.48 if j%2 else 1)) for j in range(10)],brass if i%2 else cream,.012)
def cord(u):return Vector((2.451,-2.283+1.77*u,2.063-.154*sin(pi*u)))
wire('Cord',chest,[[cord(j/88) for j in range(89)]],.0026)
for j in range(9):
 u=(j+.5)/9
 pts=[];faces=[]
 for l in range(16):
  t=l/15;wid=.044*(1-.978*t)
  for a in range(12):
   d=2*a/11-1
   p=cord(u+d*wid)
   p.x-=.01*sin(t*pi)+.008*sin(7*d+t+j)*t+.003
   p.y+=.018*sin(3*j)*t
   p.z-=.163*t
   pts.append(p);v=len(pts)-1
   if a*l:faces.append((v-13,v-1,v,v-12))
 o=mesh('Flag',pts,faces,[blush,oat,fern,cotton,duck][j%5],smooth=True);o.modifiers.new('Fold','SOLIDIFY').thickness=.0019
power(2.474,-2.28,1.184,True)


# A sewn cub. Fibre curves follow the shaped surfaces in the local frame.
def cub():
 start=set(bpy.data.objects)
 honey=(.384,.192,.071)
 fur=weave('Honey mohair',honey,.891,.36)
 ebon=mat('Bead','221914',.219)
 def plush(n,pos,radii,count,rot=(0,0,0)):
  ob=oval(n,fur,pos,radii,rot)
  ob.data.transform(Matrix.Diagonal((*ob.scale,1)));ob.scale=(1,1,1)
  bpy.context.view_layer.update()
  tailor.pile(ob,count if final else count//4,honey,ob.name,True)
  bpy.data.objects['Microfibre / '+ob.name].parent=ob
 plush('Cub tummy',(0,0,.105),(.093,.081,.118),19000)
 oval('Bib',oat,(0,-.042,.111),(.069,.049,.081))
 for i in [-1,1]:
  plush('Paw',(i*.072,-.076,.045),(.053,.071,.054),6800,(.29,0,i*.17))
  oval('Felt',oat,(i*.082,-.132,.056),(.035,.018,.036),(-.17,0,i*.17))
  plush('Arm',(i*.092,-.027,.131),(.038,.042,.079),6600,(-.61,-i*.23,0))
 oval('Scarf',terracotta,(0,0,.195),(.09,.086,.028),(.035,-.12,0))
 oval('Knot',blush,(-.05,-.063,.19),(.031,.031,.024))
 for i in [-1,1]:oval('Wool ribbon',terracotta,(-.051+i*.021,-.081,.147),(.017,.012,.053),(-.24,-i*.43,0))
 head=set(bpy.data.objects)
 plush('Teddy head',(0,0,0),(.109,.093,.098),36000)
 for i in [-1,1]:
  plush('Ear',(i*.083,0,.069),(.044,.026,.044),6500)
  oval('Ear patch',oat,(i*.087,-.015,.072),(.031,.014,.031))
  oval('Eye',ebon,(i*.047,-.083,.007),(.009,.009,.009))
 oval('Muzzle',cotton,(0,-.084,-.026),(.051,.029,.039))
 oval('Nose',ebon,(0,-.111,-.013),(.016,.009,.011))
 rod(black,(0,-.114,-.022),(0,-.114,-.039),.0014)
 wire('Smile',black,[[(i*.002,-.11-.0016*cos(i/5),-.039+.0001*i*i) for i in range(-8,9)]],.0016)
 apart('Tilt',head,(0,-.011,.283),.085).rotation_euler.y=-.128
 apart('Cub',start,(1.803,-1.788,.564),-1.78)
cub()
