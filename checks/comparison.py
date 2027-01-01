"""Side by side release comparison. Run checks/lighting.mjs --full for both versions first."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
root=Path(__file__).resolve().parent
paper='#f7f4ea'
result=Image.new('RGB',(2024,1730),paper)
draw=ImageDraw.Draw(result)
font=lambda size:ImageFont.truetype('msyh.ttc',size)
def title(x,y,text,size,clr):
    draw.text((x,y),text,anchor='lm',font=font(size),fill=clr)
for j,v in enumerate(['v3','v4']):
    left=32+j*988
    title(left,55,('优化前   /   3.0','优化后   /   4.0')[j],36,['#785e4e','#0a594c'][j])
    im=Image.open(root/v/'lakeHD.png')
    result.paste(im.resize((970,546),Image.Resampling.LANCZOS),(left,100))
    ridge=im.crop((1138,214,1858,472)).resize((970,348),Image.Resampling.LANCZOS)
    result.paste(ridge,(left,666))
    brass=Image.open(root/v/'brassHD.png').crop((508,285,1478,636))
    result.paste(brass,(left,1034))
    desk=Image.open(root/v/'deskHD.png').crop((680,486,1650,779))
    result.paste(desk,(left,1405))
result.save(root.parent/'Meridian-Before-After.jpg',quality=95,subsampling=0)
result.resize((920,786),Image.Resampling.LANCZOS).save(root/'small-comparison.jpg',quality=92)
im=Image.open(root/'v4/lakeHD.png')
im.save(root.parent/'Meridian-Lake.jpg',quality=95,subsampling=0)
im=Image.open(root/'learn-stack.png')
im.save(root.parent/'Meridian-Lesson.jpg',quality=95,subsampling=0)