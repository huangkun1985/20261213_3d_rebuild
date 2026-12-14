"""Elastic foundation response of the cushions, solved on two orthogonal grids.
Approximate contact from settled geometry, then advect all touching surfaces together."""
import bpy, numpy as np
dx=.005
width=288
length=512
origin=-2.90
def ramp(v):
    t=np.clip(v,0,1)
    return t*t*(3-2*t)
def points(g):
    q=np.empty(3*len(g.vertices),dtype=np.float32)
    g.vertices.foreach_get('co',q)
    return q.reshape(-1,3)
def indices(x,y):
    return np.clip(x/dx,0,width-1.0001),np.clip((y-origin)/dx,0,length-1.0001)
def solve(loads):
    # Pressure exerted by loose furnishings is spread by foam shear.
    # (k - T laplace + D biharmonic) * w = q, softening limited for large compression.
    f=np.zeros((width,length))
    for x,y,weight,force in loads:
        a,b=indices(x,y)
        np.add.at(f,(np.rint(a).astype(int),np.rint(b).astype(int)),force*weight/(max(.001,weight.sum())*dx**2))
    k2=(np.fft.fftfreq(width,dx)[:,None]**2+np.fft.fftfreq(length,dx)[None,:]**2)*(2*np.pi)**2
    disp=np.fft.ifft2(np.fft.fft2(f)/(12200+41*k2+.018*k2*k2)).real
    disp=.031*np.tanh(disp/.031)
    print('Foam peak mm',round(1000*disp.max(),3),flush=True)
    def field(x,y):
        a,b=indices(x,y)
        i=a.astype(int); j=b.astype(int); a-=i; b-=j
        return ((1-b)*((1-a)*disp[i,j]+a*disp[i+1,j])+b*((1-a)*disp[i,j+1]+a*disp[i+1,j+1]))
    return field

def slipcover(c,name):
    # Upholstery ease. Taper the gathers from seam pinches into the crown.
    x,y,z=c.T
    back='Back' in name
    left='1' in name
    u=y+(2.028 if left else 1.192)
    v=(.883-z) if back else (.835-x)
    near=np.maximum(0,v)
    face=ramp((x-.245)/.09 if back else (z-.319)/.08)
    d=np.zeros(len(c))
    rng=np.random.default_rng((7 if left else 42)+(15 if back else 0))
    for j in range(10 if back else 6):
        anchor=rng.uniform(-.41,.41)
        skew=rng.uniform(-.64,.64)
        length=rng.uniform(.045,.171)
        width=rng.uniform(.005,.013)+near*.056
        power=rng.uniform(.0025,.0075)
        a=(u-anchor+v*skew+.0025*np.sin(v*49+j))/width
        d+=power*(np.exp(-a*a)-.39*np.exp(-.92*(a-1.59)**2))*np.exp(-(v/length)**2)
    if back:
        z-=ramp((z-.69)/.175)*(.006+.007*np.sin(14*u+left*4.4)+.003*np.sin(31*u+left))
        x-=face*(d+.005*np.sin(8*y+14*z+left*1.7)+.003*np.sin(32*y+23*z))
    else:
        x+=ramp((x-.707)/.118)*(.003*np.sin(22*u+left+13*z)+.002*np.sin(43*u-16*z))
        z-=face*(d*.64+.0023*np.sin(24*u+9*x+left))*ramp((x-.58)/.15)

def apply():
    seat=[];back=[]
    for name,mass in [('linen',.92),('forest',1.),('clay',.76),('throw',.27)]:
        ob=bpy.data.objects.get('Settled / '+name)
        if not ob:continue
        x,y,z=points(ob.data).T
        seat.append((x,y,np.exp(-((z-.423)/.021)**2)*ramp((.87-x)/.069)*ramp((y+2.481)/.06),mass*9.81))
        if name not in ('throw','clay'):
            back.append((z,y,np.exp(-((x-(.384-.205*(z-.642)))/.022)**2),mass*4.7))
    vertical=solve(seat); rear=solve(back)
    def deform(c):
        if ob.name.startswith(('GEO-Sofa Back','GEO-Sofa Seat')):slipcover(c,ob.name)
        x,y,z=c.T
        v=vertical(x,y)*ramp((z-.242)/.17)*(1-.58*ramp((z-.47)/.36))
        d=rear(z,y)*ramp((x-.177)/.166)*(1-ramp((x-.44)/.275))
        if ob.name in ('Settled / clay','GEO-Sofa clay piping'):
            # Art-directed curl on the unfilled projecting tip, beyond the rounded seat front.
            free=ramp((x-.801)/.073)*ramp((.53-z)/.098)
            z-=.031*free
            x-=.009*free
        x-=d
        z-=v
    for ob in list(bpy.context.scene.objects):
        if not ob.name.startswith(('Settled / ','GEO-Sofa ')): continue
        if ob.type=='MESH':
            q=points(ob.data)
            deform(q)
            ob.data.vertices.foreach_set('co',q.ravel())
            ob.data.update()
        if ob.type=='CURVE':
            for spline in ob.data.splines:
                q=np.empty(4*len(spline.points),dtype='f')
                spline.points.foreach_get('co',q)
                deform(q.reshape(-1,4)[:,:3])
                spline.points.foreach_set('co',q)
    bpy.context.view_layer.update()
