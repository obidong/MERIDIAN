from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont
import subprocess as sp, json,io,hashlib
root=Path(__file__).resolve().parents[1]
file=root/'Meridian-Y-Scan.mp4'
def ff(*args):
    return sp.check_output(['ffmpeg','-loglevel','error','-xerror','-i',str(file),*args])
info=json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(file)]))
v,a=info['streams']
assert (v['width'],v['height'],v['r_frame_rate'],v['nb_frames'])==(1920,1080,'30/1','1620')
assert float(a['duration'])==float(v['duration'])==54 and a['codec_name']=='aac' and a['channels']==2
data=ff('-an','-vf','scale=192:108:flags=area,format=rgb24','-f','rawvideo','-')
frames=np.frombuffer(data,'uint8').reshape((-1,108,192,3))
assert len(frames)==1620
body=frames[:,15:88,43:184]
d=np.abs(np.diff(body.astype(np.int16),axis=0)).mean((1,2,3))
dark=body.mean((1,2,3))
moved=[round((int(i)+1)/30,2) for i in np.argsort(d)[-10:]]
audio=np.frombuffer(ff('-vn','-ac','2','-ar','48000','-f','f32le','-'),'<f4').reshape((-1,2))
db=float(20*np.log10(np.max(abs(audio))+1e-12))
assert -25<db<0 and np.isfinite(audio).all()
assert min(dark)>9 and len(audio)>=54*48000
def frame(t):
    return Image.open(io.BytesIO(sp.check_output(['ffmpeg','-v','error','-ss',str(t),'-i',str(file),'-frames:v','1','-c:v','png','-f','image2pipe','-']))).convert('RGB')
shot=frame(18.15)
shot.save(root/'Meridian-Y-Scan.jpg',quality=97,subsampling=0)
board=Image.new('RGB',(1440,1080))
for i,t in enumerate([.5,3.5,8.5,14,18,21.5,26,30,34.5,37.1,41.6,51.3]):
    img=frame(t).resize((480,270),Image.Resampling.LANCZOS)
    board.paste(img,(i%3*480,i//3*270))
board.save(root/'Axis'/'preview'/'review.jpg',quality=92)
report={'width':1920,'height':1080,'fps':30,'seconds':54,'decoded_frames':len(frames),'darkest_mean':float(min(dark)),'aac_peak_db':db,'major_changes':moved,'video_sha256':hashlib.sha256(file.read_bytes()).hexdigest()}
print(report)
(root/'Axis'/'release.json').write_text(json.dumps(report,indent=2),'utf8')