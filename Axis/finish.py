"""Offline assembly of the actual browser frames. Use the project's local original score when present."""
import os,sys,json,hashlib,subprocess as sp
from pathlib import Path
from PIL import Image
base=Path(__file__).resolve().parent
root=base.parent
folder=base/'work'/'scan'
meta=json.loads((folder/'meta.json').read_text('utf-8'))
manifest=json.loads((base/'work'/'time.json').read_text('utf-8'))
assert meta['frames']==len(manifest)==1620
assert meta['source']==hashlib.sha256((root/'Meridian-Axis.html').read_bytes()).hexdigest()
for j in range(1620):
    with Image.open(folder/f'{j:05}.jpg') as im:
        assert im.size==(1920,1080)
        im.verify()
music=root/'Passage'/'post'/'music.m4a'
output=root/'Meridian-Y-Scan.mp4'
args=['ffmpeg','-hide_banner','-v','error','-y','-framerate','30','-start_number','0','-i',str(folder/'%05d.jpg')]
if music.exists():args+=['-i',str(music),'-map','0:v','-map','1:a','-c:a','copy']
else:args+=['-an']
args+=['-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','medium','-threads','7','-crf','16','-movflags','+faststart','-metadata','title=折光天文台 · 沿 Y 扫描',str(output)]
sp.run(args,check=True)
print('encoded',output.name,output.stat().st_size,'audio',music.exists())