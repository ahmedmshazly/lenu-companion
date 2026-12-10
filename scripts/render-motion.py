"""Original audiovisual identity, generated without stock assets. Requires cairosvg, numpy, pillow, ffmpeg."""
from pathlib import Path
import math, wave, subprocess, io
import numpy as np
from PIL import Image
import cairosvg
M=Path(__file__).resolve().parents[1]/'brand/motion';M.mkdir(exist_ok=True)
W,H,FPS,D=1280,720,30,6
ink='#29282D';warm='#FFF8F2';coral='#E75A3D';peach='#FBE2D7'
paths=['M18 20V91Q18 111 39 111H47','M72 86H130V81Q130 57 103 57Q72 57 72 86V90Q72 113 104 113Q120 113 130 104','M160 112V60M160 80Q160 57 184 57Q207 57 207 81V112','M239 60V90Q239 113 263 113Q286 113 286 90V60M286 90V112']
def clip(x):return max(0,min(1,x))
def ease(x):x=clip(x);return x*x*(3-2*x)
def mix(a,b,x):return a+(b-a)*x
def frame(t):
 q=ease(t/.85);m=ease((t-.75)/.8);slide=ease((t-2.35)/1.05);hold=ease((t-4.15)/.6);x=mix(640,435,slide);y=345+22*(1-m);s=mix(1.55,1.18,slide)*(0.65+.35*m);rot=math.sin(clip((t-.8)/1.8)*math.pi)*-5*(1-slide)
 circles=''.join(f'<ellipse cx="640" cy="345" rx="{r+85*q}" ry="{(r+85*q)*.59}" transform="rotate({angle} 640 345)" fill="none" stroke="#FBE2D7" stroke-width="{th}" opacity="{.7*(1-slide)*(1-hold)}"/>' for r,angle,th in [(170,-28,3),(216,24,2),(270,-8,1)])
 pulse=ease(t/.8);px=640-350+700*pulse;py=345-110*math.sin(pulse*math.pi)
 trail=f'<path d="M290 345 Q640 125 990 345" stroke="#E75A3D" stroke-width="4" opacity="{.9*(1-m)}" stroke-dasharray="{800*pulse} 1000" fill="none" stroke-linecap="round"/><circle cx="{px}" cy="{py}" r="{8+4*math.sin(pulse*math.pi)}" fill="{coral}" opacity="{1-m}"/>'
 a=ease((t-.55)/.65);face=ease((t-1.05)/.55);eyes=ease((t-1.38)/.35);blink=1-.88*math.exp(-((t-2.14)/.075)**2);smile=ease((t-1.65)/.45)
 mask=f'<g opacity="{m}" transform="translate({x} {y}) rotate({rot}) scale({s}) translate(-100 -100)"><path d="M48 62V30Q48 20 58 20H91L75 38H67V62Z" fill="{ink}" opacity="{a}"/><rect x="20" y="59" width="160" height="115" rx="43" fill="{coral}"/><rect x="34" y="74" width="132" height="84" rx="30" fill="{ink}" opacity="{face}"/><g transform="translate(0 {107*(1-blink)}) scale(1 {blink})" opacity="{eyes}" fill="{warm}"><circle cx="72" cy="107" r="8"/><circle cx="128" cy="107" r="8"/></g><path d="M87 129Q100 {129+12*smile} 113 129" fill="none" stroke="{warm}" stroke-width="5" stroke-linecap="round" opacity="{smile}"/></g>'
 letters=''.join(f'<path d="{p}" stroke-dasharray="{L*ease((t-(2.70+i*.20))/.75)} 600"/>' if t<4.3 else f'<path d="{p}"/>' for i,(p,L) in enumerate(zip(paths,[160,240,230,245])))
 word=f'<g transform="translate(560 267) scale(1.27)" stroke="{ink}" stroke-width="14" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="{ease((t-2.65)/.25)}">{letters}</g>'
 label=f'<text x="640" y="523" font-family="Noto Sans, sans-serif" font-size="27" text-anchor="middle" fill="#62575A" opacity="{hold}">Technology on your side.</text><path d="M585 552H695" stroke="{coral}" stroke-width="3" stroke-linecap="round" opacity="{hold}"/>'
 return f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}"><defs><radialGradient id="g"><stop stop-color="#FFFDF9"/><stop offset="1" stop-color="#FFF8F2"/></radialGradient></defs><rect width="1280" height="720" fill="url(#g)"/>{circles}{trail}{mask}{word}{label}</svg>'
sr=48000;n=sr*D;y=np.zeros(n)
def tone(start,duration,freq,amp,decay=4,glide=0):
 t=np.arange(int(duration*sr))/sr;env=np.minimum(1,t/.025)*np.exp(-decay*t)*np.minimum(1,(duration-t)/.06);phase=2*np.pi*(freq*t+.5*glide*t*t);sig=amp*env*(np.sin(phase)+.18*np.sin(2*phase)+.07*np.sin(3*phase));i=int(start*sr);y[i:i+len(sig)]+=sig
# Original three-note sound: D4, A4, D5; soft electronic wake and resolution.
tone(.15,.65,160,.08,3,230);tone(.80,.7,293.665,.13,5);tone(1.40,.5,440,.07,5);tone(2.32,.65,220,.06,4,70);tone(3.37,1.3,440,.15,3);tone(3.77,1.8,587.33,.16,2.9);tone(3.77,1.7,293.665,.065,3)
y*=np.minimum(1,(D-np.arange(n)/sr)/.25);y=np.clip(y,-.9,.9)
with wave.open(str(M/'sonic-identity.wav'),'wb') as f:f.setnchannels(1);f.setsampwidth(2);f.setframerate(sr);f.writeframes((y*32767).astype('<i2').tobytes())
cmd=['ffmpeg','-y','-v','error','-f','rawvideo','-pixel_format','rgb24','-video_size',f'{W}x{H}','-framerate',str(FPS),'-i','pipe:0','-i',str(M/'sonic-identity.wav'),'-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart','-shortest',str(M/'hello-human.mp4')]
p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
for i in range(FPS*D):
 raw=cairosvg.svg2png(bytestring=frame(i/FPS).encode());im=Image.open(io.BytesIO(raw)).convert('RGB');p.stdin.write(im.tobytes());
 if i==FPS*D-1:im.save(M/'poster.png')
p.stdin.close();assert p.wait()==0
subprocess.run(['ffmpeg','-y','-v','error','-i',str(M/'hello-human.mp4'),'-an','-c:v','copy',str(M/'hello-human-silent.mp4')],check=True)
subprocess.run(['ffmpeg','-y','-v','error','-i',str(M/'hello-human.mp4'),'-vf','fps=12,scale=640:-1:flags=lanczos','-loop','0',str(M/'hello-human.gif')],check=True)
print('Motion rendered')
