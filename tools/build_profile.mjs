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
  const phone=mode==='phone', wide=mode==='desktop';
  const x=phone?19:26, h=wide?166:phone?272:246;
  let s=gradient('tint',[[0,'#13212a'],[.58,'#101923'],[1,'#101722']])+rect(0,0,w,h,'url(#tint)');
  s+=icon('pulse',x,phone?16:21,22)+label('HEALTHCARE SOFTWARE',x+32,phone?31:36);
  s+=text('Giovanni Palmiotto',x-1,phone?68:79,phone?28:34,white,665,-1.15);
  if(phone){
    s+=text('Senior Full Stack .NET',x,95,16,blue,530,-.28);
    s+=text('Developer & Data Engineer',x,116,16,blue,530,-.28);
  }else s+=text('Senior Full Stack .NET Developer & Data Engineer',x,107,16.8,blue,525,-.31);
  const y=phone?144:wide?139:136;
  s+=icon('pin',x,y-13,15,muted)+text('Montréal, QC',x+20,y,13.2,body,460);
  s+=dot(x+119,y-4.5,1.7,muted)+text('15+ years in healthcare',x+130,y,13.2,body,460);
  const purpose='I apply AI to clinical documentation|and data analysis so clinicians can|devote more time to patient care.';
  if(wide){
    s+=rect(482,24,1,118,sep)+label('DATA AND AI FOR GOOD',511,47);
    s+=lines(purpose,511,76,w-535,15.2,22.8);
  }else if(phone){
    s+=rect(x,162,w-2*x,1,sep)+label('DATA AND AI FOR GOOD',x,185);
    s+=lines(purpose,x,209,w-2*x,14.1,20);
  }else{
    s+=rect(x,152,w-2*x,1,sep)+label('DATA AND AI FOR GOOD',x,177);
    s+=lines('I apply AI to clinical documentation and data analysis so|clinicians can devote more time to patient care.',x,202,w-2*x,15.2,21);
  }
  await save('intro-'+mode,w,h,s);
}

const capabilities=[
  ['ask','Ask Annalisa','Answers questions about clinic data|and cites the underlying records.','Natural language queries with|read-only access to clinic data.'],
  ['scan','Medical imaging','Displays DICOM studies and prepares|draft reports for clinical review.','DICOM image review and|AI-assisted report drafting.'],
  ['voice','Clinical documentation','Converts dictation into structured|SOAP notes for clinician approval.','Clinical dictation and structured|SOAP notes for clinician review.'],
  ['review','Clinical decision support','Screens prescriptions for potential|drug interactions and allergy risks.','Screening for drug interactions|and documented allergies.']
];
async function flagship(mode,w){
  const phone=mode==='phone', wide=mode==='desktop';
  const h=wide?304:phone?578:400, side=wide?470:w, top=wide?h:phone?297:234, x=phone?19:26;
  let s=await photo('clinicflow',0,0,side,top,.58,.95);
  s+=gradient('shade',[[0,'#091320',.97],[.45,'#091320',.85],[1,'#091320',.39]])+rect(0,0,side,top,'url(#shade)');
  s+=gradient('v',[[0,'#091320',.05],[.64,'#091320',.22],[1,'#091320',.96]],false)+rect(0,0,side,top,'url(#v)');
  s+=icon('pulse',x,phone?17:22,22,blue)+label('PRACTICE MANAGEMENT  /  EMR',x+32,phone?32:37,blue,phone?10.9:11.5);
  s+=text('ClinicFlow-AI',x-1,wide?87:phone?72:78,wide?36:31,white,665,-1.1);
  const about=wide?
    'I designed and developed this bilingual platform|for scheduling, charting, billing and analytics.|It includes a patient portal and 15+ AI features|for clinical documentation and decision support.':phone?
    'This bilingual EMR platform integrates|scheduling, billing, analytics and a|patient portal. Its 15+ AI features assist|with clinical documentation and|support clinical decision-making.':
    'This bilingual EMR platform integrates scheduling, charting, billing,|analytics and a patient portal. Its 15+ AI features assist clinicians|with documentation, imaging review and decision support.';
  s+=lines(about,x,wide?117:phone?101:105,side-2*x,wide?15:14.1,wide?21.5:20,'#d7e0ec',440,phone?5:wide?4:3);
  if(wide) s+=chips(['C#','.NET','Blazor','EF Core','SQL Server'],x,202);
  if(phone) s+=text('C#   ·   .NET   ·   Blazor   ·   SQL Server',x,220,12.8,blue,540);
  const y=top-(wide?58:52);
  s+=rect(x,y,phone?114:143,34,'#c1daf9',7)+text(phone?'View demo':'Explore demo',x+14,y+22,phone?13:14,'#0d233d',650,-.12);
  s+=icon('arrow',x+(phone?85:111),y+8,18,'#163252');
  s+=text('Fictional patient records',x+(phone?128:158),y+22,phone?12.1:13.1,body,460);
  if(wide) s+=rect(side,0,1,h,sep);
  else s+=rect(0,top,w,1,sep);
  capabilities.forEach(([name,title,copy,compact],i)=>{
    const px=wide?side+25:phone?x:20+Math.floor(i/2)*260;
    const py=wide?36+i*66:phone?top+30+i*65:top+31+i%2*73;
    s+=icon(name,px,py-13,18,blue)+text(title,px+29,py+1,wide?14.5:phone?14.3:14,white,610,-.21);
    s+=lines(wide?copy:compact,px+29,py+21,wide?303:phone?252:211,wide?13.6:phone?13.1:12.7,18,body,420,2);
  });
  await save('clinicflow-'+mode,w,h,s);
}
const projects=[
  ['montreal','Montréal Live','Interactive 3D map of Montréal|with live data on public transit,|roadwork and power outages.','TypeScript  ·  three.js  ·  GIS'],
  ['patinlibre','Patin Libre MTL','Bilingual application listing free|public skating sessions across|Montréal’s municipal arenas.','C#  ·  .NET  ·  FR / EN'],
  ['nicoblocks','NicoBlocks','3D engineering game introducing|children to mechanical systems|and electrical circuit design.','TypeScript  ·  three.js  ·  WebGL']
];
async function project(mode,width,[file,name,copy,tech]){
  const small=mode==='desktop', mid=mode==='medium';
  const w=small?274:width, h=small?244:mid?174:204;
  const px=mid?186:19, titleY=mid?38:small?116:67;
  const imageW=mid?174:w, imageH=mid?h:small?106:94;
  let s=await photo(file,0,0,imageW,imageH,file==='nicoblocks'?.6:.75,file==='montreal'?1.32:.9);
  s+=gradient('image',mid?[[0,base,.03],[.68,base,.03],[1,base,1]]:
    [[0,base,small?.08:.32],[.4,base,small?.12:.57],[1,base,1]],mid);
  s+=rect(0,0,imageW,imageH,'url(#image)');
  s+=text(name,px,titleY,mid?21:19.5,white,650,-.53);
  s+=icon('arrow',w-36,titleY-15,17,blue);
  s+=lines(copy,px,titleY+26,w-px-16,small?13.8:14.4,small?19.8:20,body,430,3);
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
  const copy=phone?'An application for individuals with|ADHD that combines note-taking,|task management, appointment|scheduling and reminders.':mid?
    'An application for individuals with ADHD that|combines note-taking, task management,|appointment scheduling and reminders.':
    'An application for individuals with ADHD that combines note-taking,|task management, appointment scheduling and reminders.';
  s+=lines(copy,x,phone?71:67,phone?w-2*x:mid?387:539,14.4,20,body,430,phone?4:3);
  s+=text('C#  ·  Blazor  ·  .NET MAUI',x,h-20,12.1,muted,'mono',-.05);
  await save('tether-'+mode,w,h,s,10);
}
const skills=[
  ['db','Healthcare & data','C#, .NET, SQL Server, EF Core','SSIS, ETL, data warehousing'],
  ['pulse','Applied AI','LLM integration, clinical scribes','Decision support, medical imaging'],
  ['code','Web, 3D & desktop','Blazor, TypeScript and three.js','WPF and .NET MAUI']
];
async function stack(mode,w) {
  const wide=mode==='desktop', mid=mode==='medium',h=wide?123:mid?214:292;
  let s='';
  skills.forEach(([symbol,title,first,second],i)=>{
    const x=wide?22+i*282:mid?24:20, y=wide?35:mid?40+i*67:31+i*96;
    if(i) s+=wide?rect(x-22,20,1,h-40,sep):rect(x,y-(mid?33:29),w-2*x,1,sep);
    s+=icon(symbol,x,y-15,19,i===1?blue:teal)+text(title,x+27,y,15,white,600,-.21);
    const column=mid?224:x;
    s+=text(first,column,mid?y-8:y+30,wide?13.3:13.8,body);
    s+=text(second,column,mid?y+13:y+51,wide?13.3:13.8,body);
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
