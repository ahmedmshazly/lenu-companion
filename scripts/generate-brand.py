from pathlib import Path
import json, shutil, textwrap
R=Path(__file__).resolve().parents[1]
def w(p,s):
 p=R/p;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(textwrap.dedent(s).lstrip(),encoding='utf-8')
def j(p,x):w(p,json.dumps(x,indent=2,ensure_ascii=False)+'\n')
import cairosvg, math, numpy as np, wave, subprocess, io
from PIL import Image,ImageDraw,ImageFont
B=R/'brand'; ink='#29282D'; coral='#E75A3D'; warm='#FFF8F2'; peach='#FBE2D7'; action='#B43622'; muted='#62575A'
# New geometry: balanced silhouette, folded antenna, signature corner, optically aligned visor.
def svg(body,view='0 0 200 200',title='Lenu Companion'):
 return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view}" role="img" aria-label="{title}"><title>{title}</title>{body}</svg>'
def mascot(mode='welcome',dark=False,mono=False):
 shell=warm if dark and mono else ink if mono else coral; face=ink if not mono else ('#29282D' if dark else warm); light=warm if not mono else shell; antenna=warm if dark else ink
 eyes={'welcome':f'<circle cx="72" cy="107" r="8"/><circle cx="128" cy="107" r="8"/>','focus':'<rect x="65" y="96" width="14" height="22" rx="7"/><rect x="121" y="96" width="14" height="22" rx="7"/>','delight':'<path d="M60 109Q72 93 84 109M116 109Q128 93 140 109" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>','blink':'<path d="M62 106Q72 113 82 106M118 106Q128 113 138 106" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>'}[mode]
 mouth='M92 133H108' if mode=='focus' else 'M87 129Q100 141 113 129'
 # True transparent knockout monochrome, no background rectangle.
 if mono:
  return f'<path d="M48 62V30Q48 20 58 20H91L75 38H67V62Z" fill="{shell}"/><path fill-rule="evenodd" d="M63 59H137Q180 59 180 102V131Q180 174 137 174H63Q20 174 20 131V102Q20 59 63 59ZM64 74H136Q166 74 166 104V128Q166 158 136 158H64Q34 158 34 128V104Q34 74 64 74Z" fill="{shell}"/><g fill="{shell}" color="{shell}">{eyes}</g><path d="{mouth}" stroke="{shell}" stroke-width="5" stroke-linecap="round" fill="none"/>'
 return f'<path d="M48 62V30Q48 20 58 20H91L75 38H67V62Z" fill="{antenna}"/><rect x="20" y="59" width="160" height="115" rx="43" fill="{shell}"/><rect x="34" y="74" width="132" height="84" rx="30" fill="{face}"/><g fill="{light}" color="{light}">{eyes}</g><path d="{mouth}" stroke="{light}" stroke-width="5" stroke-linecap="round" fill="none"/>'
wordpaths=['M18 20V91Q18 111 39 111H47','M72 86H130V81Q130 57 103 57Q72 57 72 86V90Q72 113 104 113Q120 113 130 104','M160 112V60M160 80Q160 57 184 57Q207 57 207 81V112','M239 60V90Q239 113 263 113Q286 113 286 90V60M286 90V112']
def word(color=ink,attrs=''):
 return f'<g fill="none" stroke="{color}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" {attrs}>'+''.join(f'<path d="{p}"/>' for p in wordpaths)+'</g>'
def render(path,body,view='0 0 200 200',width=512,png=True):
 p=R/path;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(svg(body,view),encoding='utf-8');
 if png:cairosvg.svg2png(url=str(p),write_to=str(p.with_suffix('.png')),output_width=width)
for variant,dark,mono in [('primary',False,False),('reverse',True,False),('mono-dark',False,True),('mono-light',True,True)]:
 color=warm if dark else ink
 m=mascot(dark=dark,mono=mono)
 render(f'brand/logos/symbol-{variant}.svg',m)
 render(f'brand/logos/wordmark-{variant}.svg',word(color),'0 0 310 135',800)
 render(f'brand/logos/combination-{variant}.svg',f'<g transform="translate(0 0) scale(.8)">{m}</g><g transform="translate(161 10) scale(.98)">{word(color)}</g>','0 0 475 160',1000)
 render(f'brand/logos/stacked-{variant}.svg',f'<g transform="translate(72 0) scale(.84)">{m}</g><g transform="translate(35 167) scale(.78)">{word(color)}</g>','0 0 310 285',700)
for mode in ['welcome','focus','delight','blink']:render(f'brand/mascot/{mode}.svg',mascot(mode))
render('brand/logos/lettermark.svg',f'<path d="M55 34V127Q55 153 84 153H129" fill="none" stroke="{ink}" stroke-width="24" stroke-linecap="round"/><path d="M108 34H145L128 53H108Z" fill="{coral}"/>')
render('brand/logos/emblem.svg',f'<circle cx="100" cy="100" r="92" fill="none" stroke="{ink}" stroke-width="3"/><g transform="translate(22 12) scale(.78)">{mascot()}</g><path d="M57 164H143" stroke="{coral}" stroke-width="5" stroke-linecap="round"/>')
render('brand/logos/abstract-mark.svg',f'<path d="M34 45H115L99 66H55V120Q55 141 79 141H165V163H79Q34 163 34 120Z" fill="{ink}"/><path d="M116 76H165V120H116Q96 120 96 99Q96 76 116 76Z" fill="{coral}"/>')
render('brand/logos/bilingual-editable.svg',f'<g transform="translate(0 0) scale(.8)">{mascot()}</g><g transform="translate(160 0) scale(.85)">{word()}</g><text x="415" y="150" text-anchor="end" font-family="Noto Sans Arabic,Arial,sans-serif" font-size="45" font-weight="700" fill="{ink}">لينو</text>','0 0 445 175',900)
render('brand/logos/app-icon.svg',f'<rect width="200" height="200" rx="45" fill="{ink}"/><g transform="translate(12 6) scale(.88)">{mascot(dark=True)}</g>')
# visual pattern, web art, service illustrations
render('brand/graphics/pattern.svg',f'<rect width="240" height="240" fill="{peach}"/><defs><pattern id="p" width="80" height="80" patternUnits="userSpaceOnUse"><path d="M12 12H39L29 25H23V54Q23 66 35 66H64" fill="none" stroke="{coral}" stroke-width="4" stroke-linecap="round" opacity=".45"/><circle cx="62" cy="18" r="4" fill="{ink}" opacity=".15"/></pattern></defs><rect width="240" height="240" fill="url(#p)"/>','0 0 240 240')
for name,body in {'web':'<rect x="30" y="47" width="140" height="104" rx="14"/><path d="M30 72H170M52 60H55M64 60H67M52 93H108M52 112H140M52 130H120"/>','systems':'<rect x="28" y="32" width="65" height="55" rx="12"/><rect x="107" y="113" width="65" height="55" rx="12"/><path d="M93 60H138V113M62 87V140H107"/>','data':'<path d="M31 34V166H170M58 135V103H82V135M95 135V74H119V135M132 135V49H156V135"/>','automation':'<path d="M56 53H136L119 36M144 147H64L81 164M136 53L153 70M64 147L47 130M153 70V106M47 130V94"/><circle cx="100" cy="100" r="21"/>'}.items():render(f'brand/graphics/{name}.svg',f'<rect width="200" height="200" rx="34" fill="{peach}"/><g fill="none" stroke="{action}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round">{body}</g>')
for app in ['portal','marketing']:
 dest=R/f'apps/{app}/public/brand';dest.mkdir(parents=True,exist_ok=True)
 for a,b in [('logos/combination-primary.svg','logo.svg'),('logos/app-icon.svg','icon.svg'),('mascot/welcome.svg','hero-mascot.svg')]:shutil.copy(B/a,dest/b)
 for f in (B/'graphics').glob('*.svg'):shutil.copy(f,dest/f.name)
j('brand/tokens.json',{'color':{'ink':ink,'warm':warm,'coral':coral,'action':action,'peach':peach,'muted':muted,'line':'#E5D8D2'},'typography':{'latin':'Noto Sans, Arial, sans-serif','arabic':'Noto Sans Arabic, Tahoma, Arial, sans-serif','wordmark':'custom SVG strokes'},'space':[4,8,12,16,24,32,48,64,96],'radius':[8,12,16,24,32],'motion':{'fast':140,'standard':220,'expressive':420,'ease':'cubic-bezier(.2,.8,.2,1)'}})
# actual social media assets with PIL, use local fonts for artwork (font files not redistributed).
fonts=Path('/usr/share/fonts/truetype/noto');freg=fonts/'NotoSans-Regular.ttf';fbold=fonts/'NotoSans-Bold.ttf';far=fonts/'NotoSansArabic-Regular.ttf';fabr=fonts/'NotoSansArabic-Bold.ttf'
def F(n,b=False,ar=False):return ImageFont.truetype(str((fabr if b else far) if ar else (fbold if b else freg)),n)
def paste(im,p,x,y,ww):
 asset=Image.open(p).convert('RGBA');asset.thumbnail((ww,ww*3));im.alpha_composite(asset,(int(x),int(y)))
def social(name,W,H,lang,headline,sub,dark=False):
 im=Image.new('RGBA',(W,H),ink if dark else warm);d=ImageDraw.Draw(im);ar=lang=='ar'; fg=warm if dark else ink; sec='#FBE2D7' if dark else muted; m=int(W*.075)
 d.rounded_rectangle((m,int(H*.36),W-m,int(H*.86)),radius=int(W*.07),fill='#F4B8A4' if dark else peach)
 for i in range(4):
  x=int(W*.13+i*W*.11);d.arc((x,int(H*.42),x+int(W*.52),int(H*.84)),200,350,fill='#FFF8F2',width=max(1,W//300))
 logo=B/'logos'/('combination-reverse.png' if dark else 'combination-primary.png');paste(im,logo,m,int(H*.035),int(min(W*.28,H*.28)));paste(im,B/'mascot/delight.png',int(W*.36),int(H*.45),int(W*.32))
 x=W-m if ar else m;anchor='ra' if ar else 'la';direction='rtl' if ar else 'ltr'
 d.text((x,int(H*.19)),headline,font=F(int(min(W*.057,H*.086)),True,ar),fill=fg,anchor=anchor,direction=direction)
 d.text((x,int(H*.29)),sub,font=F(int(min(W*.026,H*.04)),False,ar),fill=sec,anchor=anchor,direction=direction)
 d.text((m,int(H*.91)), 'lenu.me',font=F(int(W*.032),True),fill=fg);d.text((W-m,int(H*.91)),'LENU / COMPANION',font=F(int(W*.018),True),fill=sec,anchor='ra')
 p=B/'marketing'/name;p.parent.mkdir(exist_ok=True);im.convert('RGB').save(p,quality=94)
for lang in ['ar','en']:
 for typ,W,H in [('post',1080,1350),('story',1080,1920),('square',1080,1080),('cover',1640,924),('og',1200,630)]:
  social(f'{typ}-{lang}.png',W,H,lang,'التقنية في صفّك.' if lang=='ar' else 'Technology on your side.','مواقع · أنظمة · بيانات · أتمتة' if lang=='ar' else 'Websites · Systems · Data · Automation',typ in ['story','cover'])
for i,(h,s) in enumerate([('Less work. More clarity.','Make everyday operations easier.'),('See the next step.','Turn scattered data into practical insight.'),('Built around your business.','Start with a problem, not a technology.')]):social(f'campaign-{i+1}.png',1080,1350,'en',h,s,i==1)
# contact sheet
board=Image.new('RGB',(1500,1080),warm);d=ImageDraw.Draw(board);d.text((65,42),'LENU / COMPANION 02',font=F(27,True),fill=action);d.text((65,91),'The friendly face of serious engineering.',font=F(46,True),fill=ink);im=board.convert('RGBA');paste(im,B/'logos/combination-primary.png',65,185,650);paste(im,B/'mascot/delight.png',1030,160,270);d=ImageDraw.Draw(im);d.rounded_rectangle((65,420,1435,565),radius=24,fill=ink);paste(im,B/'logos/combination-reverse.png',95,425,410);d=ImageDraw.Draw(im);d.text((560,465),'Warmth without compromise.',font=F(36,True),fill=warm)
for i,(c,n) in enumerate([(ink,'Ink'),(warm,'Warm white'),(coral,'Coral'),(action,'Action'),(peach,'Peach'),(muted,'Muted')]):
 x=65+i*230;d.rounded_rectangle((x,610,x+210,735),radius=15,fill=c,outline='#dacac2',width=2);d.text((x,750),n,font=F(22,True),fill=ink);d.text((x,782),c,font=F(18),fill=muted)
for i,m in enumerate(['welcome','focus','delight','blink']):paste(im,B/f'mascot/{m}.png',65+i*350,825,170);d=ImageDraw.Draw(im);d.text((230+i*350,905),m,font=F(18,True),fill=ink)
im.convert('RGB').save(B/'Identity-board.png')
# motion source uses original procedural vector + composed original synthesized sound.
w('brand/motion/README.md','''# HELLO, HUMAN — signature motion\nSix seconds, 30 fps, full HD-ready design at 1280×720. A signal line wakes the Companion, whose face resolves, pivots into place, then draws the custom wordmark. The small three-note sonic identity is synthesized from sine and softened harmonic tones, not sampled from music. Use sound only after intentional playback; silent autoplay is the default. Respect reduced motion. The final 1.3 seconds holds the lockup.\n''')
# source animation HTML SVG CSS, and render via Python separate script below.
animated_word=word(ink,'class="b"')
w('brand/motion/reveal.svg',svg(f'<style>.a{{animation:a 1.3s cubic-bezier(.2,.8,.2,1) both;transform-origin:100px 100px}}.b{{stroke-dasharray:600;stroke-dashoffset:600;animation:b 1.1s 1s ease forwards}}@keyframes a{{from{{opacity:0;transform:translateY(15px) scale(.75)}}to{{opacity:1;transform:none}}}}@keyframes b{{to{{stroke-dashoffset:0}}}}@media(prefers-reduced-motion:reduce){{.a,.b{{animation:none;opacity:1;stroke-dashoffset:0}}}}</style><g class="a" transform="translate(0 0)">{mascot()}</g><g transform="translate(205 25)">{animated_word}</g>','0 0 535 200'))
# Save source and use it standalone with same root by env in package after copying.
