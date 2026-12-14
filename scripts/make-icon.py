from PIL import Image, ImageDraw
from pathlib import Path
root=Path(__file__).resolve().parent.parent
s=4
im=Image.new('RGBA',(128*s,128*s))
d=ImageDraw.Draw(im)
d.rounded_rectangle((4*s,4*s,124*s,124*s),radius=34*s,fill='#8067c1')
# Smooth flowing connection, rendered at four times the final resolution.
points=[]
for i in range(101):
 t=i/100
 x=(1-t)**3*37+3*(1-t)**2*t*49+3*(1-t)*t*t*45+t**3*66
 y=(1-t)**3*45+3*(1-t)**2*t*45+3*(1-t)*t*t*83+t**3*83
 points.append((x*s,y*s))
for i in range(1,101):
 t=i/100
 x=(1-t)**3*66+3*(1-t)**2*t*80+3*(1-t)*t*t*75+t**3*91
 y=(1-t)**3*83+3*(1-t)**2*t*83+3*(1-t)*t*t*45+t**3*45
 points.append((x*s,y*s))
left=[]
right=[]
for i,p in enumerate(points):
 prev=points[max(0,i-1)]
 nxt=points[min(len(points)-1,i+1)]
 dx=nxt[0]-prev[0]
 dy=nxt[1]-prev[1]
 length=(dx*dx+dy*dy)**.5 or 1
 r=4.5*s
 left.append((p[0]-dy/length*r,p[1]+dx/length*r))
 right.append((p[0]+dy/length*r,p[1]-dx/length*r))
d.polygon(left+list(reversed(right)),fill='#f7f3ff')
for x,y,color in [(23,30,'#f7f3ff'),(78,29,'#e0f4df'),(53,70,'#fbe6bc')]:
 d.rounded_rectangle((x*s,y*s,(x+27)*s,(y+27)*s),radius=9*s,fill=color)
im=im.resize((256,256),Image.Resampling.LANCZOS)
im.save(root/'assets/nimbo.png')
im.save(root/'assets/nimbo.ico',sizes=[(16,16),(24,24),(32,32),(48,48),(64,64),(128,128),(256,256)])
