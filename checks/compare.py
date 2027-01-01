"""Use the fixed-camera stills from node checks/building.mjs."""
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
base=Path(__file__).resolve().parent
result=Image.new('RGB',(2168,507),'#101c21')
d=ImageDraw.Draw(result)
title=ImageFont.truetype('msyh.ttc',29)
digits=ImageFont.truetype('georgia.ttf',29)
for j,(index,label,w) in enumerate([(4,'中门','−1.64'),(0,'圆窗','0.00'),(10,'双门','+1.64')]):
    offset=j*724
    frame=Image.open(base/f'clean{index}.jpg')
    frame=frame.crop((0,0,1280,704)).resize((720,396),Image.Resampling.LANCZOS)
    result.paste(frame,(offset,0))
    d.text((offset+32,449),label,font=title,fill='#ffedc3',anchor="lm")
    d.text((offset+685,449),'W  '+w,font=digits,fill='#ebcc93',anchor="rm")
result.save(base.parent/'Meridian-Sections.jpg',quality=95,subsampling=0)