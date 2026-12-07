import sys,glob
from PIL import Image
fs=sys.argv[1:]; ims=[Image.open(f).resize((540,960)) for f in fs]
n=len(ims); cols=3; rows=(n+2)//3
S=Image.new('RGB',(540*cols,960*rows))
for i,im in enumerate(ims): S.paste(im,((i%cols)*540,(i//cols)*960))
S.save('sheet.jpg',quality=85)
