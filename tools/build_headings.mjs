import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { create } from 'fontkit';
import woff2 from 'wawoff2';

const tools=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(process.argv[2]||path.join(tools,'..'));
const folder=path.join(root,'assets/refined');
await fs.mkdir(folder,{recursive:true});
async function face(name,weight) {
  const file=path.join(tools,'node_modules/@fontsource-variable',name,'files',name+'-latin-wght-normal.woff2');
  return create(Buffer.from(await woff2.decompress(await fs.readFile(file)))).getVariation({wght:weight});
}
const heading=await face('space-grotesk',650);
const number=await face('jetbrains-mono',580);
const sections=[
  ['featured','Flagship Project'],
  ['additional','Software Projects'],
  ['creative','Creative Technology'],
  ['technology','Core Technology Stack'],
  ['project-tools','Project Tools']
];

// Outlined glyphs keep the two fonts intact in GitHub's image renderer.
function glyphs(font,value,size,x,baseline,color) {
  const layout=font.layout(value),scale=size/font.unitsPerEm;
  let left=0;
  const paths=layout.glyphs.map((g,i)=>{
    const p=layout.positions[i];
    const shape='<path transform="translate('+(left+p.xOffset)+' '+p.yOffset+')" d="'+g.path.toSVG()+'"/>';
    left+=p.xAdvance;
    return shape;
  }).join('');
  return '<g fill="'+color+'" transform="translate('+x+' '+baseline+') scale('+scale+' '+(-scale)+')">'+paths+'</g>';
}
for(const [idx,[key,label]] of sections.entries()){
  const num=String(idx+1).padStart(2,'0');
  for(const [mode,w] of [['desktop',846],['medium',536],['mobile',320]])for(const theme of ['dark','light']){
    const dark=theme==='dark',color=dark?'#dce8f5':'#253a50',accent=dark?'#83d6c9':'#167c77',rule=dark?'#34485c':'#b7c7d5';
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="34" viewBox="0 0 '+w+' 34">'+
      '<title>'+num+' '+label+'</title>'+
      glyphs(number,num,15,1,21,accent)+glyphs(heading,label,17.5,32,21,color)+
      '<path d="M0 33H'+w+'" stroke="'+rule+'"/><path d="M0 33H20" stroke="'+accent+'" stroke-width="2"/></svg>';
    await fs.writeFile(path.join(folder,'heading-'+key+'-'+mode+'-'+theme+'.svg'),svg);
  }
}
