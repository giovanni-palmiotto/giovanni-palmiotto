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
  calendar:'M5 4H19Q21 4 21 6V19Q21 21 19 21H5Q3 21 3 19V6Q3 4 5 4ZM7 2V6M17 2V6M3 9H21M12 12V15M12 18H12.1',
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
async function save(name,w,h,content,r=12,separate=false){
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w*2}" height="${h*2}" viewBox="0 0 ${w} ${h}">
    <clipPath id="frame">${rect(0,0,w,h,'white',r)}</clipPath>
    <g clip-path="url(#frame)">${separate?'':rect(0,0,w,h,base)}${content}</g>
    ${separate?'':rect(.5,.5,w-1,h-1,'none',r-.5,edge)}</svg>`;
  await sharp(Buffer.from(svg)).webp({quality:94,smartSubsample:true,effort:5}).toFile(path.join(output,name+'.webp'));
}
// Find balanced, font-measured lines without one- or two-word fragments.
function wrap(copy,width,size,weight=430) {
  const words=copy.split(' '), n=words.length;
  const best=Array(n+1);
  best[n]={cost:0,rows:[]};
  for(let i=n-3;i>=0;i--){
    for(let j=i+3;j<=n;j++){
      if(!best[j]) continue;
      const line=words.slice(i,j).join(' '), used=measure(line,size,weight);
      if(used>width) break;
      const gap=(width-used)/width;
      const dangling=/ (a|an|and|for|of|the|in|or|to|with|at|on|can|3D|up|all|designed|the)$/i.test(line);
      const splitTerm=/ (intake forms|tower crane|data warehouses|patient care|medical image|clinical data|wire circuits|public skating|practice management|chest X-ray|3D map|clinical content|AI features|and developed|chest X-rays|power outages|billing and|designed and|over every|fire calls|311 requests|air quality|snow removal|clinical systems|administrative work|three priorities)\b/i.test(' '+words[j-1]+' '+words[j]);
      const cost=best[j].cost+1+(splitTerm ? .48 : 0)+gap*gap*(j===n?4:8)+(dangling ? .10 : 0)-(/[.!?]$/.test(line) ? .09 : 0);
      if(!best[i]||cost<best[i].cost) best[i]={cost,rows:[line,...best[j].rows]};
    }
  }
  if(!best[0]) throw Error('Cannot fit paragraph: '+copy);
  return best[0].rows.join('|');
}

// The same copy drives all three card sizes and the README descriptions.
// Compact layouts include experience inline because there is no separate facts column.
const experience='15+ years';
const compactIntro='15+ years building healthcare systems, from practice management and EMR platforms to data warehouses and integrations. Applying AI and data to improve clinical workflows and support patient care.';
const desktopIntro='15+ years building healthcare systems, from practice management and EMR platforms to data warehouses and integrations. Applying AI and data to improve clinical workflows and support patient care.';
const clinic=[
"Independently architected, designed and developed practice management and EMR platform integrating scheduling, clinical charting, billing, analytics and patient records.",
"Features 15+ AI capabilities, including dictation-to-SOAP note conversion, patient summaries, medical image analysis, prescribing checks, diagnosis coding (ICD-10-CA), claim readiness assessment, document summarization and follow-up recommendations."
];
const features=[
["voice","AI Scribe","Converts clinical dictation into structured SOAP notes."],
["scan","Medical Imaging AI","Analyzes X-rays, highlights findings and drafts imaging reports."],
["review","Clinical Decision Support","Screens for drug interactions and allergies, with prescribing recommendations."],
["db","Patient Summaries","Summarizes diagnoses, medications, allergies and recent encounters before each visit."]
];
const projects=[
["montreal","Montréal Live","Live interactive 3D map of Montréal featuring STM bus routes, métro lines, service status and upcoming arrivals. Includes BIXI availability, roadwork, power outages, skating conditions, weather, air quality, snow removal, parking, towing and city notices.","TypeScript  ·  Google Maps  ·  GIS","Live"],
["patinlibre","Patin Libre Montréal","Live public skating guide consolidating schedules from La Ville de Montréal’s individual arena websites. Includes search filters by borough, arena, date and time, along with outdoor rink conditions, admission fees, closures and municipal notices.","C#  ·  ASP.NET Core  ·  JavaScript","Live"],
["nicoblocks","NicoBlocks","3D STEM game for children ages 7–12 featuring LEGO™-style interlocking building blocks, electrical circuits, lights and motors. Includes guided challenges exploring mechanical and electrical principles through hands-on experimentation.","Three.js · Rapier · WebGL · Vite","Live"],
["assethangar","Asset Hangar","Digital asset manager for Blender and Unreal Engine that organizes 3D models, textures and audio files in a searchable local library. Includes interactive previews, duplicate detection, batch renaming, usage history and AI-assisted imports.","C#  ·  Blazor Hybrid  ·  SQLite","In development"],
["tether","Tether","Personal organizer for individuals with ADHD, featuring an interactive calendar, notes, appointment reminders, daily routines and recurring household tasks. AI breaks tasks into small steps and uses guided conversation to help users get started.","C#  ·  Blazor  ·  .NET MAUI","In development"],
["olimpico","Café Olimpico","Interactive 3D diorama of Café Olimpico in Montréal’s Mile End, featuring a virtual walkthrough of the café, terrace and surrounding streets. Includes a guided drone tour, dynamic lighting, simulated snowfall, street traffic and a jazz soundtrack.","TypeScript · Three.js · WebGL 2","In development"]
];
const coreStack = [
  {
    title: 'Backend & data',
    rows: [
      ['.NET · C# · ASP.NET Core',['dotnet','csharp'],'Microsoft','co-microsoft'],
      ['SQL Server · SSIS',['sqlserver'],'Microsoft','co-microsoft'],
      ['EF Core',['efcore'],'Microsoft','co-microsoft']
    ]
  },
  {
    title: 'Web & desktop',
    rows: [
      ['Blazor · Syncfusion',['blazor','sf-mark'],'Web UI',''],
      ['TypeScript · JavaScript',['typescript','javascript'],'Web',''],
      ['WPF',['windows11'],'Microsoft','co-microsoft']
    ]
  },
  {
    title: 'AI development tools',
    rows: [
      ['Codex',['openai'],'OpenAI',''],
      ['Claude Code',['claude'],'Anthropic','anthropic-light'],
      ['Gemini',['gemini'],'Google','co-google']
    ]
  }
];

const projectTools = [
  {
    title: 'Data & integration',
    rows: [
      ['Node.js · SQLite · WebSockets',['nodejs','sqlite'],'Real-time data',''],
      ['Python · NumPy · SciPy',['python','numpy','scipy'],'Data science',''],
      ['AngleSharp · Beautiful Soup',['anglesharp'],'HTML parsing',''],
      ['Google Maps · GTFS Realtime',['googlemaps'],'GIS · Proj4',''],
      ['MCP · OpenIddict',['mcp','openiddict'],'Microsoft.Extensions.AI','']
    ]
  },
  {
    title: '3D, mobile & testing',
    rows: [
      ['Blender · FFmpeg',['blender','ffmpeg'],'3D & media',''],
      ['Three.js · WebGL · Rapier',['threejs','webgl'],'3D graphics',''],
      ['Vite',['vitejs'],'Web build',''],
      ['.NET MAUI',['maui'],'Microsoft','co-microsoft'],
      ['xUnit · Vitest · Playwright',['xunit','vitest','playwright'],'Testing','']
    ]
  },
  {
    title: 'Clinical imaging',
    rows: [
      ['PyTorch · OpenVINO · FastAPI',['pytorch','fastapi'],'Inference',''],
      ['Cornerstone3D · DICOM',['cornerstone','fodicom'],'fo-dicom · pydicom','']
    ]
  }
];

// The entire header is a profile link. Preserve LinkedIn's original mark and clear space.
const inLogo='data:image/png;base64,'+(await fs.readFile(path.join(root,'assets/stack/LI-In-Bug.png'))).toString('base64');
function linkedin(x,y,size){
  return rect(x+1,y+1,size-2,size-2,'#fff',4)+
    `<image href="${inLogo}" x="${x}" y="${y}" width="${size*635/540}" height="${size}"/>`;
}
function emailRow(x,baseline,fontSize,color,weight,tracking,logoX,logoSize){
  const address='giovanni.palmiotto@outlook.com';
  // Align the mark with the visible address, including descenders.
  const {glyphs,positions,factor}=shape(address,fontSize,weight,tracking);
  const top=Math.max(...glyphs.map((g,i)=>g.bbox.maxY+positions[i].yOffset));
  const bottom=Math.min(...glyphs.map((g,i)=>g.bbox.minY+positions[i].yOffset));
  const centerY=baseline-(top+bottom)*factor/2;
  return text(address,x,baseline,fontSize,color,weight,tracking)+
    linkedin(logoX,centerY-logoSize/2,logoSize);
}

async function heading(mode,w) {
  const phone=mode==='phone',wide=mode==='desktop';
  const x=phone?19:25;
  const summary=wrap(wide?desktopIntro:compactIntro,phone?w-2*x:486,phone?13.8:14.1,425);
  const summaryY=phone?157:142, leading=phone?19.4:20.7;
  const divider=Math.round(summaryY+(summary.split('|').length-1)*leading+22);
  const h=wide?207:divider+76;
  let s=gradient('tint',[[0,'#131e28'],[1,'#101722']])+rect(0,0,w,h,'url(#tint)');
  s+=gradient('rule',[[0,'#45bfb3'],[.6,'#588aca'],[1,'#588aca',.03]])+rect(0,0,w,2,'url(#rule)');
  s+=icon('pulse',x,13,20);
  s+=label(phone?'HEALTHCARE SOFTWARE · APPLIED AI':'HEALTHCARE SOFTWARE · DATA ENGINEERING · APPLIED AI',x+28,27,teal,phone?10.3:10.9);
  s+=text('Giovanni Palmiotto',x-1,phone?70:72,phone?28:31,white,665,-1);
  if(phone){
    s+=text('Senior Full Stack .NET',x,103,16,blue,540,-.26);
    s+=text('Developer & Data Engineer',x,125,16,blue,540,-.26);
  }else{
    s+=text('Senior Full Stack .NET Developer & Data Engineer',x,108,16,blue,535,-.25);
  }
  s+=lines(summary,x,summaryY,wide?491:w-2*x,phone?13.8:14.1,leading,body,425,7);
  if(wide) {
    const split=544, inset=24;
    s+=rect(split,2,w-split,h-2,'#0e1620')+rect(split,2,1,h-2,sep);
    const facts=[['FOCUS','Applied AI in healthcare'],['ETHOS','AI and data for the greater good'],['EMAIL']];
    const rowHeight=h/facts.length;
    facts.forEach(([title,value],i)=>{
      const center=(i+.5)*rowHeight;
      if(i) s+=rect(split+inset,i*rowHeight,w-split-2*inset,1,sep);
      s+=label(title,split+inset,center-8,muted,10.6);
      s+=title==='EMAIL'
        ? emailRow(split+inset,center+12.5,12.2,white,580,-.18,w-inset-41,35)
        : text(value,split+inset,center+12.5,14.1,i===1?'#b5eadf':white,580,-.18);
    });
  }else{
    s+=rect(x,divider,w-2*x,1,sep);
    s+=text('AI and data for the greater good',x,divider+27,14.1,teal,600,-.13);
    s+=emailRow(x,divider+48,phone?11.3:12.6,body,470,0,w-x-37,32);
  }
  await save('intro-'+mode,w,h,s);
}

async function flagship(mode,w){
  const phone=mode==='phone', wide=mode==='desktop';
  const top=wide?405:phone?485:405, side=wide?470:w, h=top+(wide?0:phone?400:400), x=phone?19:25;
  let s=await photo('clinicflow',0,0,side,top,.62,.93);
  s+=gradient('shade',[[0,'#091320',.97],[.46,'#091320',.81],[1,'#091320',.47]])+rect(0,0,side,top,'url(#shade)');
  s+=gradient('v',[[0,'#091320',.05],[.64,'#091320',.25],[1,'#091320',.98]],false)+rect(0,0,side,top,'url(#v)');
  s+=icon('pulse',x,18,20,blue)+label(phone?'PRACTICE MANAGEMENT · EMR':'PRACTICE MANAGEMENT · EMR · APPLIED AI',x+29,32,blue,10.7);
  s+=text('ClinicFlow-AI',x-1,phone?76:81,phone?28:33,white,665,-1);
  const size=phone?14:wide?14.6:14.4, leading=wide?20.5:20;
  const count=phone?8:wide?6:5;
  let paragraphY=phone?103:wide?112:107;
  clinic.forEach((paragraph,i)=>{
    const rows=wrap(paragraph,side-2*x,size,435);
    s+=lines(rows,x,paragraphY,side-2*x,size,leading,'#dce3ec',435,count);
    paragraphY+=rows.split('|').length*leading+13;
  });
  if(phone) s+=text('C#  ·  .NET  ·  Blazor  ·  EF Core  ·  SQL Server',x,top-78,12.1,blue,540);
  else s+=chips(['C#','.NET','Blazor','EF Core','SQL Server','Applied AI'],x,top-102,11.8);
  s+=rect(x,top-60,side-2*x,1,'#334050');
  if(phone){
    s+=text('clinicflow-ai.dev',x,top-15,13.2,blue,'mono')+icon('arrow',x+141,top-28,16,blue);
  }else{
    s+=text('clinicflow-ai.dev',side-x-21,top-25,13.4,blue,'mono',0,'end')+icon('arrow',side-x-17,top-39,18,blue);
  }
  if(wide) s+=rect(side,0,1,h,sep);
  else s+=rect(0,top,w,1,sep);
  const kx=wide?side+24:x,ky=wide?32:top+28;
  s+=label('KEY CAPABILITIES',kx,ky,'#b6c6e0',11.2);
  s+=icon('pulse',w-x-25,ky-16,23,'#7799ba');
  features.forEach(([name,title,copy],i)=>{
    const px=wide?kx:phone?x:x;
    const py=wide?70+i*83:phone?top+59+i*90:top+59+i*90;
    const size=wide?13.6:phone?13.2:13, width=wide?303:phone?254:440;
    const description=wrap(copy,width,size,420);
    if(wide&&i) s+=rect(kx,py-29,w-kx-x,1,sep);
    s+=icon(name,px,py-14,18,blue)+text(title,px+28,py,wide?14.6:phone?14:13.5,white,610,-.2);
    s+=lines(description,px+28,py+20,width,size,18,body,420,3);
  });
  await save('clinicflow-'+mode,w,h,s);
}

async function project(mode,width,[file,name,copy,tech,status]){
  const desktop=mode==='desktop', mid=mode==='medium', live=status==='Live';
  const creative=desktop && file==='olimpico';
  const pair=desktop && !live && !creative;
  const sideBySide=mid || creative;
  const w=creative?width:pair?418:desktop?274:width;
  const h=creative?225:pair?282:desktop?340:mid?254:290;
  const px=creative?411:mid?186:19, titleY=creative?42:mid?38:desktop?116:67;
  const imageW=creative?404:mid?174:w, imageH=sideBySide?h:desktop?106:94;
  const saturation=({assethangar:.48,olimpico:.84,nicoblocks:.6})[file] ?? .75;
  const background=pair&&file==='assethangar'?'assethangar-wide':file;
  let s=await photo(background,0,0,imageW,imageH,saturation,file==='montreal'?1.32:.9);
  s+=gradient('image',sideBySide?[[0,base,.03],[.68,base,.03],[1,base,1]]:
    [[0,base,desktop?.08:.32],[.4,base,desktop?.12:.57],[1,base,1]],sideBySide);
  s+=rect(0,0,imageW,imageH,'url(#image)');
  const titleSize=creative?23:mid?21:19.5;
  s+=text(name,px,titleY,titleSize,white,650,-.53);
  const badgeWidth=live ? 49 : desktop ? 100 : 115, left=w-18-badgeWidth;
  if(px+measure(name,titleSize,650,-.53)+8>left) throw Error('Title overlaps status: '+name);
  s+=rect(left,titleY-18,badgeWidth,22,live?'#103326':'#1c2733',11,live?'#286848':'#334252');
  const ink=live?'#80e8ac':body;
  s+=text(status,left+badgeWidth/2-(live?7:0),titleY-3,10.8,ink,530,0,'center');
  if(live) s+=icon('arrow',left+30,titleY-14,14,ink);
  const available=w-px-19, size=desktop?13.8:14.4;
  const rows=wrap(copy,available,size);
  s+=lines(rows,px,titleY+26,available,size,desktop?19.8:20,body,430,creative||pair?5:desktop?8:mid?6:7);
  s+=rect(px,h-48,w-px-19,1,sep);
  const techSize=desktop?11.5:12.3;
  const footer=creative?tech+' · Python · FFmpeg':tech;
  if(measure(footer,techSize,'mono',-.09)>available) throw Error('Stack exceeds card width: '+name);
  s+=text(footer,px,h-19,techSize,blue,'mono',-.09);
  await save(`${file}-${mode}`,w,h,s,10);
}
// The technology marks are bundled locally for deterministic GitHub cards.
const marks=new Map();
async function prepareMarks(){
  const names=new Set([...coreStack,...projectTools].flatMap(({rows})=>rows.flatMap(([,logos,,vendor])=>[...logos,vendor])).filter(Boolean));
  const pngMarks=new Set(['maui','anglesharp','cornerstone','fodicom','xunit','openiddict','mcp']);
  const colors={ffmpeg:'#007808',googlemaps:'#4285f4',scipy:'#4084ba'};
  for(const name of names){
    const file=path.join(root,'assets','stack',name+(pngMarks.has(name)?'.png':'.svg'));
    // Resolve the published light-theme colours for the static SVG renderer.
    let input=name==='openai' ? Buffer.from((await fs.readFile(file,'utf8'))
      .replace('var(--primary-fill)','#fff').replace('var(--secondary-fill)','#000')) : file;
    if(colors[name]) input=Buffer.from((await fs.readFile(file,'utf8')).replace('<svg ','<svg fill="'+colors[name]+'" '));
    const src=sharp(input,pngMarks.has(name)?{}:{density:220});
    const png=await src.resize(248,248,{fit:'contain',background:'#00000000'}).png().toBuffer();
    marks.set(name,'data:image/png;base64,'+png.toString('base64'));
  }
}
function mark(name,x,y,size,opacity=1){
  return `<image href="${marks.get(name)}" x="${x}" y="${y}" width="${size}" height="${size}" opacity="${opacity}"/>`;
}
function technologyTile([name,logos,vendor,brand],id,x,y,w,h,shade){
  const tile=30, inset=12;
  const main=logos[0],badgeWidth=measure(vendor,10.4,520)+(brand?32:18);
  const clip='clip'+id;
  let s=gradient('tint'+id,[[0,shade],[.86,'#0e141f']]);
  s+='<clipPath id="'+clip+'">'+rect(x,y,w,h,'white',8)+'</clipPath>';
  s+='<g clip-path="url(#'+clip+')">'+rect(x,y,w,h,'url(#tint'+id+')');
  // Keep the opaque square backgrounds of package icons out of the watermark.
  if(main==='anglesharp'||main==='mcp'){
    const mask='disc'+id;
    s+='<clipPath id="'+mask+'">'+dot(x+w-41,y+62,55,'white')+'</clipPath>';
    s+='<g clip-path="url(#'+mask+')">'+mark(main,x+w-99,y+4,116,.075)+'</g>';
  }else s+=mark(main,x+w-99,y+4,116,main==='openai' ? .08 : .105);
  logos.forEach((key,i)=>{
    const left=x+inset+i*(tile+6), top=y+9;
    s+=rect(left,top,tile,tile,'#f8f9ff',6)+(key==='openai'?mark(key,left+.5,top+.5,tile-1):mark(key,left+4,top+4,tile-8));
  });
  if(vendor){
    const bx=x+w-inset-badgeWidth,by=y+9+(tile-19)/2;
    if(bx<x+inset+logos.length*(tile+6)) throw Error('Badge overlaps logos: '+name);
    s+=rect(bx,by,badgeWidth,19,'#20293a',9.5,'#354051');
    if(brand) s+=mark(brand,bx+7,by+4.2,10.5);
    s+=text(vendor,bx+(brand?22:9),by+13.5,10.4,'#d4dce9',520);
  }
  const parts=name.split(' · '), suffix=parts.length>1?' · '+parts.slice(1).join(' · '):'';
  let size=15;
  while(measure(parts[0],size,665,-.22)+measure(suffix,size,530,-.22)>w-inset*2) size-=.2;
  if(size<14) throw Error('Label too small: '+name);
  s+=text(parts[0],x+inset,y+h-12,size,white,665,-.22);
  if(suffix)s+=text(suffix,x+inset+measure(parts[0],size,665,-.22),y+h-12,size,body,530,-.22);
  return s+'</g>'+rect(x+.5,y+.5,w-1,h-1,'none',8,'#ffffff13');
}
async function stack(file,groups,mode,w){
  const wide=mode==='desktop', mid=mode==='medium';
  const gap=wide?12:10, cw=wide?(w-(groups.length-1)*gap)/groups.length:w;
  const columns=mid?2:1, tileH=73, tileGap=8, gridY=42;
  const gridBottom=rows=>gridY+Math.ceil(rows/columns)*(tileH+tileGap)-tileGap;
  const panelHeight=({rows})=>gridBottom(rows.length)+10;
  const heights=groups.map(panelHeight);
  const height=wide?Math.max(...heights):heights.reduce((sum,value)=>sum+value,0)+gap*(groups.length-1);
  const colors=[
    ['#99c7fc','#302b50','#382531','#173635','#1d3452','#243047','#1b343c'],
    ['#cfb1f5','#24403d','#3c2b2c','#242744','#402728','#292f48','#21364a'],
    ['#92daca','#302354','#163652','#262844','#3d3027','#1e3449','#213734']
  ];
  let s='', offsetY=0;
  groups.forEach(({title,rows},i)=>{
    const x=wide?i*(cw+gap):0, y=wide?0:offsetY;
    const ch=heights[i];
    const [accent,...shades]=colors[i],tw=(cw-20-tileGap*(columns-1))/columns;
    s+=gradient('panel'+i,[[0,'#1b2634'],[1,'#101721']],false);
    s+=rect(x+.5,y+.5,cw-1,ch-1,'url(#panel'+i+')',12,'#354252');
    s+=text(title,x+16,y+27,15.8,accent,635,-.24);
    rows.forEach((row,j)=>{
      const col=j%columns, line=Math.floor(j/columns);
      s+=technologyTile(row,'row'+i+j,x+10+col*(tw+tileGap),y+gridY+line*(tileH+tileGap),tw,tileH,shades[j]);
    });
    offsetY+=ch+gap;
  });
  await save(file+'-'+mode,w,height,s,12,true);
}

function describeStack(groups){
  return groups.map(({title,rows})=>{
    const names=rows.map(([name,,vendor])=>{
      const provider=['OpenAI','Anthropic','Google','Microsoft'].includes(vendor);
      const extraTools=['Microsoft.Extensions.AI','fo-dicom · pydicom','GIS · Proj4'].includes(vendor);
      return ((provider?vendor+' ':'')+name+(extraTools?' · '+vendor:'')).replaceAll(' · ', ', ');
    });
    return title+'. '+names.join(', ')+'.';
  }).join(' ');
}
await prepareMarks();

for(const [mode,w] of Object.entries(widths)){
  await heading(mode,w);
  await flagship(mode,w);
  for(const data of projects) await project(mode,w,data);
  await stack('stack',coreStack,mode,w);
  await stack('project_tools',projectTools,mode,w);
}

// Keep the accessible README text in sync with the visible cards.
const descriptions={
  intro:['View the LinkedIn profile of Giovanni Palmiotto, Senior Full Stack .NET Developer & Data Engineer contact giovanni.palmiotto@outlook.com.',compactIntro,'AI and data for the greater good.'].join(' '),
  clinicflow:['ClinicFlow-AI.',...clinic,...features.map(([,title,copy])=>title+'. '+copy),'C#, .NET, Blazor, EF Core, SQL Server.'].join(' '),
  stack:describeStack(coreStack),
  project_tools:describeStack(projectTools)
};
for(const [file,name,copy,tech,status] of projects) {
  const title=status==='Live' ? name+' (live project)' : name+', '+status.toLowerCase();
  descriptions[file]=title+'. '+copy+' '+tech.split(/\s+·\s+/).join(', ')+(file==='olimpico'?', Python, FFmpeg':'')+'.';
}
const readme=path.join(root,'README.md');
const current=await fs.readFile(readme,'utf8');
const updated=current.replace(/(src="assets\/refined\/(\w+)-phone\.webp"[^>]*?\balt=")[^"]*"/g, (match,prefix,key)=>{
  if(!descriptions[key]) return match;
  return prefix+descriptions[key].replaceAll('&','&amp;').replaceAll('"','&quot;')+'"';
});
if(updated!==current) await fs.writeFile(readme,updated);
