"""Tileable bark height, pigment and lichens in one RGB material."""
import numpy as np
from PIL import Image
from pathlib import Path
from scipy.ndimage import map_coordinates,gaussian_filter
from scipy.spatial import cKDTree
rng=np.random.default_rng(412)
h=w=1024
y,x=np.indices((h,w),dtype='f')/w
def noise(s,t,u=x,v=y):
    return map_coordinates(rng.normal(size=(t,s)).astype('f'),[v*t,u*s],order=3,mode='grid-wrap')
u=(x+.014*noise(6,3)+.007*noise(13,7)+.0028*noise(43,19)+.0012*noise(117,46)+.00065*noise(283,121))%1
v=(y+.014*noise(7,6)+.005*noise(27,18)+.001*noise(113,57))%1
def layer(fx,fy):
    gx,gy=np.meshgrid(np.arange(fx),np.arange(fy))
    points=np.stack([gx+.5,gy+.5],2).reshape(-1,2)
    points=(points+rng.uniform(-.51,.51,size=points.shape))%[fx,fy]
    d,j=cKDTree(points,boxsize=[fx,fy]).query(np.dstack([u*fx,v*fy]),k=2)
    width=d[...,1]-d[...,0]
    payload=rng.uniform(.74,1.16,size=len(points))
    return width,payload[j[...,0]]
grooves,a=layer(21,4)
fissures,b=layer(54,10)
chipped,c=layer(104,27)
rough=noise(122,33,u,v)
deep=np.exp(-grooves*10)*np.clip(.84+.27*noise(14,6),0,1)
cracks=np.exp(-fissures*14)*np.clip(.73+.42*noise(36,9),0,1)
flakes=np.exp(-chipped*18)
ridges=noise(57,9,u,v)*.067+rough*.035
base=.56+.31*(a-.93)+.19*(b-.94)-.33*deep-.23*cracks-.105*flakes+ridges
micro=noise(360,162,u,v)*.029+noise(760,480,u,v)*.024
mottle=.51+noise(7,7)*.146+noise(33,19)*.093+noise(86,86)*.055+noise(286,214)*.045
lichen=np.clip((mottle-.66)*4,0,1)
height=gaussian_filter(base+micro+lichen*.061,.57,mode='wrap')
pigment=.47+.51*(a-.93)+.32*(b-.94)+micro*2+ridges-.32*deep-.14*cracks-.14*flakes
img=np.stack([height,pigment,mottle],axis=-1)
out=Path(__file__).resolve().parents[1]/'art'/'grove'/'bark.webp'
Image.fromarray(np.clip(img*255,0,255).astype('uint8')).save(out,quality=94,method=6)
print(out.name,out.stat().st_size)