"""Offline art generator. Creates the original materials and distant mountain panorama."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np, random, math
from scipy.ndimage import map_coordinates, gaussian_filter
from math import cos,sin,pi
out=Path(__file__).resolve().parent/'art'
out.mkdir(exist_ok=True)
rnd=random.Random(54)
gen=np.random.default_rng(114)
r=rnd.uniform
one=rnd.choice
def noise(w,h,X,Y):
    base=gen.normal(size=(h,w)).astype('f')
    return map_coordinates(base,[Y*h,X*w],order=2,mode="grid-wrap")
def to8(a):
    return np.clip(a,0,255).astype(np.uint8)
def grid(w,h):
    Y,X=np.mgrid[0:h,0:w].astype('f')
    return X/w,Y/h
def timber():
    X,Y=grid(1024,1024)
    a=noise(3,6,X,Y); b=noise(6,13,X,Y)
    warp=Y+.038*a+.01*b+.001*noise(16,45,X,Y)
    grain=warp*320+noise(3,23,X,warp)*.8
    rings=1-(.5+.5*np.sin(grain*pi*2))**3
    n=noise(10,210,X,warp)
    heart=noise(4,29,X,warp)
    wh=169+34*rings+18*n+13*heart+10*a+8*b+7*gen.normal(size=X.shape)
    pores=noise(113,490,X,warp)
    wh-=np.maximum(pores-1.,0)*69
    mat=np.dstack([wh,wh*.85-9,wh*.61-12])
    Image.fromarray(to8(mat)).save(out/'oak.jpg',quality=93)
    X,Y=grid(512,512)
    arr=[noise(2**i,2**i,X,Y) for i in range(2,10)]
    ar=np.dstack([130+sum(n*(.79**i)*37 for i,n in enumerate(arr)),135+sum(n*(.93**i)*27 for i,n in enumerate(arr[3:])),gen.uniform(0,255,size=X.shape)])
    Image.fromarray(to8(ar)).save(out/'fleck.png')
def woven():
    n=1536
    i=Image.new('RGB',(n,n),'#832c1b'); d=ImageDraw.Draw(i)
    gold='#d7994c'; light='#f2d797'; blue='#1a494b'; ink='#172932'; red='#aa4224'; dark='#642117'
    def star(x,y,r,points,a,b,f=.48,p=0):
        d.polygon([(x+cos(j*pi/points+p)*(r if j%2==0 else r*f),y+sin(j*pi/points+p)*(r if j%2==0 else r*f)) for j in range(points*2)],a,b,width=max(1,int(r*.02)))
    for z,c in [(6,ink),(20,gold),(26,red),(34,ink),(62,light),(69,red),(80,blue),(199,gold),(208,red),(220,ink),(260,gold),(267,dark),(277,red)]:
        d.rectangle((z,z,n-z,n-z),c)
    for _ in range(4):
        for x in range(30,n-26,24):
            star(x,47,10,4,light,red)
            star(x,240,15,4,gold,red)
        for x in range(140,n-112,80):
            star(x,140,55,4,red,gold,.60)
            star(x,140,30,8,light,ink,.57)
            star(x,140,14,4,dark,gold)
            for y in [106,174]:star(x+40,y,16,4,gold,ink)
        i=i.transpose(Image.Transpose.ROTATE_90)
        d=ImageDraw.Draw(i)
    for x in range(318,1250,68):
        for y in range(318,1250,68):
            star(x,y,31,4,dark,gold,.56)
            star(x,y,16,6,light,red)
            star(x+34,y+34,12,4,blue,gold)
    for x,y in [(282,282),(1254,1254),(282,1254),(1254,282),(768,768)]:
        R=409 if x==768 else 120
        for scale,a,b,k in [(1,ink,light,8),(.95,gold,red,8),(.91,blue,gold,8),(.76,ink,light,16),(.65,red,gold,8),(.45,light,dark,8),(.4,dark,red,16),(.3,gold,red,8),(.2,ink,gold,8)]:
            star(x,y,scale*R,k,a,b,.76)
    X,Y=grid(n,n)
    t=(1.+.12*noise(110,340,X,Y)+.06*noise(43,18,X,Y)+gen.normal(0,.058,(n,n))+.06*np.cos(Y*pi*1150))
    ar=np.array(i).astype('f')*t[:,:,None]
    Image.fromarray(to8(ar)).save(out/'rug.jpg',quality=94)
def celestial():
    n=1024
    i=Image.new('RGB',(n,n),'#ead4ac'); d=ImageDraw.Draw(i)
    ink='#3e423e';gold='#a96538'
    def circle(x,y,w,c,t=1):d.ellipse((x-w,y-w,x+w,y+w),outline=c,width=t)
    for z in (22,30,44):d.rectangle((z,z,1024-z,1024-z),outline=ink,width=2)
    for x,y,R in [(512,512,415),(148,148,85),(876,876,85),(876,148,85),(148,876,85)]:
        for k in [1,.988,.962,.92,.90,.7,.5,.3,.1]:circle(x,y,R*k,ink if k>.9 else gold,2 if k==1 else 1)
        for j in range(360):
            a=j*pi/180
            b= .89 if j%15==0 else .943 if j%5==0 else .968
            d.line((x+cos(a)*R*b,y+sin(a)*R*b,x+cos(a)*R,y+sin(a)*R),ink,1)
            if j%15==0:d.line((x,y,x+cos(a)*R*b,y+sin(a)*R*b),gold)
        for k in range(40 if R>100 else 4):
            a=r(0,2*pi);t=r(.12,.78)*R;u=x+cos(a)*t;v=y+sin(a)*t
            for z in range(6):
                s=u+r(-.11,.11)*R;l=v+r(-.11,.11)*R
                d.line((u,v,s,l),ink,2)
                circle(s,l,r(.005,.011)*R,ink,4);u,v=s,l
    d.text((512,70),'M E R I D I A N    /    A T L A S    N °  0 4',font=ImageFont.truetype('georgia.ttf',21),anchor="mm",fill=ink)
    Image.fromarray(to8(np.array(i)*gen.normal(1,.06,(n,n,1)))).save(out/'chart.jpg',quality=94)
def foliage():
    i=Image.new('RGB',(512,512));d=ImageDraw.Draw(i)
    for k in range(34):
        angle=r(0,2*pi);radius=r(15,187);x=256+radius*cos(angle);y=256+radius*sin(angle)*.76
        for j in range(88):
            a=r(0,2*pi);L=r(0,67);u=x+cos(a)*L;v=y+sin(a)*L;w=r(4,15)
            t=a*.5+r(-2,2);p=cos(t)*w;q=sin(t)*w
            d.polygon([(u-p,v-q),(u+q*.66,v-p*.48),(u+p,v+q),(u-q*.65,v+p*.54)],fill=(int(r(80,255)),int(r(90,255)),255))
    i.save(out/'leaves.png')
def mountain():
    # Independent layers, near to far data baked in straight-alpha RGBA.
    # R = reflected light, G = air path, B = snow cover, A = coverage.
    global rnd,gen
    rnd=random.Random(54);gen=np.random.default_rng(114)
    w,h=6144,768
    X=np.arange(w,dtype='f')[None,:]/w
    col=np.arange(w)
    composite=np.zeros((h,w,4),dtype='f')
    for layer,(scale,path) in enumerate([(1.,.95),(.69,.715),(.47,.48),(.30,.275),(.16,.125)]):
        depth=230
        Z=np.arange(depth,dtype='f')[:,None]/depth
        x,z=np.broadcast_arrays(X,Z)
        profile=noise(16,1,x,z*0)
        ht=.64+.25*profile+.12*noise(41,4,x,z)
        ht+=sum((.108*(.58**j))*(.4-abs(noise(72*2**j,6*2**j,x,z))) for j in range(6))
        phi=(X-.5)*2*pi
        v=.23+.77*(1-np.exp(-((phi+.25)/.33)**2))
        # Softly fit the tallest peaks below the topmost texel.
        height=np.maximum(4.,(ht*v-abs(z-.48)*1.9)*565*scale+20*scale)
        height=height-np.maximum(0,height-567)**2/(height+211)
        height=np.minimum(height,750.)
        dy,dx=np.gradient(height)
        gx=gaussian_filter(dx,(1.3,2.6))
        gy=gaussian_filter(dy,(1.3,2.6))
        light=.32+.24*np.tanh((-gx*.58+gy*.17)*1.34)+.11*np.tanh((gx-dx)*.64+(dy-gy)*.23)
        crag=np.clip((height-218-64*gx+15*dy)/126,0,1)*np.clip(1.25-.069*abs(dx)-.014*abs(dy),0,1)
        crag*=1 if layer==0 else .48 if layer==1 else 0
        pix=np.zeros((h,w,3),dtype='f')
        prev=np.zeros(w,dtype='int32')
        for j in range(depth):
            y0=height[j].astype('i')
            inc=np.maximum(y0-prev,0)
            for k in range(int(inc.max())):
                ids=col[inc>k];yy=h-1-prev[ids]-k
                pix[yy,ids,0]=light[j,ids]
                pix[yy,ids,1]=path
                pix[yy,ids,2]=crag[j,ids]
            prev=np.maximum(y0,prev)
        if layer>=2:
            trees=Image.new('L',(w,h))
            d=ImageDraw.Draw(trees)
            for j in range(4900):
                a=rnd.randrange(w)
                t=int(r(5,11)*(layer-1)**1.75)
                b=h-int(prev[a])+6
                d.polygon([(a-t*.195,b),(a,b-t),(a+t*.195,b)],int(r(.69,1.06)*75))
            t=np.asarray(trees,dtype='f')/255.
            pix[t>0,0]=t[t>0];pix[t>0,1]=path*.93
        # Filter coverage and premultiplied radiance with the same kernel.
        # Out-of-layer samples never contribute a dark color to a silhouette.
        cover=(pix[:,:,1]>0).astype('f')
        blur=.78-.082*layer
        alpha=gaussian_filter(cover,blur,mode=('nearest','wrap'))
        radiance=gaussian_filter(pix,(blur,blur,0),mode=('nearest','wrap','nearest'))
        composite[:,:,:3]=radiance+composite[:,:,:3]*(1-alpha[:,:,None])
        composite[:,:,3]=alpha+composite[:,:,3]*(1-alpha)
    alpha=composite[:,:,3]
    rgb=composite[:,:,:3]/np.maximum(.00001,alpha[:,:,None])
    # Dilation is needed for bilinear filtering and mip levels outside the silhouette.
    first=np.argmax(alpha>.002,axis=0)
    rgb=rgb[np.maximum(first[None,:],np.arange(h)[:,None]),np.arange(w)[None,:]]
    assert np.min(rgb[:,:,1])>.04
    # The three scalar channels are opaque; use an independent data channel for
    # the mask so the browser cannot rescale RGB through premultiplied alpha.
    # R and G carry lit rock and depth, snow is folded into rock light.
    combined=rgb[:,:,0]*.77+rgb[:,:,2]*.39
    Image.fromarray(to8(np.dstack([combined,rgb[:,:,1],alpha])*255)).save(out/'range.png',optimize=True)

def surface_maps():
    global gen
    gen=np.random.default_rng(183)
    def pack(dx,dy,blue,file):
        gx=dx/(dx.std()+1e-6);gy=dy/(dy.std()+1e-6)
        image=Image.fromarray(to8(np.dstack([128+gx*38,128+gy*38,blue])))
        image.save(out/file,quality=92,subsampling=0)
    def grad(f):return tuple((np.roll(f,-1,axis=i)-np.roll(f,1,axis=i))*.5 for i in (1,0))
    X,Y=grid(512,512)
    # Two periodic normal maps. The water spectrum is band-limited to keep
    # glints stable at a grazing angle; the alloy has rolled and polished marks.
    fx=np.fft.fftfreq(512)*512
    kx,ky=np.meshgrid(fx,fx)
    k=np.sqrt(kx**2+ky**2)+.001
    spectrum=np.exp(-1*(3.5/k)**2-(k/68)**2)/k**2.43
    spectrum*=.42+.58*abs(ky)/k
    wave=np.fft.ifft2(np.fft.fft2(gen.normal(size=X.shape))*spectrum).real
    pack(*grad(wave),126+np.tanh(wave/wave.std())*88,'water.jpg')
    X,Y=grid(1024,1024)
    wear=noise(5,5,X,Y)+.6*noise(17,17,X,Y)+.43*noise(52,58,X,Y)+.3*noise(170,128,X,Y)
    grain=noise(16,482,X,Y)+.57*noise(48,761,X,Y)+.21*gen.normal(size=X.shape)
    scratches=Image.new('L',(1024,1024))
    draw=ImageDraw.Draw(scratches)
    for _ in range(1350):
        u=r(0,1024);v=r(0,1024)
        ang=r(-.9,.9)*rnd.random()**2
        l=r(2,86)
        for i in [-1024,0,1024]:
            for j in [-1024,0,1024]:
                draw.line((u+i,v+j,u+i+l*cos(ang),v+j+l*sin(ang)),fill=int(r(21,255)),width=1)
    digs=gaussian_filter(np.asarray(scratches,dtype='f')/90,.65,mode='wrap')
    finish=grain*.16+wear*.15-digs*.7
    pack(*grad(finish),126+wear*23+grain*10+digs*83,'metal.jpg')

if __name__=='__main__':
    timber()
    woven()
    celestial()
    foliage()
    mountain()
    surface_maps()