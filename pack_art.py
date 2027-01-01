"""Pack release textures. Protect normal, depth and coverage data from chroma subsampling."""
from pathlib import Path
from PIL import Image
import numpy as np
root=Path(__file__).resolve().parent/'art'
release=root/'packed'
release.mkdir(exist_ok=True)
for name,mode in [('range.png',0),('fleck.png',0),('chart.jpg',86),('rug.jpg',89),('sky.webp',91),('oak.jpg',90)]:
    im=Image.open(root/name)
    dest=release/(Path(name).stem+'.webp')
    im.save(dest,lossless=mode==0,quality=mode or 93,method=5)
    if not mode:
        assert Image.open(dest).tobytes()==im.tobytes()
    print(dest.name,dest.stat().st_size)
# Keep 4:4:4 for the tangent-space brush marks.
im=Image.open(root/'metal.jpg')
im=im.resize((768,768),Image.Resampling.LANCZOS)
im.save(release/'metal.jpg',quality=88,subsampling=0,optimize=True)
print('metal.jpg',(release/'metal.jpg').stat().st_size)