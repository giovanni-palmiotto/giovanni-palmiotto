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
const blue='#a3c6f7', base='#111922', edge='#2b3746';
const widths = {desktop:846, medium:536, phone:320};
const cardRadius=12, tileRadius=8;
const compactPadding=20, widePadding=24, panelPadding=12;
const columnGap=12, rowGap=16, tileGap=8;
// GitHub’s inline image baseline supplies the last few pixels of the row gap.
const imageRowPadding=12;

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
const border=(x,y,w,h,radius)=>rect(x+.5,y+.5,w-1,h-1,'none',radius-.5,edge);
const rule=(x,y,width)=>rect(x,y,width,1,edge);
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
  const source=sharp(path.join(root,'assets/backgrounds',name+'.jpg'));
  // Center the portrait crop on the cab, which sits left of the panorama's midpoint.
  if(name==='railworks' && w<h){
    const {width,height}=await source.metadata();
    source.extract({left:0,top:0,width:Math.round(width*.78),height});
  }
  const position=name==='railworks' && w>h?'north':'centre';
  const jpeg=await source.resize(w*2,h*2,{position}).modulate({saturation,brightness}).jpeg({quality:94}).toBuffer();
  return `<image x="${x}" y="${y}" width="${w}" height="${h}" href="data:image/jpeg;base64,${jpeg.toString('base64')}"/>`;
}
async function save(name,w,h,content,{separate=false,rightGap=0,bottomGap=0}={}){
  const canvasWidth=w+rightGap, canvasHeight=h+bottomGap;
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${canvasWidth*2}" height="${canvasHeight*2}" viewBox="0 0 ${canvasWidth} ${canvasHeight}">
    <clipPath id="frame">${rect(0,0,w,h,'white',cardRadius)}</clipPath>
    ${separate?content:`<g clip-path="url(#frame)">${rect(0,0,w,h,base)}${content}</g>${border(0,0,w,h,cardRadius)}`}</svg>`;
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
      const splitTerm=/ (Landwasser Viaduct|Spiral Tunnels|express train|working signals|sculpted terrain|11 layouts|Café Olimpico|intake forms|tower crane|data warehouses|patient care|medical image|clinical data|wire circuits|public skating|practice management|chest X-ray|3D map|clinical content|AI features|and developed|chest X-rays|power outages|billing and|designed and|over every|fire calls|311 requests|air quality|snow removal|clinical systems|administrative work|three priorities)\b/i.test(' '+words[j-1]+' '+words[j]);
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
const intro='15+ years developing practice management platforms, clinical applications, and data integration systems for healthcare.';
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
// Each row shares a desktop height and gutter, regardless of project status.
const liveSoftware=[
["montreal","Montréal Live","Live interactive 3D map of Montréal featuring STM bus routes, métro lines, service status and upcoming arrivals. Includes BIXI availability, roadwork, power outages, skating conditions, weather, air quality, snow removal, parking, towing and city notices.","TypeScript  ·  Google Maps  ·  GIS","Live"],
["patinlibre","Patin Libre Montréal","Live public skating guide consolidating schedules from La Ville de Montréal’s individual arena websites. Includes search filters by borough, arena, date and time, along with outdoor rink conditions, admission fees, closures and municipal notices.","C#  ·  ASP.NET Core  ·  JavaScript","Live"],
["nicoblocks","NicoBlocks","3D STEM game for children ages 7–12 featuring LEGO™-style interlocking building blocks, electrical circuits, lights and motors. Includes guided challenges exploring mechanical and electrical principles through hands-on experimentation.","Three.js · Rapier · WebGL · Vite","Live"],
];
const upcomingSoftware=[
["assethangar","Asset Hangar","Digital asset manager for Blender and Unreal Engine that organizes 3D models, textures and audio files in a searchable local library. Includes interactive previews, duplicate detection, batch renaming, usage history and AI-assisted imports.","C#  ·  Blazor Hybrid  ·  SQLite","In development"],
["tether","Tether","Personal organizer for individuals with ADHD, featuring an interactive calendar, notes, appointment reminders, daily routines and recurring household tasks. AI breaks tasks into small steps and uses guided conversation to help users get started.","C#  ·  Blazor  ·  .NET MAUI","In development"],
];
const creativeProjects=[
["olimpico","Café Olimpico","Interactive 3D diorama of Café Olimpico in Montréal’s Mile End, featuring a guided café tour covering the interior, terrace and surrounding streets. Includes dynamic lighting, simulated snowfall, street traffic and a jazzy soundtrack.","TypeScript · Three.js · WebGL 2","Live"],
["railworks","Worldscale Railworks","3D model railway simulator with 11 layouts. Drive an express train across Switzerland’s Landwasser Viaduct or haul freight through Canada’s Spiral Tunnels. Build your own railway with sculpted terrain, bridges and working signals.","TypeScript · Three.js · WebGL 2 · Vite","Coming soon"]
];
const projectRows=[liveSoftware,upcomingSoftware,creativeProjects];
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
  const x=wide?widePadding:compactPadding, split=544;
  const summaryWidth=wide?split-2*x:w-2*x;
  const summary=wrap(intro,summaryWidth,phone?13.8:14.1,425);
  const summaryY=phone?157:142, leading=phone?19.4:20.7;
  const divider=Math.round(summaryY+(summary.split('|').length-1)*leading+x);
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
  s+=lines(summary,x,summaryY,summaryWidth,phone?13.8:14.1,leading,body,425,7);
  if(wide) {
    const inset=x;
    s+=rect(split,2,w-split,h-2,'#0e1620')+rect(split,2,1,h-2,edge);
    const facts=[['FOCUS','Applied AI in healthcare'],['ETHOS','AI and data for the greater good'],['EMAIL']];
    const rowHeight=h/facts.length;
    facts.forEach(([title,value],i)=>{
      const center=(i+.5)*rowHeight;
      if(i) s+=rule(split+inset,i*rowHeight,w-split-2*inset);
      s+=label(title,split+inset,center-8,muted,10.6);
      s+=title==='EMAIL'
        ? emailRow(split+inset,center+12.5,12.2,white,580,-.18,w-inset-41,35)
        : text(value,split+inset,center+12.5,14.1,i===1?'#b5eadf':white,580,-.18);
    });
  }else{
    s+=rule(x,divider,w-2*x);
    s+=text('AI and data for the greater good',x,divider+27,14.1,teal,600,-.13);
    s+=emailRow(x,divider+48,phone?11.3:12.6,body,470,0,w-x-37,32);
  }
  await save('intro-'+mode,w,h,s);
}

async function flagship(mode,w){
  const phone=mode==='phone', wide=mode==='desktop';
  const x=wide?widePadding:compactPadding, side=wide?470:w;
  const size=phone?14:wide?14.6:14.4, leading=20;
  const titleY=phone?76:80, textWidth=side-2*x;
  let paragraphY=titleY+30, description='';
  for(const paragraph of clinic){
    const rows=wrap(paragraph,textWidth,size,435);
    description+=lines(rows,x,paragraphY,textWidth,size,leading,'#dce3ec',435);
    paragraphY+=rows.split('|').length*leading+columnGap;
  }
  const techY=paragraphY-8, footerRule=techY+(phone?22:34);
  const linkY=footerRule+26, leftHeight=linkY+x+4;
  const kx=wide?side+x:x, featureWidth=w-kx-x-28;
  const featureSize=phone?13.2:13.6;
  const featureLeading=18, featureFirstTitle=x+40;
  const featureCopy=features.map(([, ,copy])=>wrap(copy,featureWidth,featureSize,420));
  const featureLines=Math.max(...featureCopy.map(copy=>copy.split('|').length));
  const featureStride=60+(featureLines-1)*featureLeading;
  const featureHeight=featureFirstTitle+(features.length-1)*featureStride+20+(featureLines-1)*featureLeading+x+4;
  const h=wide?Math.max(leftHeight,featureHeight):leftHeight+featureHeight;
  const imageHeight=wide?h:leftHeight, featureTop=wide?0:leftHeight;
  let s=await photo('clinicflow',0,0,side,imageHeight,.62,.93);
  s+=gradient('shade',[[0,'#091320',.97],[.46,'#091320',.81],[1,'#091320',.47]])+rect(0,0,side,imageHeight,'url(#shade)');
  s+=gradient('v',[[0,'#091320',.05],[.64,'#091320',.25],[1,'#091320',.98]],false)+rect(0,0,side,imageHeight,'url(#v)');
  s+=icon('pulse',x,18,20,blue)+label(phone?'PRACTICE MANAGEMENT · EMR':'PRACTICE MANAGEMENT · EMR · APPLIED AI',x+28,32,blue,10.7);
  s+=text('ClinicFlow-AI',x,titleY,phone?28:33,white,665,-1)+description;
  if(phone) s+=text('C#  ·  .NET  ·  Blazor  ·  EF Core  ·  SQL Server',x,techY+5,12.1,blue,540);
  else s+=chips(['C#','.NET','Blazor','EF Core','SQL Server','Applied AI'],x,techY,11.8);
  const footerShift=wide?h-leftHeight:0;
  s+=rule(x,footerRule+footerShift,textWidth);
  s+=text('clinicflow-ai.dev',x,linkY+footerShift,13.2,blue,'mono')+icon('arrow',x+141,linkY+footerShift-13,16,blue);
  if(wide) s+=rect(side,0,1,h,edge);
  else s+=rule(0,leftHeight,w);
  const ky=featureTop+x+8;
  s+=label('KEY CAPABILITIES',kx,ky,'#b6c6e0',11.2);
  s+=icon('pulse',w-x-23,ky-15,23,'#7799ba');
  features.forEach(([name,title],i)=>{
    const py=featureTop+featureFirstTitle+i*featureStride;
    if(i) s+=rule(kx,py-26,w-kx-x);
    s+=icon(name,kx,py-14,18,blue)+text(title,kx+28,py,14.3,white,610,-.2);
    s+=lines(featureCopy[i],kx+28,py+20,featureWidth,featureSize,featureLeading,body,420,3);
  });
  await save('clinicflow-'+mode,w,h,s);
}

function projectLayout(mode,width,row,[,,copy]){
  const desktop=mode==='desktop', sideBySide=mode==='medium', creative=row===creativeProjects;
  const columns=desktop?row.length:1;
  const w=(width-(columns-1)*columnGap)/columns;
  const imageW=sideBySide?172:w;
  const px=sideBySide?imageW+compactPadding:compactPadding;
  const bannerHeight=desktop?(creative?166:106):(creative?136:94);
  const titleY=sideBySide?compactPadding+22:bannerHeight+(desktop?10:-14);
  const available=w-px-compactPadding, size=desktop?13.8:14.4;
  const rows=wrap(copy,available,size);
  const textY=titleY+28, leading=20, footerHeight=48;
  const height=textY+(rows.split('|').length-1)*leading+compactPadding+footerHeight;
  return {desktop,sideBySide,w,imageW,bannerHeight,px,titleY,available,size,rows,textY,leading,footerHeight,height};
}

async function project(mode,row,data,layout,h){
  const [file,name,,tech,status]=data;
  const {desktop,sideBySide,w,imageW,px,titleY,available,size,rows,textY,leading,footerHeight}=layout;
  const live=status==='Live', linked=live || status==='Coming soon';
  const imageH=sideBySide?h:layout.bannerHeight;
  const saturation=({assethangar:.48,olimpico:.84,railworks:.95,nicoblocks:.6})[file] ?? .75;
  const background=desktop&&file==='assethangar'?'assethangar-wide':file;
  let s=await photo(background,0,0,imageW,imageH,saturation,file==='montreal'?1.32:.9);
  const fade=sideBySide?[[0,base,.03],[.68,base,.03],[1,base,1]]:
    row===creativeProjects?[[0,base,.04],[.57,base,.08],[desktop?1:.87,base,1]]:
    [[0,base,desktop?.08:.32],[.4,base,desktop?.12:.57],[1,base,1]];
  s+=gradient('image',fade,sideBySide);
  s+=rect(0,0,imageW,imageH,'url(#image)');
  // Narrow the development pill on phones before shrinking a long title below 18px.
  const badgeMax=Math.floor(available-tileGap-measure(name,18,650,-.53));
  const badgeWidth=live ? 49 : Math.min(desktop?100:115,badgeMax);
  const badgeSize=linked && !live ? 10.4 : 10.8;
  if(badgeWidth<measure(status,badgeSize,530)+(linked?26:12)) throw Error('Status too wide: '+name);
  const left=w-compactPadding-badgeWidth;
  const titleMax=sideBySide?21:19.5, titleWidth=left-px-tileGap;
  let titleSize=titleMax;
  while(measure(name,titleSize,650,-.53)>titleWidth) titleSize-=.25;
  if(titleSize<18) throw Error('Title overlaps status: '+name);
  s+=text(name,px,titleY,titleSize,white,650,-.53);
  s+=rect(left,titleY-18,badgeWidth,22,live?'#103326':'#1c2733',11,live?'#286848':'#334252');
  const ink=live?'#80e8ac':linked?blue:body;
  s+=text(status,left+badgeWidth/2-(linked?7:0),titleY-3,badgeSize,ink,530,0,'center');
  if(linked) s+=icon('arrow',left+badgeWidth-19,titleY-14,14,ink);
  s+=lines(rows,px,textY,available,size,leading,body,430);
  s+=rule(px,h-footerHeight,available);
  const techSize=desktop?11.5:12.3;
  const footer=desktop&&file==='olimpico'?tech+' · Python · FFmpeg':tech;
  if(measure(footer,techSize,'mono',-.09)>available) throw Error('Stack exceeds card width: '+name);
  s+=text(footer,px,h-compactPadding,techSize,blue,'mono',-.09);
  const hasNeighbor=row.at(-1)[0]!==file;
  await save(`${file}-${mode}`,w,h,s,{
    rightGap:desktop&&hasNeighbor?columnGap:0,
    bottomGap:row===liveSoftware||(!desktop&&hasNeighbor)?imageRowPadding:0
  });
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
  const tile=30, inset=panelPadding;
  const main=logos[0],badgeWidth=measure(vendor,10.4,520)+(brand?32:18);
  const clip='clip'+id;
  let s=gradient('tint'+id,[[0,shade],[.86,'#0e141f']]);
  s+='<clipPath id="'+clip+'">'+rect(x,y,w,h,'white',tileRadius)+'</clipPath>';
  s+='<g clip-path="url(#'+clip+')">'+rect(x,y,w,h,'url(#tint'+id+')');
  // Keep the opaque square backgrounds of package icons out of the watermark.
  if(main==='anglesharp'||main==='mcp'){
    const mask='disc'+id;
    s+='<clipPath id="'+mask+'">'+dot(x+w-41,y+62,55,'white')+'</clipPath>';
    s+='<g clip-path="url(#'+mask+')">'+mark(main,x+w-99,y+4,116,.075)+'</g>';
  }else s+=mark(main,x+w-99,y+4,116,main==='openai' ? .08 : .105);
  logos.forEach((key,i)=>{
    const left=x+inset+i*(tile+6), top=y+tileGap+2;
    s+=rect(left,top,tile,tile,'#f8f9ff',6)+(key==='openai'?mark(key,left+.5,top+.5,tile-1):mark(key,left+4,top+4,tile-8));
  });
  if(vendor){
    const bx=x+w-inset-badgeWidth,by=y+tileGap+2+(tile-19)/2;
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
  return s+'</g>'+border(x,y,w,h,tileRadius);
}
async function stack(file,groups,mode,w){
  const wide=mode==='desktop', mid=mode==='medium';
  const gap=wide?columnGap:rowGap, cw=wide?(w-(groups.length-1)*gap)/groups.length:w;
  const columns=mid?2:1, tileH=73, gridY=42;
  const gridBottom=rows=>gridY+Math.ceil(rows/columns)*(tileH+tileGap)-tileGap;
  const panelHeight=({rows})=>gridBottom(rows.length)+panelPadding;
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
    const [accent,...shades]=colors[i],tw=(cw-2*panelPadding-tileGap*(columns-1))/columns;
    s+=gradient('panel'+i,[[0,'#1b2634'],[1,'#101721']],false);
    s+=rect(x,y,cw,ch,'url(#panel'+i+')',cardRadius)+border(x,y,cw,ch,cardRadius);
    s+=text(title,x+panelPadding,y+27,15.8,accent,635,-.24);
    rows.forEach((row,j)=>{
      const col=j%columns, line=Math.floor(j/columns);
      s+=technologyTile(row,'row'+i+j,x+panelPadding+col*(tw+tileGap),y+gridY+line*(tileH+tileGap),tw,tileH,shades[j]);
    });
    offsetY+=ch+gap;
  });
  await save(file+'-'+mode,w,height,s,{separate:true});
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
  for(const row of projectRows){
    const layouts=row.map(data=>projectLayout(mode,w,row,data));
    const height=Math.max(...layouts.map(layout=>layout.height));
    for(const [i,data] of row.entries()) await project(mode,row,data,layouts[i],height);
  }
  await stack('stack',coreStack,mode,w);
  await stack('project_tools',projectTools,mode,w);
}

// Keep the accessible README text in sync with the visible cards.
const descriptions={
  intro:['View the LinkedIn profile of Giovanni Palmiotto, Senior Full Stack .NET Developer & Data Engineer contact giovanni.palmiotto@outlook.com.',intro,'AI and data for the greater good.'].join(' '),
  clinicflow:['ClinicFlow-AI.',...clinic,...features.map(([,title,copy])=>title+'. '+copy),'C#, .NET, Blazor, EF Core, SQL Server.'].join(' '),
  stack:describeStack(coreStack),
  project_tools:describeStack(projectTools)
};
for(const [file,name,copy,tech,status] of projectRows.flat()) {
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
