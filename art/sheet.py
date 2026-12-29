from PIL import Image; import glob,os,sys
f=sorted(glob.glob(os.environ['OUT']+'/*.png')); w=Image.new('RGB',(330*5,310*((len(f)+4)//5)))
for i,p in enumerate(f):
    im=Image.open(p).convert('RGB'); im.thumbnail((330,310)); w.paste(im,((i%5)*330,(i//5)*310))
w.save(os.environ['OUT']+'/sheet.jpg'); print([os.path.basename(x) for x in f])
