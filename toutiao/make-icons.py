# 生成挪威头条的手机图标：python3 make-icons.py
from PIL import Image, ImageDraw, ImageFont
F="/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc"
def icon(n, pad, out):
    im=Image.new("RGB",(n,n),"#B3122A"); d=ImageDraw.Draw(im)
    f=ImageFont.truetype(F,int(n*(0.34 if pad else 0.40)),index=2)
    lines=["挪威","头条"]; gap=int(n*0.02)
    hs=[d.textbbox((0,0),t,font=f) for t in lines]
    th=sum(b[3]-b[1] for b in hs)+gap; y=(n-th)/2
    for t,b in zip(lines,hs):
        w=b[2]-b[0]; d.text(((n-w)/2-b[0], y-b[1]), t, font=f, fill="white"); y+=b[3]-b[1]+gap
    im.save(out)
icon(192,False,"static/icon-192.png"); icon(512,False,"static/icon-512.png")
icon(512,True,"static/icon-maskable-512.png"); icon(180,False,"static/apple-touch-icon.png")
icon(48,False,"static/favicon.png")
