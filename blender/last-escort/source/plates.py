"""Rasterize the subtitle and title glyphs. Prepare a tileable turbulence field."""
import json,sys
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import zoom, gaussian_filter

def legend(folder,plan):
    atlas=Image.new('L',(2048,2048))
    ink=ImageDraw.Draw(atlas)
    font='/System/Library/Fonts/'
    sub=ImageFont.truetype(font+'Hiragino Sans GB.ttc',62,index=1)
    for i,c in enumerate(plan['cues']):
        ink.text((1024,i*134+67),c['zh'],fill=255,anchor='mm',font=sub)
    def track(value,y,face,gap):
        widths=[face.getlength(c)+gap for c in value]
        x=1024-(sum(widths)-gap)/2
        for c,w in zip(value,widths):
            ink.text((x,y),c,fill=255,anchor='lm',font=face)
            x+=w
    track('LAST ESCORT',1490,ImageFont.truetype(font+'Avenir Next Condensed.ttc',207,index=2),43)
    track('最后的护航',1695,ImageFont.truetype(font+'Hiragino Sans GB.ttc',75,index=1),66)
    alpha=np.asarray(atlas)
    np.stack((alpha,gaussian_filter(alpha,4)),axis=2).tofile(folder/'text')
    lines=[f"if(f>={c['in']}&&f<{c['out']}) line={i};" for i,c in enumerate(plan['cues'])]
    (folder/'cues').write_text('\n'.join(lines))

def turbulence(folder):
    rng=np.random.default_rng(2709)
    def field(size):
        return zoom(rng.normal(size=(size,size)).astype('f'),1024/size,order=3,grid_mode=True,mode='grid-wrap')
    raw=rng.random((1024,1024))
    fbm=sum(field(8<<i)*(.585**i) for i in range(8))
    wrinkled=sum(abs(field(16<<i))*(.67**i) for i in range(7))
    dx,dy=np.gradient(gaussian_filter(fbm,5,mode='wrap'))
    np.clip(255*np.stack((raw,.5+fbm*.167,wrinkled*.234,.5+7*(dx-dy)),axis=2),0,255).astype('u1').tofile(folder/'noise')

if __name__=='__main__':
    folder=Path(sys.argv[1])
    legend(folder,json.load(open('film.json')))
    turbulence(folder)
