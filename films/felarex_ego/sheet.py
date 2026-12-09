import sys
from PIL import Image
ts=sys.argv[1:]; ims=[Image.open(f'snaps/s_{t}.jpg').resize((270,480)) for t in ts]
s=Image.new('RGB',(270*len(ims),480)); [s.paste(im,(i*270,0)) for i,im in enumerate(ims)]; s.save('sheet.jpg')
