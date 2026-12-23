// Run npm ci and npm run build in tools/. No font services or browser required.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { create } from 'fontkit';
import woff2 from 'wawoff2';
import sharp from 'sharp';
import { cardInset, detailGap, gutter, rasterScale } from './profile_spacing.mjs';
import { profileType } from './profile_type.mjs';
const tools = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(process.argv[2] || path.join(tools, '..'));
const output = path.join(root,'assets','refined');
await fs.mkdir(output,{recursive:true});
const readFont = async name => create(Buffer.from(await woff2.decompress(
  await fs.readFile(path.join(tools,'node_modules/@fontsource-variable/'+name+'/files/'+name+'-latin-wght-normal.woff2'))
)));
const sans = await readFont('inter'), mono = await readFont('jetbrains-mono');
const fonts = new Map();
const base='#111922', edge='#2b3746';
const widths = {desktop:846, medium:536, phone:320};
const cardRadius=12, tileRadius=8;
const bodyLeading=20;

function shape(str,{size,weight,family='sans',tracking=0}) {
  const key=family+':'+weight;
  if (!fonts.has(key)) fonts.set(key,(family==='mono'?mono:sans).getVariation({wght:weight}));
  const face=fonts.get(key);
  const run=face.layout(str);
  const {glyphs, positions}=run;
  const factor=size/face.unitsPerEm, gap=tracking/factor;
  const width=(positions.reduce((total,p)=>total+p.xAdvance+gap,0)-gap)*factor;
  return {run, glyphs, positions, factor, width, gap};
}
const measure=(str,style)=>shape(str,style).width;
function textCenterAboveBaseline(str,style){
  const {run,factor}=shape(str,style);
  const {minY,maxY}=run.bbox;
  return (minY+maxY)*factor/2;
}
const group=(x,y,s,content)=>`<g transform="translate(${x} ${y}) scale(${s})">${content}</g>`;
const rect=(x,y,w,h,c,r=0,stroke='none')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${stroke}"/>`;
const border=(x,y,w,h,radius)=>rect(x+.5,y+.5,w-1,h-1,'none',radius-.5,edge);
const rule=(x,y,width)=>rect(x,y,width,1,edge);
const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const stroke=(d,c,t=1.7)=>`<path d="${d}" stroke="${c}" stroke-width="${t}" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`;
function text(str,x,y,style,align='start'){
  const {glyphs, positions, factor,width,gap}=shape(str,style);
  if(align==='end') x-=width;
  if(align==='center') x-=width/2;
  let left=0;
  const paths=glyphs.map((g,i)=>{
    const p=positions[i];
    const part=`<path transform="translate(${left+p.xOffset} ${p.yOffset})" d="${g.path.toSVG()}"/>`;
    left+=p.xAdvance+gap;
    return part;
  });
  return `<g fill="${style.color}" transform="translate(${x} ${y}) scale(${factor} ${-factor})">${paths.join('')}</g>`;
}
// Deliberate line breaks keep technical terms intact and avoid dangling words.
function lines(str,x,y,w,max=10) {
  const rows=str.split('|');
  if(rows.length>max) throw Error('Too many lines: '+str);
  return rows.map((row,i)=>{
    if(row.trim().split(/\s+/).length<3) throw Error('Short line: '+row);
    const width=measure(row,profileType.body);
    if(width>w) throw Error('Line exceeds available width by '+Math.ceil(width-w)+' px: '+row);
    return text(row,x,y+i*bodyLeading,profileType.body);
  }).join('');
}
const paths={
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
const icon=(name,x,y,size=18,c=profileType.eyebrow.color)=>group(x,y,size/24,stroke(paths[name],c,1.9));
const liveBadgeWidth=50, statusHeight=22;
function statusBadge(status,x,centerY,w){
  const live=status==='Live', style=live?profileType.live:profileType.metadata;
  const y=centerY-statusHeight/2;
  const textY=centerY+textCenterAboveBaseline(status,style);
  return rect(x,y,w,statusHeight,live?'#103326':'#1c2733',statusHeight/2,live?'#286848':'#334252')+
    text(status,x+w/2-(live?7:0),textY,style,'center')+
    (live?icon('arrow',x+w-19,centerY-7,14,style.color):'');
}
function chips(values,x,y){
  const style=profileType.metadata;
  return values.map(value=>{
    const w=measure(value,style)+15;
    const textY=y+12+textCenterAboveBaseline(value,style);
    const result=rect(x+.5,y+.5,w-1,23,'#192637',5,'#304258')+text(value,x+w/2,textY,style,'center');
    x+=w+detailGap;
    return result;
  }).join('');
}
function gradient(id,colors,across=true){
  return `<linearGradient id="${id}" x2="${across?1:0}" y2="${across?0:1}">`+
    colors.map(([offset,color,alpha=1])=>`<stop offset="${offset}" stop-color="${color}" stop-opacity="${alpha}"/>`).join('')+`</linearGradient>`;
}
async function photo(name,x,y,w,h,saturation=.72,brightness=.9){
  const file=name==='famquest'?(w<h?'famquest-portrait.webp':'famquest.webp'):
    name+(name==='worldscale_railworks'||name==='nicoblocks'?'.png':'.jpg');
  const source=sharp(path.join(root,'assets/backgrounds',file));
  // Keep the skyline, skaters and family in view when cropping wide banners.
  const focus=name==='famquest'?(w<h?.78:.81):w>h?({montreal:.70,patinlibre:.72})[name]:undefined;
  if(focus!==undefined){
    const {width,height}=await source.metadata();
    const cropHeight=Math.min(height,Math.round(width*h/w));
    const top=Math.round((height-cropHeight)*focus);
    source.extract({left:0,top,width,height:cropHeight});
  }
  // Center the portrait crop on the cab, which sits left of the panorama's midpoint.
  if(name==='worldscale_railworks' && w<h){
    const {width,height}=await source.metadata();
    source.extract({left:0,top:0,width:Math.round(width*.78),height});
  }
  const position=name==='worldscale_railworks' && w>h?'north':'centre';
  const png=await source.resize(w*rasterScale,h*rasterScale,{position}).modulate({saturation,brightness}).png().toBuffer();
  return `<image x="${x}" y="${y}" width="${w}" height="${h}" href="data:image/png;base64,${png.toString('base64')}"/>`;
}
async function save(name,w,h,content,{separate=false,rightGap=0,bottomGap=0}={}){
  const canvasWidth=w+rightGap, canvasHeight=h+bottomGap;
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${canvasWidth*rasterScale}" height="${canvasHeight*rasterScale}" viewBox="0 0 ${canvasWidth} ${canvasHeight}">
    <clipPath id="frame">${rect(0,0,w,h,'white',cardRadius)}</clipPath>
    ${separate?content:`<g clip-path="url(#frame)">${rect(0,0,w,h,base)}${content}</g>${border(0,0,w,h,cardRadius)}`}</svg>`;
  const raster=sharp(Buffer.from(svg));
  await raster.clone().webp({lossless:true,exact:true,effort:6}).toFile(path.join(output,name+'.webp'));
  if(process.env.PROFILE_MASTER_DIR){
    await raster.png().toFile(path.join(process.env.PROFILE_MASTER_DIR,`${name}-${rasterScale}x.png`));
  }
}
// Find balanced, font-measured lines without one- or two-word fragments.
function wrap(copy,width) {
  const words=copy.split(' '), n=words.length;
  const best=Array(n+1);
  best[n]={cost:0,rows:[]};
  for(let i=n-3;i>=0;i--){
    for(let j=i+3;j<=n;j++){
      if(!best[j]) continue;
      const line=words.slice(i,j).join(' '), used=measure(line,profileType.body);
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
const clinicTech=['C#','.NET','Blazor','EF Core','SQL Server'];
const clinicBadges=['EMR','Applied AI'];
const features=[
["voice","AI Scribe","Converts clinical dictation into SOAP notes."],
["scan","Medical Imaging AI","Analyzes X-rays, highlights findings and drafts imaging reports."],
["review","Clinical Decision Support","Screens for drug interactions and allergies, with prescribing recommendations."],
["db","Patient Summaries","Summarizes diagnoses, medications, allergies and recent encounters before each visit."]
];
// Each row shares a desktop height and gutter, regardless of project status.
const liveSoftware=[
["montreal","Montréal Live","Live interactive 3D map of Montréal with STM routes and service status, BIXI availability, roadwork, weather, power outages, skating conditions, snow removal updates, towing and city notices.","TypeScript · Google Maps · GIS","Live"],
["patinlibre","Patin Libre Montréal","Live public skating guide consolidating schedules from La Ville de Montréal’s individual arena websites. Includes searching by arena or borough and viewing outdoor rink conditions.","C# · ASP.NET Core · JavaScript","Live"],
];
const interactive3D=[
["olimpico","Café Olimpico","Interactive 3D diorama of Café Olimpico in Montreal’s Mile End. Take a guided tour, create a personalized postcard and watch the winning kick from the 2006 World Cup final.","TypeScript · Three.js · WebGL 2","Live"],
];
const games=[
["worldscale_railworks","Worldscale Railworks","Immersive 3D model railway simulator with 14 beautifully crafted layouts featuring real-world routes. Design custom railways, sculpt terrain, assemble trains and watch it all come to life.","TypeScript · Three.js · WebGL 2 · Vite","Live"],
["famquest","FamQuest","Interactive collection of family games spanning arcade racing, sports, trivia and puzzles. Features customizable characters, personalized challenges and local and online multiplayer.","C# · .NET 10 · Blazor WebAssembly · JavaScript","Live"],
["nicoblocks","NicoBlocks","3D STEM game for children (7–12) with LEGO™-style building blocks. Explores mechanical and electrical principles through guided, hands-on challenges.","Three.js · Rapier · WebGL · Vite","Live"],
];
const projectRows=[liveSoftware,interactive3D,games];
const coreStack = [
  {
    title: 'Backend',
    rows: [
      ['.NET · C# · ASP.NET Core',['dotnet','csharp'],'Microsoft'],
      ['SQL Server · SSIS',['sqlserver','ssis'],'Microsoft'],
      ['EF Core',['efcore'],'Microsoft']
    ]
  },
  {
    title: 'Frontend',
    rows: [
      ['Blazor · Syncfusion',['blazor','sf-mark'],'Web UI'],
      ['TypeScript · JavaScript',['typescript','javascript'],'Web'],
      ['WPF',['windows11'],'Microsoft']
    ]
  },
  {
    title: 'AI Tools',
    rows: [
      ['Codex',['openai'],'OpenAI'],
      ['Claude Code',['claude'],'Anthropic','anthropic-light'],
      ['AI Studio · Antigravity',['aistudio','antigravity'],'Google','co-google']
    ]
  }
];

const linkedInBadge='data:image/png;base64,'+(await fs.readFile(path.join(root,'assets','LinkedIn-Credit','LinkedIn Credit - Midnight Teal Badge.png'))).toString('base64');

// Match the card breakpoints while keeping section artwork transparent in both themes.
const sections=[
  ['selected-work','Selected Work','#7ee1ce','#087963',
    'M4 7H20Q22 7 22 9V19Q22 21 20 21H4Q2 21 2 19V9Q2 7 4 7ZM8 7V5Q8 3 10 3H14Q16 3 16 5V7M2 11L10 14H14L22 11M12 13V16'],
  ['interactive-3d','Interactive 3D','#80bfff','#1466ae',
    'M12 1.7 21.5 7V17L12 22.3 2.5 17V7ZM2.5 7 12 12.3 21.5 7M12 12.3V22.3M7.2 4.4 16.8 9.6'],
  ['games','Games','#b3a1ff','#7043c3',
    'M7 5H17C20 5 21 8 22 14L22.5 17C23 20 19.9 21 18 19L15.3 16H8.7L6 19C4.1 21 1 20 1.5 17L2 14C3 8 4 5 7 5ZM5 10.6H9.5M7.25 8.4V12.8M15 11.8h.2M18 9.2h.2'],
  ['tech-stack','Tech Stack','#ffbd80','#a44c09',
    'M1.5 7 12 2 22.5 7 12 12ZM1.5 12 12 17 22.5 12M1.5 17 12 22 22.5 17'],
];
async function sectionHeaders(mode,w){
  for(const [id,label,darkAccent,lightAccent,outline] of sections){
    for(const theme of ['dark','light']){
      const dark=theme==='dark', accent=dark?darkAccent:lightAccent;
      const style={size:mode==='phone'?20:23,weight:650,tracking:-.7,color:dark?'#f0f6fc':'#1f2328'};
      const start=48+measure(label,style)+18;
      if(start>=w) throw Error('Section label too wide: '+label);
      const content=rect(.5,.5,35,35,accent+'16',10,accent+'55')+
        group(7.5,7.5,.875,stroke(outline,accent,1.85))+
        text(label,48,18+textCenterAboveBaseline(label,style),style)+
        gradient('line',[[0,accent,.5],[1,accent,.05]])+
        rect(start,18,w-start,1,'url(#line)');
      await save(`section-${id}-${theme}-${mode}`,w,36,content,{separate:true});
    }
  }
}

async function heading(mode,w) {
  const phone=mode==='phone',wide=mode==='desktop';
  const x=cardInset, split=544;
  const summaryWidth=wide?split-2*x:w-2*x;
  const summary=wrap(intro,summaryWidth);
  const roleShift=phone?10:12;
  const summaryY=(phone?157:142)-roleShift;
  const divider=summaryY+(summary.split('|').length-1)*bodyLeading+4+x;
  const badgeWidth=wide?224:phone?238:220;
  const badgeHeight=badgeWidth*80/260;
  const factHeight=38+2*gutter;
  const compactRowHeight=(phone?18:badgeHeight)+2*gutter;
  const h=Math.ceil(wide?Math.max(divider,2*factHeight+badgeHeight+2*gutter):
    divider+compactRowHeight+(phone?badgeHeight+2*gutter:0));
  let s=gradient('tint',[[0,'#131e28'],[1,'#101722']])+rect(0,0,w,h,'url(#tint)');
  s+=gradient('rule',[[0,'#45bfb3'],[.6,'#588aca'],[1,'#588aca',.03]])+rect(0,0,w,2,'url(#rule)');
  const category=phone?'HEALTHCARE SOFTWARE · APPLIED AI':'HEALTHCARE SOFTWARE · DATA ENGINEERING · APPLIED AI';
  s+=text(category,x,x+10,profileType.eyebrow);
  s+=text('Giovanni Palmiotto',x-1,phone?70:72,profileType.display);
  if(phone){
    s+=text('Senior Full Stack .NET',x,103-roleShift,profileType.subtitle);
    s+=text('Developer & Data Engineer',x,125-roleShift,profileType.subtitle);
  }else{
    s+=text('Senior Full Stack .NET Developer & Data Engineer',x,108-roleShift,profileType.subtitle);
  }
  s+=lines(summary,x,summaryY,summaryWidth,7);
  if(wide) {
    const inset=x;
    s+=rect(split,2,w-split,h-2,'#0e1620')+rect(split,2,1,h-2,edge);
    const facts=[['FOCUS','Applied AI in healthcare'],['ETHOS','AI and data for the greater good']];

    facts.forEach(([title,value],i)=>{
      const center=(i+.5)*factHeight;
      s+=rule(split+inset,(i+1)*factHeight,w-split-2*inset);
      s+=text(title,split+inset,center-6,profileType.eyebrow);
      s+=text(value,split+inset,center+14,profileType.body);
    });
  }else{
    s+=rule(x,divider,w-2*x);
    s+=text('AI and data for the greater good',x,divider+compactRowHeight/2+5,profileType.body);
    if(phone) s+=rule(x,divider+compactRowHeight,w-2*x);
    else s+=rect(w-x-badgeWidth-gutter,divider+gutter,1,compactRowHeight-2*gutter,edge);
  }
  // Center the badge within its own section at each breakpoint.
  const centerX=wide?(split+w)/2:phone?w/2:w-x-badgeWidth/2;
  const badgeTop=wide?(2*factHeight+h-badgeHeight)/2:phone?divider+compactRowHeight+gutter:divider+gutter;
  s+=`<image href="${linkedInBadge}" x="${centerX-badgeWidth/2}" y="${badgeTop}" width="${badgeWidth}" height="${badgeHeight}"/>`;
  await save('intro-'+mode,w,h,s,{bottomGap:gutter});
}

async function flagship(mode,w){
  const phone=mode==='phone', wide=mode==='desktop';
  const x=cardInset, side=wide?470:w;
  const titleY=phone?76:80, textWidth=side-2*x;
  const title='ClinicFlow-AI';
  const titleCenter=titleY-textCenterAboveBaseline(title,profileType.display);
  let paragraphY=titleY+30, description='';
  for(const paragraph of clinic){
    const rows=wrap(paragraph,textWidth);
    description+=lines(rows,x,paragraphY,textWidth);
    paragraphY+=(rows.split('|').length-1)*bodyLeading+4+gutter+profileType.body.size;
  }
  const techRuleY=paragraphY-profileType.body.size;
  const techY=techRuleY+1+gutter;
  const mobileBadgeOffset=16+detailGap;
  const leftHeight=techY+(phone?mobileBadgeOffset:0)+24+x;
  const kx=wide?side+x:x, featureInset=18+detailGap;
  const featureWidth=w-kx-x-featureInset;
  const headingHeight=14, titleToCopy=20;
  const rowGap=2*gutter+1;
  const featureRows=features.map(([name,title,copy])=>{
    const rows=wrap(copy,featureWidth);
    const height=headingHeight+titleToCopy+(rows.split('|').length-1)*bodyLeading+4;
    return {name,title,rows,height};
  });
  const featureStart=x+headingHeight+gutter;
  const featureHeight=featureStart+featureRows.reduce((sum,row)=>sum+row.height,0)+rowGap*(featureRows.length-1)+x;
  const h=wide?Math.max(leftHeight,featureHeight):leftHeight+featureHeight;
  const imageHeight=wide?h:leftHeight, featureTop=wide?0:leftHeight;
  let s=await photo('clinicflow',0,0,side,imageHeight,.62,.93);
  s+=gradient('shade',[[0,'#091320',.97],[.46,'#091320',.81],[1,'#091320',.47]])+rect(0,0,side,imageHeight,'url(#shade)');
  s+=gradient('v',[[0,'#091320',.05],[.64,'#091320',.25],[1,'#091320',.98]],false)+rect(0,0,side,imageHeight,'url(#v)');
  s+=text('PRACTICE MANAGEMENT',x,x+10,profileType.eyebrow);
  s+=text(title,x,titleY,profileType.display)+description;
  s+=statusBadge('Live',side-x-liveBadgeWidth,titleCenter,liveBadgeWidth);
  s+=rule(x,techRuleY,textWidth);
  if(phone){
    s+=text(clinicTech.join(' · '),x,techY+12,profileType.metadata);
    s+=chips(clinicBadges,x,techY+mobileBadgeOffset);
  } else s+=chips([...clinicTech,...clinicBadges],x,techY);
  if(wide) s+=rect(side,0,1,h,edge);
  else s+=rule(0,leftHeight,w);
  const ky=featureTop+x+10;
  s+=text('KEY CAPABILITIES',kx,ky,profileType.eyebrow);
  let rowTop=featureTop+featureStart;
  featureRows.forEach(({name,title,rows,height},i)=>{
    if(i) s+=rule(kx,rowTop-gutter-1,w-kx-x);
    const baseline=rowTop+headingHeight;
    const iconY=baseline-textCenterAboveBaseline(title,profileType.subtitle)-9;
    s+=icon(name,kx,iconY)+text(title,kx+featureInset,baseline,profileType.subtitle);
    s+=lines(rows,kx+featureInset,baseline+titleToCopy,featureWidth,3);
    rowTop+=height+rowGap;
  });
  await save('clinicflow-'+mode,w,h,s);
}

function projectLayout(mode,width,row,[,,copy]){
  const desktop=mode==='desktop';
  const fullRow=desktop&&row.length===1;
  const sideBySide=mode==='medium'||fullRow;
  const columns=desktop?row.length:1;
  const w=(width-(columns-1)*gutter)/columns;
  // Align the text in a full row with the second card in a two-column row.
  const imageW=fullRow?(w+gutter)/2:sideBySide?172:w;
  const compact=desktop&&columns===3;
  const inset=compact?16:cardInset;
  const px=sideBySide?imageW+inset:inset;
  const bannerHeight=desktop&&!compact?166:136;
  const titleY=(sideBySide?0:bannerHeight)+cardInset+16;
  const available=w-px-inset;
  const rows=wrap(copy,available);
  const textY=titleY+gutter+13, footerHeight=1+gutter+15+cardInset;
  const height=textY+(rows.split('|').length-1)*bodyLeading+4+gutter+footerHeight;
  return {compact,inset,desktop,sideBySide,w,imageW,bannerHeight,px,titleY,available,rows,textY,footerHeight,height};
}

async function project(mode,row,data,layout,h){
  const [file,name,,tech,status]=data;
  const {compact,inset,desktop,sideBySide,w,imageW,px,titleY,available,rows,textY,footerHeight}=layout;
  const live=status==='Live';
  const imageH=sideBySide?h:layout.bannerHeight;
  const saturation=({olimpico:.84,famquest:.93,worldscale_railworks:.95,nicoblocks:1})[file] ?? .75;
  const brightness=({montreal:1.32,nicoblocks:1.03})[file] ?? .9;
  let s=await photo(file,0,0,imageW,imageH,saturation,brightness);
  const fade=sideBySide?[[0,base,.03],[.68,base,.03],[1,base,1]]:
    [[0,base,.04],[.57,base,.08],[desktop?1:.87,base,1]];
  s+=gradient('image',fade,sideBySide);
  s+=rect(0,0,imageW,imageH,'url(#image)');
  // Allow tighter title tracking on narrow cards while keeping the shared heading size.
  const headingStyle=compact?{...profileType.heading,size:19}:profileType.heading;
  const badgeMax=Math.floor(available-detailGap-measure(name,{...headingStyle,tracking:-1}));
  const badgeWidth=live ? liveBadgeWidth : Math.min(desktop?100:115,badgeMax);
  if(badgeWidth<measure(status,profileType.metadata)+(live?26:12)) throw Error('Status too wide: '+name);
  const left=w-inset-badgeWidth;
  const titleWidth=left-px-detailGap;
  const titleShape=shape(name,{...headingStyle,tracking:0});
  const titleTracking=Math.min(headingStyle.tracking,(titleWidth-titleShape.width)/Math.max(1,titleShape.positions.length-1));
  if(titleTracking< -1) throw Error('Title overlaps status: '+name);
  const titleStyle={...headingStyle,tracking:titleTracking};
  const titleCenter=titleY-textCenterAboveBaseline(name,titleStyle);
  s+=text(name,px,titleY,titleStyle);
  s+=statusBadge(status,left,titleCenter,badgeWidth);
  s+=lines(rows,px,textY,available);
  s+=rule(px,h-footerHeight,available);
  const footer=compact?tech.replace('WebAssembly','WASM'):desktop&&file==='olimpico'?tech+' · Python · FFmpeg':tech;
  if(measure(footer,profileType.metadata)>available) throw Error('Stack exceeds card width: '+name);
  s+=text(footer,px,h-cardInset-3,profileType.metadata);
  const hasNeighbor=row.at(-1)[0]!==file;
  await save(`${file}-${mode}`,w,h,s,{
    rightGap:desktop&&hasNeighbor?gutter:0,
    bottomGap:!desktop&&hasNeighbor?gutter:0
  });
}
// The technology marks are bundled locally for deterministic GitHub cards.
const marks=new Map();
async function prepareMarks(){
  const names=new Set(coreStack.flatMap(({rows})=>rows.flatMap(([,logos,,watermark])=>[...logos,watermark])).filter(Boolean));
  const pngMarks=new Set(['maui','anglesharp','cornerstone','fodicom','xunit','openiddict','mcp','aistudio','antigravity']);
  const colors={ffmpeg:'#007808',googlemaps:'#4285f4',scipy:'#4084ba'};
  for(const name of names){
    const file=path.join(root,'assets','stack',name+(pngMarks.has(name)?'.png':'.svg'));
    // Resolve the published light-theme colours for the static SVG renderer.
    let input=name==='openai' ? Buffer.from((await fs.readFile(file,'utf8'))
      .replace('var(--primary-fill)','#fff').replace('var(--secondary-fill)','#000')) : file;
    if(colors[name]) input=Buffer.from((await fs.readFile(file,'utf8')).replace('<svg ','<svg fill="'+colors[name]+'" '));
    const src=sharp(input,pngMarks.has(name)?{}:{density:440});
    const png=await src.resize(464,464,{fit:'contain',background:'#00000000'}).png().toBuffer();
    marks.set(name,'data:image/png;base64,'+png.toString('base64'));
  }
}
function mark(name,x,y,size,opacity=1){
  return `<image href="${marks.get(name)}" x="${x}" y="${y}" width="${size}" height="${size}" opacity="${opacity}"/>`;
}
function technologyTile([name,logos,vendor,watermark],id,x,y,w,h,shade){
  const tile=30, inset=gutter, logoGap=detailGap;
  const badgeWidth=measure(vendor,profileType.metadata)+18;
  const clip='clip'+id;
  let s=gradient('tint'+id,[[0,shade],[.86,'#0e141f']]);
  s+='<clipPath id="'+clip+'">'+rect(x,y,w,h,'white',tileRadius)+'</clipPath>';
  s+='<g clip-path="url(#'+clip+')">'+rect(x,y,w,h,'url(#tint'+id+')');
  if(watermark) s+=mark(watermark,x+w-99,y+4,116,.105);
  logos.forEach((key,i)=>{
    const left=x+inset+i*(tile+logoGap), top=y+inset;
    s+=rect(left,top,tile,tile,'#f8f9ff',6)+(key==='openai'?mark(key,left+.5,top+.5,tile-1):mark(key,left+4,top+4,tile-8));
  });
  if(vendor){
    const bx=x+w-inset-badgeWidth,by=y+inset+(tile-19)/2;
    const textY=by+9.5+textCenterAboveBaseline(vendor,profileType.metadata);
    const logoWidth=logos.length*tile+(logos.length-1)*logoGap;
    if(bx<x+inset+logoWidth+detailGap) throw Error('Badge overlaps logos: '+name);
    s+=rect(bx,by,badgeWidth,19,'#20293a',9.5,'#354051');
    s+=text(vendor,bx+9,textY,profileType.metadata);
  }
  if(measure(name,profileType.subtitle)>w-inset*2) throw Error('Tile title exceeds width: '+name);
  s+=text(name,x+inset,y+h-inset-3,profileType.subtitle);
  return s+'</g>'+border(x,y,w,h,tileRadius);
}
async function stack(file,groups,mode,w){
  const wide=mode==='desktop', mid=mode==='medium';
  const cw=wide?(w-(groups.length-1)*gutter)/groups.length:w;
  const columns=mid?2:1, tileH=30+3*gutter+16, gridY=18+2*gutter;
  const gridBottom=rows=>gridY+Math.ceil(rows/columns)*(tileH+gutter)-gutter;
  const panelHeight=({rows})=>gridBottom(rows.length)+gutter;
  const heights=groups.map(panelHeight);
  const height=wide?Math.max(...heights):heights.reduce((sum,value)=>sum+value,0)+gutter*(groups.length-1);
  const colors=[
    ['#302b50','#382531','#173635','#1d3452','#243047','#1b343c'],
    ['#24403d','#3c2b2c','#242744','#402728','#292f48','#21364a'],
    ['#302354','#163652','#262844','#3d3027','#1e3449','#213734']
  ];
  let s='', offsetY=0;
  groups.forEach(({title,rows},i)=>{
    const x=wide?i*(cw+gutter):0, y=wide?0:offsetY;
    const ch=heights[i];
    const shades=colors[i],tw=(cw-2*gutter-gutter*(columns-1))/columns;
    s+=gradient('panel'+i,[[0,'#1b2634'],[1,'#101721']],false);
    s+=rect(x,y,cw,ch,'url(#panel'+i+')',cardRadius)+border(x,y,cw,ch,cardRadius);
    s+=text(title,x+gutter,y+gutter+15,profileType.subtitle);
    rows.forEach((row,j)=>{
      const col=j%columns, line=Math.floor(j/columns);
      const loneTile=col===0&&j===rows.length-1;
      const tileWidth=loneTile?cw-2*gutter:tw;
      s+=technologyTile(row,'row'+i+j,x+gutter+col*(tw+gutter),y+gridY+line*(tileH+gutter),tileWidth,tileH,shades[j]);
    });
    offsetY+=ch+gutter;
  });
  await save(file+'-'+mode,w,height,s,{separate:true});
}

function describeStack(groups){
  return groups.map(({title,rows})=>{
    const names=rows.map(([name,,vendor])=>{
      const provider=['OpenAI','Anthropic','Google','Microsoft'].includes(vendor);
      return ((provider?vendor+' ':'')+name).replaceAll(' · ', ', ');
    });
    return title+'. '+names.join(', ')+'.';
  }).join(' ');
}
await prepareMarks();

for(const [mode,w] of Object.entries(widths)){
  await heading(mode,w);
  if(process.argv.includes('--intro-only')) continue;
  await sectionHeaders(mode,w);
  await flagship(mode,w);
  for(const row of projectRows){
    const layouts=row.map(data=>projectLayout(mode,w,row,data));
    const rowHeight=Math.max(...layouts.map(layout=>layout.height));
    for(const [i,data] of row.entries()){
      const layout=layouts[i];
      await project(mode,row,data,layout,layout.desktop?rowHeight:layout.height);
    }
  }
  await stack('stack',coreStack,mode,w);
}

if(process.argv.includes('--intro-only')) process.exit(0);

// Keep the accessible README text in sync with the visible cards.
const descriptions={
  intro:['View the LinkedIn profile of Giovanni Palmiotto, Senior Full Stack .NET Developer & Data Engineer.',intro,'AI and data for the greater good.'].join(' '),
  clinicflow:['ClinicFlow-AI (live project).',...clinic,...features.map(([,title,copy])=>title+'. '+copy),clinicTech.join(', ')+'.',clinicBadges.join(', ')+'.'].join(' '),
  stack:describeStack(coreStack)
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
