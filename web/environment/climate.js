'use strict';
// Local hour, upper sky, cloud deck, horizon, reflected light, daylight, warmth, sun height.
const skyStops=[
 [0, '#030416','#111444','#584281','#5368bc',0,0,.055],
 [4, '#0d1032','#272965','#91598d','#7785e1',.08,.08,.014],
 [5.5,'#211d60','#91539e','#ff9a83','#ffa0bd',.24,.48,.006],
 [6.5,'#5655ad','#eb8995','#ffe4a5','#ffb770',.48,.9,.065],
 [8.5,'#286acd','#6ec6ed','#ffefd3','#ffe1ac',.84,.33,.29],
 [12,'#1457bd','#58b5ef','#cfefff','#c1e8ff',1,.04,.74],
 [15,'#2459ac','#67ace5','#ffe6b7','#ffe0a7',.92,.25,.39],
 [17,'#49418c','#e9775b','#ffdb83','#ffa337',.72,.93,.145],
 [18.25,'#302157','#c4406a','#ffab48','#ff6636',.45,1,.049],
 [19,'#190831','#692269','#ff6743','#ff6d75',.2,.68,.008],
 [20,'#101244','#283d93','#7789e3','#5987ff',.12,.06,.045],
 [22,'#060a22','#19164c','#514479','#7965d6',.02,.02,.06],
 [0,'#020c1e','#073562','#129a87','#4feede',.07,.03,.055],
 [0,'#01010a','#090c20','#161636','#7f87d2',.02,0,.055]
];
let climate;
const weatherNames=['Clear','Rain','Snow'];
function forecast(slot){
 // Hash wall-clock slots so reopening or waking does not roll a different storm.
 let n=Math.imul(slot^0x713b47,0x45d9f3b);
 n=Math.imul(n^(n>>>16),0x45d9f3b);
 const k=((n^(n>>>16))>>>0)%10;
 return k<5?0:k<8?1:2
}
function climateAt(date,prefs){
 const minute=date.getHours()*60+date.getMinutes(),hour=minute/60;
 let a=choices.sky.indexOf(prefs.sky),b=a,t=0;
 if(prefs.realTime){
   a=0;while(a<11&&hour>=skyStops[a+1][0])a++;
   b=(a+1)%12;
   t=(hour-skyStops[a][0])/((b?skyStops[b][0]:24)-skyStops[a][0]);
   t=t*t*(3-2*t)
 }
 const blend=(x,y)=>x+(y-x)*t;
 const color=k=>{const to=rgb(skyStops[b][k]);return rgb(skyStops[a][k]).map((v,i)=>blend(v,to[i]))};
 const value=k=>blend(skyStops[a][k],skyStops[b][k]);
 const auto=prefs.weather==='Random'||(prefs.weather==='Auto'&&prefs.realTime);
 const slot=Math.floor(date.getTime()/900000);
 const weather=auto?forecast(slot):Math.max(0,weatherNames.indexOf(prefs.weather));
 const name=choices.sky[t<.5?a:b];
 const stamp=[date.getHours(),date.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':');
 const sun=prefs.realTime?hour:skyStops[a][0];
 const arc=Math.max(0,Math.min(1,(sun-6)/12));
 // Daylight moves across the sky. The moon rises along a separate arc.
 const angle=.74-.59*arc;
 const solar= Math.max(0,Math.min(1,(value(5)-.14)*5));
 return {name,stamp,weather,auto,minute,top:color(1),middle:color(2),horizon:color(3),light:color(4),
   day:value(5),warm:value(6),star:[-Math.sin(angle),value(7),-Math.cos(angle)],solar,
   special:a===12?1:a===13?2:0,link:prefs.linkedSky}
}
function updateClimate(){
 climate=climateAt(new Date(),display);
 const c=climate,weather=weatherNames[c.weather],icon=['☀','☂','❄'][c.weather];
 $('climate').textContent=(display.realTime?c.stamp+'  ·  ':'')+c.name+'  '+(c.weather?icon:!c.solar?'☾':icon)+'  '+weather;
 $('skyTitle').textContent=c.name+'  /  '+weather;
 $('skyDetail').textContent=(display.realTime?c.stamp+' local time':'Manual sky')+(c.auto?'  ·  Random weather':'  ·  Fixed weather');
 const css=color=>'rgb('+color.map(v=>Math.round(v*255)).join(',')+')';
 $('skyPreview').style.background='radial-gradient(circle at 81% 60%,#ffffe7 0 8px,#ffdb8d66 9px,transparent 38px),linear-gradient(10deg,#090c27bb,transparent 90%),linear-gradient('+[c.top,c.middle,c.horizon].map(css).join(',')+')';
 if(display.realTime)$('set-sky').value=c.name
}
$('climate').onclick=()=>openSettings(2);
function tickClimate(){
 if(!data||document.hidden||!climate||(!display.realTime&&!climate.auto))return;
 const date=new Date();
 if(date.getHours()*60+date.getMinutes()!==climate.minute){
   updateClimate();invalidate()
 }
}
setInterval(tickClimate,5000);
document.addEventListener('visibilitychange',tickClimate);
function climateUniforms(u,exterior){
 const c=climate;
 gl.uniform3fv(u('horizon'),c.horizon);
 gl.uniform3fv(u('sunDir'),c.star);
 gl.uniform1i(u('weather'),c.weather);
 if(exterior){
   gl.uniform3fv(u('lightColor'),c.light);
   gl.uniform2f(u('lightLevel'),c.link?c.day:0,c.link?c.warm:0);
 }else{
   gl.uniform3fv(u('upperSky'),c.top);gl.uniform3fv(u('midSky'),c.middle);
   gl.uniform1f(u('linkedDay'),c.link?Math.max(c.day,.52*c.warm):0);
   gl.uniform1i(u('sky'),c.special);gl.uniform2f(u('daylight'),c.day,c.solar)
 }
}
