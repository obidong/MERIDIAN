from pathlib import Path
from PIL import Image,ImageFont,ImageDraw
root=Path(__file__).resolve().parents[1]
folder=root/'checks'/'forest'
txt=ImageFont.truetype('msyh.ttc',27)
W,H=1900,1746
img=Image.new('RGB',(W,H),'#f7f4ed')
d=ImageDraw.Draw(img)
for i,(name,label) in enumerate([('before','优化前　/　4.0'),('after','琥珀林　/　4.1')]):
    x=24+932*i
    d.text((x,38),label,font=txt,fill='#224638' if i else '#775445',anchor='lm')
    for j,view in enumerate(['cut','fork','top','root']):
        src=Image.open(folder/name/(view+'.jpg'))
        if j==0:src=src.crop((0,0,695,304))
        else:src=src.crop((35,64,1245,591))
        img.paste(src.resize((918,400),Image.Resampling.LANCZOS),(x,76+415*j))
img.save(root/'Meridian-Grove-Comparison.jpg',quality=95,subsampling=0)
img.resize((1024,941),Image.Resampling.LANCZOS).save(folder/'comp.jpg',quality=93)
for n in [5,18,24]:
    im=Image.open(folder/'film'/f'{n}.jpg')
    assert im.width==1920
    if n==5:im.save(root/'Meridian-Grove.jpg',quality=95,subsampling=0)