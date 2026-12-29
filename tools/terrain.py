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
