from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np,math
out=Path(__file__).resolve().parents[1]/'checks'/'forest'
pan=Image.new('RGB',(1440,1090),'#e6e7e2')
for j in range(3):
    a=np.load(out/f'mesh{j}.npz')
    pos,norm,F=[a[k] for k in ('verts','normals','triangles')]
    for i,(ang,center,scale,W,H) in enumerate([(-.2,3.48,79,480,610),(1.1,1.76,217,480,480)]):
        img=Image.new('RGB',(W*2,H*2),'#e6e7e2')
        d=ImageDraw.Draw(img)
        u=np.array([math.cos(ang),0,math.sin(ang)])
        v=np.array([-math.sin(ang),0,math.cos(ang)])
        p=np.stack([pos@u,center-pos[:,1]],1)*scale*2+np.array([W,H])
        lum=np.clip(.51+.42*(norm@(u*-.79+v*.38+[0,.52,0])),.12,.95)
        lum=lum[F].mean(1)
        col=(lum[:,None]*[250,225,207]).astype('i').tolist()
        polys=p[F].reshape((-1,6)).tolist()
        for k in np.argsort((pos@v)[F].mean(1)):
            d.polygon(polys[k],tuple(col[k]))
        pan.paste(img.resize((W,H),Image.Resampling.LANCZOS),(j*480,i*610))
pan.save(out/'clay.jpg',quality=96)