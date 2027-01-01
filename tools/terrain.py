"""Build periodic height, direct light and material masks for the ground shader."""
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter
from PIL import Image

N = 1024
rng = np.random.default_rng(850)
z, x = np.indices((N,N),dtype=np.float32)/N

def noise(n,u=x,v=z):
    return map_coordinates(rng.standard_normal((n,n)).astype('f'),[v*n,u*n],order=3,mode='grid-wrap')

def clamp(a):
    return np.clip(a,0,1)

for ice in (False, True):
    u = x+.022*noise(6)+.004*noise(24)
    v = z+.027*noise(5)+.006*noise(31)
    base = noise(6,u,v)
    ridges = sum((1-abs(noise(6*2**i,u,v)))*.49**i for i in range(8))
    corridor = abs(np.sin(2*np.pi*(x+.03*np.sin(12.56637*z))))
    mask=clamp((corridor-.15)*2)
    if ice:
        h = 26 + mask**2 * np.maximum(0,155+95*base+155*ridges)
        h += ridges*10+noise(10)*9
    else:
        dunes = np.sin(2*np.pi*(v*14+u*3)+.54*base)
        h = 19+32*(1-abs(dunes*.5+.5)**.42)+9*noise(9)+2*ridges
        steps = clamp((base+.26*ridges-.24)*2.1)
        h += mask*(steps*(125+21*ridges)+clamp((base+.2*ridges-1.1)*4)*112)
    h=np.clip(h-h.min(),0,760)
    dz,dx=np.gradient(h,4)
    light = (.46-.62*dx+.78*dz)/np.sqrt(1+dx*dx+dz*dz)
    shadow = np.zeros_like(h)
    for d in range(1,245):
        shadow=np.maximum(shadow,np.roll(h,(d,-round(d*.79)),axis=(0,1))-h-2.35*d)
    direct=clamp(light)*np.exp(-gaussian_filter(shadow,.75,mode="wrap")*.4)
    mask=clamp(np.hypot(dx,dz)*.94+noise(220)*.08)
    data=np.stack([h/765,direct,mask],axis=-1)
    name="ice" if ice else "sand"
    Image.fromarray(np.uint8(clamp(data)*255)).save(f"public/{name}.png")

# Seamless cirrus density and a displaced light sample for self-shadowing.
density=sum(noise(4*2**i)*.62**i for i in range(8))
density=clamp((density+.1)*.42)
shadow=clamp(.62+2.4*(density-np.roll(density,(3,-5),axis=(0,1))))
sky=np.stack([density,shadow,clamp(.5+noise(50)*.2)],axis=-1)
Image.fromarray(np.uint8(sky*255)).save('public/cirrus.png')

# Coastal shelves, volcanic calderas and deeply cut ocean islands.
rng = np.random.default_rng(850)
for name in ["aster","tide","rift"]:
    u=x+.025*noise(6)+.003*noise(51)
    v=z+.025*noise(5)+.003*noise(49)
    ridge=sum((1-abs(noise(5*2**j,u,v)))*.52**j for j in range(8))
    mass=noise(4,u,v)
    if name=="rift":
        h=72+38*mass+27*ridge
        for a,b,r in [(.33,.5,.22),(.71,.27,.19),(.69,.84,.12)]:
            d=np.hypot((u-a+.5)%1-.5,(v-b+.5)%1-.5)/r
            h+=np.maximum(0,1.25-d)**2*(454+ridge*86)-660*np.exp(-(d/.23)**2)
    elif name=="tide":
        h=64+np.maximum(0,mass+ridge*.52-.45)**1.45*166+14*ridge
    else:
        h=87+mass*59+ridge*76+23*noise(9,u,v)
    h=np.clip(h,0,750)
    dz,dx=np.gradient(h,4)
    light=clamp((.52-.42*dx+dz)/np.sqrt(1+dx*dx+dz*dz))
    shadow=np.zeros_like(h)
    for d in range(1,168,2):
        shadow=np.maximum(shadow,np.roll(h,(d,-round(d*.42)),axis=(0,1))-h-2.08*d)
    direct=light*np.exp(-gaussian_filter(shadow,.95,mode="wrap")*.18)
    data=np.stack([h/765,direct,clamp(np.hypot(dx,dz)*.72+noise(220)*.06)],axis=-1)
    Image.fromarray(np.uint8(data*255)).save(f"public/{name}.png")
