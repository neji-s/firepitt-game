"""Makes the transparent logo, campfire mark and app icons from firepitt-logo.png.
Only the cream background is removed: shapes and the logo's own red are untouched.
Usage: python3 tools/make_logo.py   (needs Pillow and numpy)"""
from PIL import Image
import numpy as np, os
root=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
src=Image.open(os.path.join(root,'firepitt-logo.png')).convert('RGB')
a=np.asarray(src).astype(float)
red=np.median(a[(a[...,0]-a[...,1])>140],axis=0)
bg=np.median(a[(a[...,0]-a[...,1])<40],axis=0)
print('size',src.size,'logo red',red,'background',bg)
v=red-bg
alpha=((a-bg)@v)/(v@v)
alpha=np.clip((alpha-.08)/.84,0,1)
out=np.zeros(a.shape[:2]+(4,),np.uint8)
out[...,:3]=red.round(); out[...,3]=(alpha*255).round()
im=Image.fromarray(out)
def crop(i,pad=4):
    b=i.getchannel('A').point(lambda p:255 if p>20 else 0).getbbox()
    c=Image.new('RGBA',(b[2]-b[0]+pad*2,b[3]-b[1]+pad*2),tuple(int(x) for x in red.round())+(0,)); c.paste(i.crop(b),(pad,pad)); return c
A=os.path.join(root,'assets')
logo=crop(im); logo.save(A+'/logo.png',optimize=True)
# the gap between the campfire and the F is the widest empty column run on the left
cols=(alpha>.1).any(axis=0); w=src.width
start=np.argmax(cols); end=start
gap=next(x for x in range(start,w) if not cols[x:x+12].any())
fire=crop(im.crop((0,0,gap+2,src.height))); fire.save(A+'/campfire.png',optimize=True)
def icon(n,frac,name,bgc=(239,220,200,255)):
    c=Image.new('RGBA',(n,n),bgc); s=n*frac/max(fire.size)
    f=fire.resize((round(fire.width*s),round(fire.height*s)),Image.LANCZOS)
    c.alpha_composite(f,((n-f.width)//2,(n-f.height)//2)); c.save(A+'/'+name,optimize=True)
icon(32,.98,'favicon.png',(0,0,0,0)); icon(180,.74,'icon-180.png'); icon(192,.74,'icon-192.png'); icon(512,.62,'icon-512.png')
print('logo',logo.size,'campfire',fire.size)
