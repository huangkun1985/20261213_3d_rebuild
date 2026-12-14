"""New cue groups on the 12-pose/s physical timeline, expressed in metres."""
def prep(i):
 global works,baseParts,heights,staticPos
 originals[2](9 if i in (2,3) else i)
 works=[]
 staticPos={o:o.location.copy() for o,_,_ in add}
 if i in (2,3,9):plumbing(i)

def plumbing(i):
 # Recess service runs in front of the structural wall. Leave the finished tile and cistern datums fixed.
 global backer,sealed,plugs,flood,ground
 backer=mat('Cement fibre',(.235,.235,.219),8)
 sealed=mat('Wet grout',(.168,.162,.135),12)
 waste=mat('Soil branch',(.26,.266,.25))
 plugs=[];ground=[]
 def build(ob,at,vec=(0,0,0),dur=.23,role=''):
  works.append((ob,at,Vector(vec),dur,role,ob.location.copy()))
  return ob
 if i!=9:
  for o,k,j,x,y,z,loc,orig in show:
   if k==4 and x>0:o.location.x=loc.x+.126
   if k==2:o.location.z=loc.z-.137
  for l,r,a,b in [(-.615,.018,-.05,2.5),(.206,.718,-.05,2.5),(.018,.206,-.05,1.815)]:
   ground.append(box('Floor bed',cement,((l+r)/2,(a+b)/2,-.084),(r-l,b-a,.136)))
  build(line(waste,(.11,2.458,-.088),(.11,1.846,-.088),.048),4.25,(0,0,.055))
  build(line(waste,(.11,1.89,-.087),(.11,1.834,-.087),.053),4.25,(0,0,.055))
  for a in range(8):
   build(box('Trench fill',sealed,(.112,2.449-(a+.5)*.07925,-.039),(.188,.07925,.046)),6.50+.052*a,role='fill')
  for y in (2.306,1.492,.764,.067):
   box('Upright',waste,(.636,y,1.253),(.048,.031,2.468))
  for j,col in enumerate([(.52,.156,.044),(.025,.127,.255)]):
   m=mat('Tempered supply',col)
   x=.671+j*.029;z=.185+.059*j
   build(line(m,(x,2.44,z),(x,.495,z),.0135),4.75,(0,0,.047))
   for k,(y,h) in enumerate([(1.873+.148*j,1.23),(1.17+.116*j,.556),(.50+.154*j,.836)]):
    at=5.25 if k==0 else 5.75
    build(line(m,(x,y,z),(x,y,h),.013),at)
    build(line(m,(x,y,h),(.582,y,h),.013),at)
    build(line(waste,(x,y,h-.041),(x,y,h+.009),.018),at)
  for j,(a,b) in enumerate([(1.485,2.49),(-.08,1.484)]):
   build(box('Wet area lining',backer,(.603,(a+b)/2,1.236),(.018,b-a,2.50)),6.875+.375*j,(-.101,0,0),.32,'face')
  build(box('Joint',cement,(.5937,1.484,1.237),(.0005,.078,2.502)),7.625,role='joint')
  if i==3:
   flood=box('Pond test',mat('Reflective water',(.045,.099,.15)),(0,1.14,-.009),(1.151,2.33,.013))
   p=flood.active_material.node_tree.nodes.get('Principled BSDF');p.inputs['Roughness'].default_value=.085;p.inputs['Metallic'].default_value=.65
 for j,col in enumerate([(.42,.082,.03),(.025,.095,.21)]):
  m=mat('Protection cap',col)
  for k,(y,h) in enumerate([(1.873+.148*j,1.23),(1.17+.116*j,.556),(.50+.154*j,.836)]):
   for r,a,b,finish in [(.022,.575,.596,waste),(.0175,.556,.576,m)]:
    plugs.append((line(finish,(a,y,h),(b,y,h),r),k))
def wet(i,t):
 for ob,at,vec,dur,role,pos in works:
  p=sat((t-at)/dur)
  ob.hide_render=t<at;ob.location=pos+vec*(1-smooth(p))
  if role in ('fill','face','joint') and t>=8:
   ob.active_material=seal if t>=(8.0 if role=='fill' else 8.375) else backer
  if role=='joint':
   ob.scale.z=2.502*max(.001,p)
   ob.location.z=2.488-1.251*p
 for ob,k in plugs:
  ob.hide_render=t<(5.25 if k==0 else 5.75) or t>=[31.25,30.75,31.625][k]
 for ob in ground:
  if t>=8:ob.active_material=seal
 if i==3:
  flood.hide_render=not 8.75<=t<9.5
  flood.location.z=-.022+.024*min(smooth((t-8.75)/.19),smooth((9.5-t)/.12))
def seat(o,loc,t,at,v=(0,0,0),duration=.218):
 o.hide_render=t<at
 o.location=loc+Vector(v)*(1-smooth((t-at)/duration))
def animate(i,u,f):
 t=cuts[i-1]+f/12
 shotcam(i,0 if i==9 else u)
 if i in [2,3,9]:
  camera.location.x=-.095
  camera.rotation_euler=(Vector((.064,2.33,1.21))-camera.location).to_track_quat('-Z','Y').to_euler()
 lighttime(i,u)
 phase=u
 if i==3:phase=min(1,max(0,(t-8)/3.94))
 if i==10:phase=0 if t<34.25 else .15 if t<34.75 else .21 if t<35.125 else .4 if t<35.5 else .51 if t<36 else .78 if t<36.75 else 1
 dressing(i,phase)
 if i==1:
  for ob,_,_ in add:
   pos=staticPos[ob];row=round((-pos.y-.0845)/.169)
   at=1+int((29-row)*8/30)*.25
   ob.hide_render=t>=at+.16
   ob.location=pos+Vector((0,0,.038*smooth((t-at)/.16)))
 if i in [2,3,9]:wet(i,t)
 for o,k,j,x,y,z,loc,m in show:
  if i in (2,3):
   if k==25:o.hide_render=False
   if k==4 and x>0:o.location.x=loc.x+.126
   if k==2:o.location.z=loc.z-.137
   if i==3 and k==4 and x<0:o.active_material=seal if t>=8.375 else cement
   if i==3 and k in [6,25] and t<8.375:o.active_material=cement
   continue
  if i==9:
   a=-1;v=(0,0,0)
   if 27<=k<=32:a=30.25;v=(0,-.066,0)
   if 33<=k<=44:a=30.75;v=(-.071,0,0)
   if 45<=k<=47:a=31.625;v=(-.048,0,0)
   if 48<=k<=55:a=31.25;v=(-.054,0,0)
   if 56<=k<=58:a=31.625
   if k in (16,17,19):a=31.625;v=(0,-.048,0)
   if k in (61,62,68,69,70,71):a=32.25;v=(.035,0,0)
   if 63<=k<=67 or 72<=k<=85:a=33;v=(0,0,.026)
   if k in (18,20) or (k==14 and y<2.4):
    if y>2.35:a=31.625;v=(0,-.048,0)
    elif x<0:a=33 if z>1.34 else 32.25 if y>.42 else 32.5
    elif y>2.19:a=30.25;v=(0,-.066,0)
    elif y>1.658:a=31.25;v=(-.054,0,0)
    elif y>.874:a=30.75;v=(-.071,0,0)
    else:a=31.625
    if z>2.44:a=-1
    if x>.25 and .91<y<1.6 and z>1.082:a=33;v=(0,0,.026)
    if x>.18 and 2.16<y<2.35 and z>.836:a=33;v=(0,0,.026)
   if k==24:a=32.5
   if a>=0:seat(o,loc,t,a,v)
  if i==8:
   if k==101:seat(o,loc,t,27.25,(0,-.048,0))
   if k==102:
    panel=min(3,int((x-.2)/.565))
    seat(o,loc,t,27.5+.25*panel,(0,-.134,.032),.198)
   if 103<=k<=107 or 129<=k<=132 or 140<=k<=142:seat(o,loc,t,28.5,(0,0,.022) if k<=107 else (0,-.024,0))
   if 108<=k<=120 and k!=113:seat(o,loc,t,29,(0,-.045,0))
   if k==113 and z>=1.1 and y>-.7:seat(o,loc,t,29,(0,-.045,0))
  if i in [1,4,10,11,12,13]:dress_group(i,t,o,k,j,x,y,z,loc)


def dress_group(i,t,o,k,j,x,y,z,loc):
 a=None;v=(0,0,.032)
 if i==1:
  if k in (13,205):o.hide_render=t>=.5
 if i==4:
  if k in (41,45,48,49,50,51):a=14 if x<.71 else 14.375;v=(0,-.047,0)
  if k in (46,47,42,43,44):a=14.25 if k in (46,47) else 14.625;v=(0,-.048,0)
  if k in (39,40):a=15.625
 if i==4 and k==30 and (.48<x<.56 and -.056<y<0 and 1.15<z<1.2 or 1.18<x<1.29 and -.043<y<0 and 1.095<z<1.15):o.hide_render=True
 if i==4 and k in (30,38,80) and abs(x-.79)<.012 and y>-.065 and 1.14<z<1.30:
  o.hide_render=True
 if i==10:
  if 62<=k<=67:a=34.25
  if 52<=k<=61:a=34.75;v=(0,-.04,0)
  if k in (28,36,37) and z<.83 and x>.02:a=35.125;v=(0,-.045,0)
  if 73<=k<=75 or 87<=k<=90:a=35.5
  if 92<=k<=94 or 136<=k<=139:a=36
  if 95<=k<=98:a=36.26
  if 140<=k<=144:a=36.59
  if k in [76,77,78,79,99,100,101]:a=36.92
  if 81<=k<=86 or k==91:a=37.23
  if k in [68,69,71,72,145,146]:a=37.53
  if k in (30,38,70,80):
   if .035<x<.16 and 1.44<z<1.64 and y<-.08:a=36.26
   if x<.175 and 1.26<z<1.43 and -.53<y<-.09:a=36
   if 1.295<x<1.39 and 1.2<z<1.46 and -.6<y<-.11:a=36.26
   if .42<x<.709 and .858<z<1.11 and -.505<y<-.021:a=36.59
   if .75<x<.835 and -.07<y<-.019 and 1.14<z<1.30:a=36.92
   if .692<x<1.053 and -.39<y<-.222 and .88<z<1.114:a=36.92
   if 1.046<x<1.392 and .862<z<1.16 and -.502<y<-.047:a=37.23
   if 1.18<x<1.29 and -.043<y<0 and 1.095<z<1.15:a=35.5
   if .15<x<.21 and .86<z<1.1 and -.17<y<-.042:a=37.53
   if .48<x<.56 and -.056<y<0 and 1.15<z<1.2:a=36
   if .65<x<1.107 and -.526<y<-.122 and .83<z<.862:a=35.5
  if a!=None and a>=36.26:v=(0,0,.018)
 if i==11:
  if 78<=k<=87 or k>=143:a=38.25
  if 88<=k<=90:a=38.75;v=(0,0,.076)
  if 91<=k<=95 or k in (99,100):a=39.25;v=(0,0,.062)
  if 96<=k<=98:a=39.75
  if 121<=k<=128 or 63<=k<=70:a=40.25;v=(0,0,.016)
  if 133<=k<=139 or k==113 and -.7<y<-.22 and .48<z<1.1:a=40.75;v=(0,0,.022)
 if i==12:
  if 62<=k<=74 or 81<=k<=90:a=42.25
  if 104<=k<=111:a=42.75
  if 134<=k<=141:a=43.25
  if 91<=k<=103:a=43.75;v=(0,0,.065)
  if 112<=k<=133 or k==106 and z>=.74:a=44.25;v=(0,0,.023)
  if 142<=k<=144 or k>=149:a=44.75
 if i==13:
  if 159<=k<=172:a=46.25
  if 119<=k<=127 or 173<=k<=177 or k==30 and y<-.15:a=46.75;v=(-.033,0,0)
  if 128<=k<=136:a=47.25;v=(-.045,0,0)
  if 141<=k<=144 or 187<=k<=189 or k>=211 or k==26 and y<-.5:a=47.75;v=(0,0,.017)
  if 38<=k<=41:a=48.25;v=(0,0,.022)
  if 42<=k<=47 or 113<=k<=118 or 145<=k<=158:a=48.75;v=(.055,0,.012)
  if k==29 and y<-.19:a=48.75 if x<.7 else 46.75
  if 48<=k<=59:a=49.25;v=(0,0,.048)
  if 60<=k<=70:a=49.75
  if 82<=k<=87:a=50.25;v=(0,0,.052)
  if 88<=k<=111 or 137<=k<=140:a=50.75;v=(0,0,.023)
 if a!=None:seat(o,loc,t,a,v)
