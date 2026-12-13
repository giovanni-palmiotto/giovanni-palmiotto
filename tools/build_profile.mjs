// Run npm ci and npm run build in tools/. No font services or browser required.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { create } from 'fontkit';
import woff2 from 'wawoff2';
import sharp from 'sharp';
const tools = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(process.argv[2] || path.join(tools, '..'));
const output = path.join(root,'assets','refined');
await fs.mkdir(output,{recursive:true});
const readFont = async name => create(Buffer.from(await woff2.decompress(
  await fs.readFile(path.join(tools,'node_modules/@fontsource-variable/'+name+'/files/'+name+'-latin-wght-normal.woff2'))
)));
const sans = await readFont('inter'), mono = await readFont('jetbrains-mono');
const fonts = new Map();
const white='#f4f7fb', body='#c5ceda', muted='#a7b5c6', teal='#83d6c9';
const blue='#a3c6f7', base='#111922', edge='#2b3746', sep='#2a3543';
const widths = {desktop:846, medium:536, phone:320};

function shape(str,size,weight,tracking) {
  if (!fonts.has(weight)) fonts.set(weight, weight==='mono'
    ? mono.getVariation({wght:550}) : sans.getVariation({wght:weight}));
  const face=fonts.get(weight);
  const {glyphs, positions}=face.layout(str);
  const factor=size/face.unitsPerEm, gap=tracking/factor;
  const width=(positions.reduce((total,p)=>total+p.xAdvance+gap,0)-gap)*factor;
  return {glyphs, positions, factor, width, gap};
}
const measure=(str,size=14,wt=430,spacing=0)=>shape(str,size,wt,spacing).width;
const group=(x,y,s,content)=>`<g transform="translate(${x} ${y}) scale(${s})">${content}</g>`;
const rect=(x,y,w,h,c,r=0,stroke='none')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${stroke}"/>`;
const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const stroke=(d,c,t=1.7)=>`<path d="${d}" stroke="${c}" stroke-width="${t}" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`;
function text(str,x,y,size=14,c=body,wt=430,spacing=0,align='start'){
  const {glyphs, positions, factor,width,gap}=shape(str,size,wt,spacing);
  if(align==='end') x-=width;
  if(align==='center') x-=width/2;
  let left=0;
  const paths=glyphs.map((g,i)=>{
    const p=positions[i];
    const part=`<path transform="translate(${left+p.xOffset} ${p.yOffset})" d="${g.path.toSVG()}"/>`;
    left+=p.xAdvance+gap;
    return part;
  });
  return `<g fill="${c}" transform="translate(${x} ${y}) scale(${factor} ${-factor})">${paths.join('')}</g>`;
}
// Deliberate line breaks keep technical terms intact and avoid dangling words.
function lines(str,x,y,w,size=14,leading=21,c=body,wt=430,max=10) {
  const rows=str.split('|');
  if(rows.length>max) throw Error('Too many lines: '+str);
  return rows.map((row,i)=>{
    if(row.trim().split(/\s+/).length<3) throw Error('Short line: '+row);
    const width=measure(row,size,wt);
    if(width>w) throw Error('Line exceeds available width by '+Math.ceil(width-w)+' px: '+row);
    return text(row,x,y+i*leading,size,c,wt);
  }).join('');
}
const label=(str,x,y,c=teal,sz=11.6)=>text(str,x,y,sz,c,'mono',1);
const paths={
  pulse:'M0 12H5L8 6 11 19 15 3 18 12H24',
  pin:'M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  arrow:'M5 19 19 5M5 5H19V19',
  ask:'M4 3H20Q22 3 22 5V16Q22 18 20 18H10L4 22V18Q2 18 2 16V5Q2 3 4 3ZM7 9H17M7 13H13',
  scan:'M2 8V3H7M17 3H22V8M22 16V21H17M7 21H2V16M2 12H22M7 9Q11 3 17 9M7 15Q11 21 17 15',
  voice:'M2 10V14M7 5V19M12 2V22M17 6V18M22 10V14',
  review:'M12 2 21 6V12Q21 18 12 22 3 18 3 12V6ZM8 12L11 15 16 9',
  code:'M7 6 1 12 7 18M17 6 23 12 17 18M14 3 10 21',
  db:'M3 6a9 3.8 0 1 0 18 0 9 3.8 0 1 0-18 0V18C3 23 21 23 21 18V6M3 12C3 17 21 17 21 12',
  clock:'M22 12A10 10 0 1 1 2 12 10 10 0 1 1 22 12M12 6V12L16 14'
};
const icon=(name,x,y,size=18,c=teal)=>group(x,y,size/24,stroke(paths[name],c,1.9));
function chips(values,x,y,size=11.8){
  return values.map(value=>{
    const w=measure(value,size,520)+18;
    const result=rect(x+.5,y+.5,w-1,23,'#192637',5,'#304258')+text(value,x+w/2,y+16.4,size,'#cfdaec',520,0,'center');
    x+=w+6;
    return result;
  }).join('');
}
function gradient(id,colors,across=true){
  return `<linearGradient id="${id}" x2="${across?1:0}" y2="${across?0:1}">`+
    colors.map(([offset,color,alpha=1])=>`<stop offset="${offset}" stop-color="${color}" stop-opacity="${alpha}"/>`).join('')+`</linearGradient>`;
}
async function photo(name,x,y,w,h,saturation=.72,brightness=.9){
  const jpeg=await sharp(path.join(root,'assets/backgrounds',name+'.jpg'))
    .resize(w*2,h*2).modulate({saturation,brightness}).jpeg({quality:94}).toBuffer();
  return `<image x="${x}" y="${y}" width="${w}" height="${h}" href="data:image/jpeg;base64,${jpeg.toString('base64')}"/>`;
}
async function save(name,w,h,content,r=12){
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w*2}" height="${h*2}" viewBox="0 0 ${w} ${h}">
    <clipPath id="frame">${rect(0,0,w,h,'white',r)}</clipPath>
    <g clip-path="url(#frame)">${rect(0,0,w,h,base)}${content}</g>
    ${rect(.5,.5,w-1,h-1,'none',r-.5,edge)}</svg>`;
  await sharp(Buffer.from(svg)).webp({quality:94,smartSubsample:true,effort:5}).toFile(path.join(output,name+'.webp'));
}
async function heading(mode,w) {
  const phone=mode==='phone',wide=mode==='desktop';
  const x=phone?19:25, h=wide?208:phone?343:252;
  let s=gradient('tint',[[0,'#131e28'],[1,'#101722']])+rect(0,0,w,h,'url(#tint)');
  s+=gradient('rule',[[0,'#45bfb3'],[.6,'#588aca'],[1,'#588aca',.03]])+rect(0,0,w,2,'url(#rule)');
  s+=icon('pulse',x,phone?15:18,20);
  s+=label(phone?'HEALTHCARE SOFTWARE · APPLIED AI':'HEALTHCARE SOFTWARE · DATA ENGINEERING · APPLIED AI',x+28,phone?29:32,teal,phone?10.3:10.9);
  s+=text('Giovanni Palmiotto',x-1,phone?65:70,phone?28:31,white,665,-1);
  if(phone){
    s+=text('Senior Full Stack .NET',x,91,16,blue,540,-.26);
    s+=text('Developer & Data Engineer',x,112,16,blue,540,-.26);
    s+=lines('15+ years building healthcare|systems, from practice management|and EMR platforms to data|warehouses and integrations.',x,141,w-2*x,13.8,19.4);
    s+=rect(x,218,w-2*x,1,sep);
    s+=text('Data and AI for the greater good',x,243,14.6,teal,620,-.2);
    s+=lines('I apply AI to reduce the administrative|burden on clinicians while keeping every|clinical decision under their control.',x,266,w-2*x,13.5,18.5);
    s+=icon('pin',x,312,15,muted)+text('Montréal, QC, Canada',x+20,325,12.9,muted,480);
  }else{
    s+=text('Senior Full Stack .NET Developer & Data Engineer',x,96,16,blue,535,-.25);
    const summary='15+ years building healthcare systems, from practice management|and EMR platforms to data warehouses and integrations. I apply AI|to reduce the administrative burden on clinicians while keeping|every clinical decision under their control.';
    s+=lines(summary,x,124,wide?491:w-2*x,14.1,20.7,body,425,4);
    if(wide) {
      const split=544;
      s+=rect(split,2,w-split,h-2,'#0e1620')+rect(split,2,1,h-2,sep);
      const facts=[['EXPERIENCE','15+ years in healthcare software'],['ETHOS','Data and AI for the greater good'],['LOCATION','Montréal, QC, Canada']];
      facts.forEach(([title,value],i)=>{
        const y=31+60*i;
        if(i) s+=rect(split+24,y-22,w-split-48,1,sep);
        s+=label(title,split+24,y,muted,10.6);
        s+=text(value,split+24,y+21,14.1,i===1?'#b5eadf':white,580,-.18);
      });
    }else{
      s+=rect(x,207,w-2*x,1,sep);
      s+=text('Data and AI for the greater good',x,233,14.1,teal,600,-.13);
      s+=text('Montréal, QC, Canada',w-x,233,13.6,body,470,0,'end');
    }
  }
  await save('intro-'+mode,w,h,s);
}

const capabilities=[
  ['ask','Ask Annalisa','AI assistant for plain-language|questions about clinic data.'],
  ['scan','Medical Imaging AI','DICOM viewing, chest X-ray analysis,|and AI-drafted imaging reports.'],
  ['voice','AI Clinical Documentation','Live dictation transcribed into|structured SOAP notes for review.'],
  ['review','Clinical Decision Support','Drug and allergy screening|with ICD-10-CA coding support.']
];
async function flagship(mode,w){
  const phone=mode==='phone', wide=mode==='desktop';
  const top=wide?336:phone?331:285, side=wide?470:w, h=top+(wide?0:phone?303:195), x=phone?19:25;
  let s=await photo('clinicflow',0,0,side,top,.62,.93);
  s+=gradient('shade',[[0,'#091320',.97],[.46,'#091320',.81],[1,'#091320',.47]])+rect(0,0,side,top,'url(#shade)');
  s+=gradient('v',[[0,'#091320',.05],[.64,'#091320',.25],[1,'#091320',.98]],false)+rect(0,0,side,top,'url(#v)');
  s+=icon('pulse',x,18,20,blue)+label(phone?'PRACTICE MANAGEMENT · EMR':'PRACTICE MANAGEMENT · EMR · APPLIED AI',x+29,32,blue,10.7);
  const bx=side-x-87,by=phone?54:16;
  s+=rect(bx,by,87,24,'#0e2929',12,'#25514b')+dot(bx+13,by+12,3.2,'#51d3ac')+text('Live demo',bx+23,by+16,11.5,'#99e5ce',560);
  s+=text('ClinicFlow-AI',x-1,phone?76:81,phone?28:33,white,665,-1);
  const about=wide?
    'Bilingual practice management and EMR platform,|independently architected and developed. It spans|scheduling, charting, billing, and analytics, with a|patient portal and 15+ AI features that assist|clinicians and remain subject to their approval.':phone?
    'Bilingual practice management and|EMR platform, independently|architected and developed. It spans|scheduling, charting, billing, and|analytics, with a patient portal and|15+ AI features that assist clinicians|and remain subject to their approval.':
    'Bilingual practice management and EMR platform, independently|architected and developed. It spans scheduling, charting, billing,|and analytics, with a patient portal and 15+ AI features that assist|clinicians and remain subject to their approval.';
  s+=lines(about,x,phone?103:wide?114:107,side-2*x,phone?14:wide?15:14.4,wide?21.9:20,'#dce3ec',435,phone?7:wide?5:4);
  if(phone) s+=text('C#  ·  .NET  ·  Blazor  ·  EF Core  ·  SQL Server',x,254,12.1,blue,540);
  else s+=chips(['C#','.NET','Blazor','EF Core','SQL Server','Applied AI'],x,wide?228:185,11.8);
  s+=rect(x,top-60,side-2*x,1,'#334050');
  if(phone){
    s+=text('Demonstration site with fictitious records',x,top-39,12.4,body,450);
    s+=text('clinicflow-ai.dev',x,top-15,13.2,blue,'mono')+icon('arrow',x+141,top-28,16,blue);
  }else{
    s+=text('Demonstration site, fictitious records',x,top-25,12.7,body,450);
    s+=text('clinicflow-ai.dev',side-x-21,top-25,13.4,blue,'mono',0,'end')+icon('arrow',side-x-17,top-39,18,blue);
  }
  if(wide) s+=rect(side,0,1,h,sep);
  else s+=rect(0,top,w,1,sep);
  const kx=wide?side+24:x,ky=wide?32:top+28;
  s+=label('KEY CAPABILITIES',kx,ky,'#b6c6e0',11.2);
  s+=icon('pulse',w-x-25,ky-16,23,'#7799ba');
  capabilities.forEach(([name,title,copy],i)=>{
    const px=wide?kx:phone?x:20+Math.floor(i/2)*257;
    const py=wide?67+i*69:phone?top+57+i*64:top+58+i%2*70;
    const short=!wide&&!phone;
    const description=short?[
      'AI assistant for plain-language|questions about clinic data.',
      'DICOM viewing, chest X-ray|analysis, and AI-drafted reports.',
      'Live dictation transcribed into|structured SOAP notes.',
      'Drug and allergy screening|with ICD-10-CA coding.'
    ][i]:copy;
    s+=icon(name,px,py-14,18,blue)+text(title,px+28,py,wide?14.6:phone?14:13.5,white,610,-.2);
    s+=lines(description,px+28,py+20,wide?303:phone?254:211,wide?13.6:phone?13.15:12.8,18,body,420,2);
  });
  await save('clinicflow-'+mode,w,h,s);
}

const projects=[
  ['montreal','Montréal Live','Interactive 3D map of Montréal|with live data on roadwork,|public transit, BIXI, power|outages, and skating schedules.','TypeScript  ·  three.js  ·  GIS'],
  ['patinlibre','Patin Libre MTL','Bilingual web application that|consolidates free skating|schedules for indoor arenas|across the city of Montréal.','C#  ·  .NET  ·  FR / EN'],
  ['nicoblocks','NicoBlocks','Browser-based 3D engineering|game for children featuring|working cranes, circuits,|and engineering challenges.','TypeScript  ·  three.js  ·  WebGL']
];
async function project(mode,width,[file,name,copy,tech]){
  const small=mode==='desktop', mid=mode==='medium';
  const w=small?274:width, h=small?264:mid?194:224;
  const px=mid?186:19, titleY=mid?38:small?116:67;
  const imageW=mid?174:w, imageH=mid?h:small?106:94;
  let s=await photo(file,0,0,imageW,imageH,file==='nicoblocks'?.6:.75,file==='montreal'?1.32:.9);
  s+=gradient('image',mid?[[0,base,.03],[.68,base,.03],[1,base,1]]:
    [[0,base,small?.08:.32],[.4,base,small?.12:.57],[1,base,1]],mid);
  s+=rect(0,0,imageW,imageH,'url(#image)');
  s+=text(name,px,titleY,mid?21:19.5,white,650,-.53);
  s+=icon('arrow',w-36,titleY-15,17,blue);
  s+=lines(copy,px,titleY+26,w-px-16,small?13.8:14.4,small?19.8:20,body,430,4);
  s+=rect(px,h-48,w-px-19,1,sep);
  s+=text(tech,px,h-19,small?11.5:12.3,blue,'mono',-.09);
  await save(`${file}-${mode}`,w,h,s,10);
}
async function tether(mode,w){
  const phone=mode==='phone',mid=mode==='medium';
  const h=phone?179:mid?150:135, x=phone?19:24, imageW=phone?w:mid?296:425;
  let s=await photo('tether',w-imageW,0,imageW,h,.25,.67);
  s+=gradient('shadow',[[0,base,1],[.38,base,.9],[1,base,phone?.68:mid?.53:.12]]);
  s+=rect(w-imageW,0,imageW,h,'url(#shadow)');
  s+=text('Tether',x,phone?42:40,21,white,650,-.54);
  s+=rect(x+82,21,129,24,'#1c2733',12,'#334252')+icon('clock',x+91,26,14,muted);
  s+=text('In development',x+111,37,12,body,530);
  const copy=phone?'Note and task application designed|for individuals with ADHD, capturing|thoughts, appointments, reminders,|and next steps.':mid?
    'Note and task application designed for|individuals with ADHD, capturing thoughts,|appointments, reminders, and next steps.':
    'Note and task application designed for individuals with ADHD,|capturing thoughts, appointments, reminders, and next steps.';
  s+=lines(copy,x,phone?71:67,phone?w-2*x:mid?387:539,14.4,20,body,430,phone?4:3);
  s+=text('C#  ·  Blazor  ·  .NET MAUI',x,h-20,12.1,muted,'mono',-.05);
  await save('tether-'+mode,w,h,s,10);
}
const skills=[
  ['db','Healthcare & data',['C#','.NET','SQL Server','EF Core'],['SSIS','ETL','Data Warehousing'],
   'Practice management and EMR|platforms, data warehouses,|and ETL integrations.'],
  ['pulse','Applied AI',['LLM Integration','AI Scribe'],['Decision Support','Medical Imaging'],
   'AI assists with documentation|and image analysis. Clinicians|review and approve the results.'],
  ['code','Web, 3D & desktop',['Blazor','TypeScript','three.js'],['WPF','.NET MAUI'],
   'Bilingual web applications,|real-time 3D visualization, and|Windows desktop software.']
];
async function stack(mode,w) {
  const wide=mode==='desktop', mid=mode==='medium',h=wide?194:mid?360:563;
  let s='';
  skills.forEach(([symbol,title,first,second,note],i)=>{
    const x=wide?19+i*282:20, y=wide?32:mid?28+i*120:30+i*187;
    if(i) s+=wide?rect(x-19,17,1,h-34,sep):rect(x,y-(mid?28:30),w-2*x,1,sep);
    s+=icon(symbol,x,y-15,19,i===1?blue:teal)+text(title,x+27,y,15,white,600,-.21);
    s+=chips(first,x,y+16,11.6);
    s+=chips(second,x,y+46,11.6);
    s+=lines(note,mid?286:x,mid?y+16:y+99,mid?238:wide?244:277,wide?13.2:13.6,18.5,body,430,3);
  });
  await save('stack-'+mode,w,h,s);
}

for(const [mode,w] of Object.entries(widths)){
  await heading(mode,w);
  await flagship(mode,w);
  for(const data of projects) await project(mode,w,data);
  await tether(mode,w);
  await stack(mode,w);
}
