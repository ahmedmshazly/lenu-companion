from pathlib import Path
import re, math, io
from PIL import Image
import cairosvg
root=Path(__file__).resolve().parents[1]; dest=root/'brand/mascot/animated';dest.mkdir(exist_ok=True)
# Single source: the approved character silhouette. SVG loops finish; GIFs are silent.
base={k:re.sub(r'^.*?<title>.*?</title>','',(root/f'brand/mascot/{k}.svg').read_text()).rsplit('</svg>',1)[0] for k in ['welcome','focus','delight','blink']}
styles={
 'greeting':('welcome','0%,100%{transform:translateY(0) rotate(0)}35%{transform:translateY(-8px) rotate(-5deg)}70%{transform:translateY(-3px) rotate(3deg)}',2.4),
 'idle':('welcome','0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}',3.5),
 'thinking':('focus','0%,100%{transform:rotate(0)}35%,65%{transform:rotate(-4deg)}',2.2),
 'success':('delight','0%,100%{transform:translateY(0) scale(1)}35%{transform:translateY(-11px) scale(1.04)}70%{transform:translateY(1px) scale(.99)}',1.4),
 'listening':('focus','0%,100%{transform:rotate(0)}50%{transform:rotate(4deg)}',2.0),
 'farewell':('welcome','0%,100%{transform:rotate(0)}30%{transform:rotate(5deg)}60%{transform:rotate(-3deg)}',1.6),
 'reassurance':('focus','0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}',2.6),
 'blink':('welcome','0%,100%{transform:translateY(0)}50%{transform:translateY(-1px)}',2.0),
}
for name,(face,css,duration) in styles.items():
    # In blink state change eyes without changing the mark's outline.
    inner=base[face]; extra=''
    if name=='blink':
        inner=inner.replace('<g fill="#FFF8F2"','<g class="eyes" fill="#FFF8F2"')
        extra='.eyes{transform-origin:100px 107px;animation:blink 2s linear 1}@keyframes blink{0%,43%,52%,100%{transform:scaleY(1)}46%,49%{transform:scaleY(.12)}}'
    svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-15 -15 230 230" role="img" aria-label="Lenu {name}"><style>.figure{{transform-origin:100px 105px;animation:gesture {duration}s ease-in-out 1}}@keyframes gesture{{{css}}}{extra}@media(prefers-reduced-motion:reduce){{*{{animation:none!important}}}}</style><g class="figure">{inner}</g></svg>'
    (dest/f'{name}.svg').write_text(svg)
    frames=[]; n=round(duration*24)
    for i in range(n):
        t=i/(n-1); wave=math.sin(math.pi*t); angle=0; y=0; scale=1
        if name=='greeting': y=-8*wave;angle=-5*math.sin(2*math.pi*t)
        elif name=='idle':y=-4*wave
        elif name=='thinking':angle=-4*wave
        elif name=='success':y=-11*wave;scale=1+.04*wave
        elif name=='listening':angle=4*wave
        elif name=='farewell':angle=5*math.sin(2*math.pi*t)
        elif name=='reassurance':y=-2*wave
        else:y=-wave
        inner=base['blink'] if name=='blink' and .45<t<.51 else base[face]
        svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-15 -15 230 230"><rect x="-15" y="-15" width="230" height="230" fill="#FFF8F2"/><g transform="translate(100 {105+y}) rotate({angle}) scale({scale}) translate(-100 -105)">{inner}</g></svg>'
        frames.append(Image.open(io.BytesIO(cairosvg.svg2png(bytestring=svg.encode(),output_width=320,output_height=320))).convert('RGB'))
    frames[0].save(dest/f'{name}.gif',save_all=True,append_images=frames[1:],duration=42,disposal=2,optimize=True)
print('Created',len(styles),'character gestures in SVG and GIF')
