# Builds the hero reel: slow push-ins across real GRIT scenes, cross-faded, seamless loop. Frames piped to ffmpeg.
# Usage: python3 tools/make-hero-reel.py public/media/hero/hero-reel.mp4   (needs Pillow + ffmpeg). Scene order must match data-labels on the hero in index.html.
import subprocess, math, sys
from PIL import Image
import os
M=os.path.join(os.path.dirname(__file__), '..', 'public', 'media') + '/'
scenes=['work/grittech-site.webp','websites-1.webp','mobile-apps-3.webp','ads-video-1.webp','ui-elements-1.webp','ai-automation-1.webp','website-themes-3.webp','mobile-apps-1.webp']
W,H,FPS=1280,720,24
HOLD,FADE=3.6,1.0           # seconds per scene (incl. fade into next)
N=len(scenes); seg=HOLD; total=N*seg; frames=int(total*FPS)
imgs=[Image.open(M+s).convert('RGB') for s in scenes]
# alternate pan directions so the cloth keeps shifting
def frame_of(i,t):  # t in [0, seg+FADE]
    im=imgs[i%N]; iw,ih=im.size
    p=t/(seg+FADE); e=p*p*(3-2*p)*0.6+p*0.4
    z=1.04+0.12*e
    dx=(1 if i%2 else -1)*0.05*(e-0.5); dy=(0.03 if i%3==0 else -0.02)*(e-0.5)
    cw,ch=iw/z, iw/z*H/W
    if ch>ih/z: ch=ih/z; cw=ch*W/H
    cx=iw/2+dx*iw; cy=ih/2+dy*ih
    cx=min(max(cx,cw/2),iw-cw/2); cy=min(max(cy,ch/2),ih-ch/2)
    box=(cx-cw/2,cy-ch/2,cx+cw/2,cy+ch/2)
    return im.resize((W,H),Image.BICUBIC,box=box)
out=sys.argv[1]
ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-',
  '-c:v','libx264','-preset','veryfast','-crf','27','-pix_fmt','yuv420p','-movflags','+faststart','-an',out],stdin=subprocess.PIPE)
for f in range(frames):
    T=f/FPS; i=int(T//seg); t=T-i*seg
    a=frame_of(i,t+FADE)            # current scene (already FADE s in)
    if t>seg-FADE:                  # fade into next scene
        b=frame_of(i+1,t-(seg-FADE)); k=(t-(seg-FADE))/FADE; k=k*k*(3-2*k)
        a=Image.blend(a,b,k)
    ff.stdin.write(a.tobytes())
ff.stdin.close(); ff.wait()
print('done',frames,'frames')
