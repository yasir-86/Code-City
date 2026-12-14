'use strict';
const defaults=Object.fromEntries(Object.entries(choices).map(([k,v])=>[k,v[0]]));
defaults.theme="Pixel";
const display={...defaults};
const presets={
 Saver:{fps:'30',idle:'0',scale:'75',bloom:'Off',backdrop:'Near',streets:'Near',traffic:false},
 Balanced:{fps:'60',idle:'10',scale:'Auto',bloom:'Normal',backdrop:'Full',streets:'Full',traffic:true},
 Ultra:{fps:'120',idle:'15',scale:'125',bloom:'Bright',backdrop:'Full',streets:'Full',traffic:true}
};
const palettes={
 Nightline:['#42d6ff','#ad80ff','#4bffda','#638aff','#ff65d4','#63ceff','#c68aff','#36edff'],
 Lagoon:['#21eeef','#67ffbc','#50c4ff','#34b9bf','#50ffc4','#67edff','#209ffa','#58ebcd'],
 Candy:['#fb63cc','#c4a1ff','#ffa6db','#716fff','#ec56fd','#a379ff','#ff87ac','#dc92fe'],
 Sunset:['#ff907b','#ff65a1','#ffcc71','#e777ff','#ff8271','#ffc271','#ff91c2','#ffa281'],
 Frost:['#a0caff','#c2eeff','#6bb5fb','#889aff','#9fefff','#96bdff','#aba9ff','#b0d9ff']
};
const sheets=[
 {theme:'Style',accent:'Accent',font:'Source text',minimap:'District map',label:'Selected file label',hints:'Camera hints',meter:'FPS counter'},
 {architecture:'Building style',fps:'Max FPS',idle:'Idle FPS',scale:'Render scale',bloom:'Neon glow',backdrop:'Background buildings',streets:'Street detail',traffic:'Traffic',motion:'Motion',runAnimation:'Run animation',runSpeed:'Run duration',runLight:'Running building lights'},
 {realTime:'Follow local time',sky:'Sky',linkedSky:'Match buildings to sky',weather:'Weather',districts:'District lights',height:'Building height',windows:'Lit windows',rideSpeed:'Ride speed'},
 {}
];
const advice=[
 'The counter shows city frames drawn per second and the render resolution.',
 'Idle FPS slows the city when still. Rain and snow keep Max FPS. Set Idle FPS to 0 to pause both when still. Auto caps the canvas at 3 megapixels.',
 'Auto uses random weather with the clock and clear skies in manual mode. Random chooses every 15 minutes, even with a fixed sky. Weather is simulated offline.',
 ''
];
let activeSheet=0,writing=false,queued=null;
function showPage(i){
 activeSheet=i;
 Array.from($('pages').children).forEach((btn,j)=>btn.setAttribute('aria-pressed',i===j));
 document.querySelectorAll('.sheet').forEach((s,j)=>s.hidden=i!==j);
 document.querySelector('.sheetFoot').hidden=i===3;
 $('options').scrollTop=0
}
function openSettings(i){
 hideMenus();$('options').hidden=false;showPage(i);$('pages').children[i].focus({preventScroll:true})
}
async function saveDisplay(){
 if(embedded){
   try{localStorage.setItem('city07',JSON.stringify(display));$('saved').textContent='Saved in this browser'}
   catch{$('saved').textContent='Session only'}
   return
 }
 queued={...display};
 if(writing)return;
 writing=true;$('saved').textContent='Saving…';
 while(queued){
   const pending=queued;queued=null;
   const ok=await sendAction('display',pending,false);
   $('saved').textContent=ok?'Saved on this PC':'Could not save'
 }
 writing=false
}
function refreshOptions(){
 const sys=reduced.matches;
 $('set-sky').disabled=display.realTime;
 $('set-motion').disabled=sys;
 $('set-motion').parentElement.firstChild.textContent=sys?'Motion · Windows override':'Motion';
 for(const [key,value] of Object.entries(display)){
   const el=$('set-'+key);
   if(!el)continue;
   if(typeof value==='boolean')el.checked=key==='motion'?motionEnabled():value;
   else el.value=value
 }
 for(const btn of $('styles').children)btn.setAttribute('aria-pressed',display.architecture===btn.value);
 for(const btn of $('themes').children)btn.setAttribute('aria-pressed',display.theme===btn.value);
 for(const btn of $('presets').children){
   btn.setAttribute('aria-pressed',Object.entries(presets[btn.value]).every(([k,v])=>display[k]===v))
 }
}
function applyDisplay(values,first=false){
 const changed=Object.keys(values).filter(k=>choices[k]?.includes(values[k])&&values[k]!==display[k]);
 for(const k of changed)display[k]=values[k];
 const body=document.body;
 body.dataset.theme=display.theme;
 const accent = display.accent === 'Theme' ? '' : 'var(--accent-' + display.accent + ')';
 body.style.setProperty('--cyan', accent);
 $('source').style.fontSize=display.font+'px';
 $('hint').hidden=!display.hints;
 document.querySelector('.mini').hidden=!display.minimap;
 $('meter').hidden=!display.meter;
 if (changed.includes('meter')) resetMeter();
 if(changed.includes('scale')||changed.includes('theme'))resizeCanvas();
 if(!first&&data&&changed.some(k=>['architecture','districts','height','streets','traffic','backdrop'].includes(k))){
   layoutCity(false,true);
 }
 syncTour();refreshOptions();updateClimate();invalidate();
 if(!first)saveDisplay()
}
function initSettings(saved){
 if(embedded)try{saved=JSON.parse(localStorage.getItem('city07'))}catch{}
 Array.from($('pages').children).forEach((b,i)=>b.onclick=()=>showPage(i));
 for(const name of choices.theme){
   const btn=createElement('button','themeCard');btn.value=name;btn.dataset.theme=name;
   const pic=createElement('span','sample');
   for(let i=0;i<6;i++)pic.append(createElement('i'));
   btn.append(pic,createElement('span','',name));
   btn.onclick=()=>applyDisplay({theme:name});$('themes').append(btn)
 }
 // Tiny silhouettes share the architectural motifs of the full meshes.
 const silhouettes=[
   ['#56eaff','M8 36V16L18 11V36M23 36V9L38 4V36M43 36V20H54V36','M23 14H38M23 20H38M23 26H38M8 23H18M8 29H18M43 25H54'],
   ['#ec83ff','M5 36V25H16V19H21V13H26V8H36V13H41V19H46V25H56V36','M24 20H28M34 20H38M27 26H35M10 30H14M48 30H52'],
   ['#ffcc73','M6 36V25H14V17H22V10H27V6H33V10H38V17H46V25H54V36','M30 2V33M24 14V33M36 14V33M18 21V33M42 21V33']
 ];
 choices.architecture.forEach((name,i)=>{
   const [color,outline,detail]=silhouettes[i],btn=createElement('button','styleCard');
   const pic=createElement('canvas');pic.width=124;pic.height=80;
   const ctx=pic.getContext('2d');ctx.scale(2,2);ctx.strokeStyle=color;ctx.fillStyle=color+'32';
   ctx.lineWidth=1.6;const shape=new Path2D(outline);ctx.fill(shape);ctx.stroke(shape);
   ctx.lineWidth=i===1?4:1.6;ctx.stroke(new Path2D(detail));
   btn.append(pic,createElement('span','',name));btn.value=name;
   btn.onclick=()=>applyDisplay({architecture:name});$('styles').append(btn)
 });
 for(const name of Object.keys(presets)){
   const btn=createElement('button','',name);btn.value=name;btn.onclick=()=>applyDisplay(presets[name]);$('presets').append(btn)
 }
 document.querySelectorAll('.sheet').forEach((sheet,i)=>{
   for(const [k,title] of Object.entries(sheets[i])){
     if(k==='theme'||k==='architecture')continue;
     const row=createElement('label','setting'),toggle=typeof defaults[k]==='boolean';
     const input=createElement(toggle?'input':'select');
     input.id='set-'+k;
     if(toggle)input.type='checkbox';
     else{
       const list=[...choices[k]].sort((a,b)=>Number(a)-Number(b));
       for(const v of list){
         const suffix=({runSpeed:' ms',font:' px',scale:v==='Auto'?'':'%',rideSpeed:'×'})[k]||'';
         input.append(new Option(k==='idle'&&v==='0'?'0 · On demand':v+suffix,v))
       }
     }
     input.onchange=()=>applyDisplay({[k]:toggle?input.checked:input.value});
     row.append(createElement('span','',title),input);sheet.append(row)
   }
   if(advice[i])sheet.append(createElement('p','advice',advice[i]))
 });
 $('defaults').onclick=()=>applyDisplay(Object.fromEntries(Object.keys(sheets[activeSheet]).map(k=>[k,defaults[k]])));
 reduced.onchange=()=>{refreshOptions();syncTour();invalidate()};
 applyDisplay(saved||{},true);showPage(0)
}
