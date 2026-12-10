"""Build small screenshot slideshows with ImageMagick from assets/previews/*.jpg.

Source: public ClinicFlow landing-page screenshots and Patin Libre's public UI,
captured December 10, 2026. ClinicFlow uses fictional demonstration records.
The GIFs cycle through real screenshots; they are not recordings of interactions.
"""
from pathlib import Path
import subprocess
import tempfile

A=Path(__file__).resolve().parents[1]/'assets'/'previews'
GROUPS={
 'clinicflow': [('clinic-dashboard','Dashboard'),('clinic-calendar','Scheduling'),('clinic-imaging','Imaging review')],
 'patinlibre': [('patin-sessions','Sessions'),('patin-arenas','Arenas')],
}
if __name__=='__main__':
 with tempfile.TemporaryDirectory() as tmp:
  for group, frames in GROUPS.items():
   paths=[]
   for i,(name,label) in enumerate(frames):
    output=f'{tmp}/{group}-{i}.png'
    subprocess.run(['magick',str(A/f'{name}.jpg'),'-resize','720x414','-background','#101c2c','-gravity','center','-extent','740x450','-gravity','south','-splice','0x36','-font','DejaVu-Sans','-pointsize','14','-fill','#c4d8eb','-annotate','+0+12',label,output],check=True)
    paths.append(output)
   subprocess.run(['magick','-delay','300',*paths,'-loop','0','-colors','96','-layers','Optimize',str(A/f'{group}-preview.gif')],check=True)
