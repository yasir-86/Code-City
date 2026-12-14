const vert=`#version 300 es
layout(location=0) in vec3 p;
layout(location=1) in vec2 coord;
layout(location=2) in vec3 tint;
layout(location=3) in vec4 meta;
uniform vec3 eye,R,U,F;
uniform vec2 scale;
uniform float time;
uniform float centerDepth,shift;
uniform bool interior;
uniform vec3 roomR,roomF;
uniform vec2 deskOffset;
uniform vec3 laneOrigin;
out vec2 uv;
out vec3 world,color;
flat out vec4 m;
void main(){
 world=interior?eye+roomR*(p.x+deskOffset.x)+vec3(0.,p.y+deskOffset.y,0.)-roomF*p.z:p;
 if(meta.x==12.)world+=R*((coord.x-.5)*meta.w);
 if(meta.x==6.||meta.x==7.){
   bool vertical=laneOrigin.z>0.;
   float lengthOfRoad=vertical?7.:10.;
   world.x+=(mod(time*1.28+meta.z+laneOrigin.z,lengthOfRoad)-lengthOfRoad*.5)*meta.w;
   if(vertical)world.xz=vec2(-world.z,world.x);
   world.xz+=laneOrigin.xy;
 }
 vec3 d=world-eye;
 if(meta.x==8. || meta.x==9.){
   // Lower the peripheral rooftops towards the camera to keep file buildings visible.
   world.y*=mix(.27,1.,smoothstep(centerDepth*.76,centerDepth+12.,dot(d,F)));
   d=world-eye;
 }
 float z=dot(d,F);
 gl_Position=vec4(dot(d,R)*scale.x+shift*z,dot(d,U)*scale.y,z*1.00008-.0600024,z);
 uv=coord;color=tint;m=meta;
}`;
const frag=`#version 300 es
precision highp float;
in vec2 uv;
in vec3 color,world;
flat in vec4 m;
uniform highp sampler2D lamps;
uniform sampler2D signs,crests,roomArt;
uniform int excludeID,runID;
uniform vec2 runLight;
uniform float time,farFog,occupancy,traffic;
uniform vec3 sunDir,horizon,lightColor;
uniform vec2 lightLevel;
uniform bool interior;
uniform int weather,architecture;
uniform int selected,room,hit;
uniform vec3 eye;
out vec4 pixel;
float noise(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float edge(float w,float x,float aa){return 1.-smoothstep(w-aa,w+aa,x);}
void main(){
 int kind=int(m.x),id=int(m.y);
 if(id==excludeID)discard;
 if(kind==11){
   pixel=hit==1?vec4(1.,1.,uv.y,1.):vec4(.04,.06,.12,.25);return;
 }
 // Cut out transparent pixels in both the drawing and the picking pass.
 vec3 c=color;
 if(kind==12){
   ivec2 p=clamp(ivec2(uv*11.),ivec2(0),ivec2(10));
   int bit=int(texelFetch(crests,p+ivec2(0,11*int(m.z)),0).r*255.+.5);
   if(bit==0)discard;
   if(architecture==2)c=bit==1?vec3(.026,.067,.096):bit==4?vec3(1.,.97,.71):color;
   else c=bit==1?vec3(.038,.016,.098):bit==2?color*.84:bit==3?mix(color,vec3(1.),.38):vec3(1.,.98,.67);
 }
 float d=length(world-eye);
 int floorID=kind==1?clamp(int(uv.y*m.w),0,int(m.w)-1):0;
 if(hit==1){
   pixel=vec4(float(id%256),float(id/256),float(floorID),255.)/255.;return;
 }
 bool alert=false;
 vec3 normal=normalize(cross(dFdx(world),dFdy(world)));
 float day=lightLevel.x,warmth=lightLevel.y;
 float light=clamp(dot(normal,normalize(sunDir)),0.,1.);
 float skyward=max(0.,normal.y);
 if(kind==1){
   vec4 st=texelFetch(lamps,ivec2(floorID,id),0);
   alert=any(greaterThan(st.rgb,vec3(.1)));
   float y=uv.y*m.w;
   float h=world.y-.11;
   vec2 tiles=vec2(uv.x,h*(3.7+mod(m.z,3.)*.48));
   vec2 a=abs(fract(tiles)-.5),aa=min(vec2(.48),fwidth(tiles)*.56);
   float n=noise(floor(tiles)+m.z);
   float row=noise(vec2(floor(tiles.y),m.z));
   float lit=step(.39+.31*row-occupancy,n);
   float slat=mod(m.z,4.)<1.? .485:.39;
   float win=edge(slat,a.x,aa.x)*edge(.268,a.y,aa.y);
   vec3 dark=vec3(.013,.025,.067)+color*(.018+.038*row);
   vec3 glass=mix(color,vec3(.77,.91,1.),step(.83,n)*.53);
   if(n>.973)glass=vec3(1.,.69,.37);
   c=dark+glass*win*(.058+lit*(.5+.48*row));
   float band=step(.86,row)*edge(.045,abs(fract(tiles.y)-.12),aa.y);
   c+=color*band*.98;
   float rail=abs(uv.x-round(uv.x/5.)*5.);
   if(mod(m.z,5.)<2.)c+=color*edge(.086,rail,aa.x)*.65;
   if(h<.37)c=dark+color*(.2+.63*edge(.39,a.x,aa.x));
   if(architecture==1){
     // A 7x9 pixel tile per window. Hard ink outlines, stepped highlights,
     // checkerboard shadow and individual panes stay aligned to each facade.
     vec2 grid=vec2(uv.x*.86,h*3.8);
     vec2 cell=floor(fract(grid)*vec2(7.,9.));
     float bit=noise(floor(grid)+m.z);
     float dusk=noise(vec2(floor(grid.y),m.z));
     float on=step(.46+.18*dusk-occupancy,bit);
     float check=mod(cell.x+cell.y,2.);
     vec3 ink=vec3(.042,.028,.121);
     vec3 wall=mix(vec3(.115,.078,.236),vec3(.086,.076,.218),step(.5,dusk));
     vec3 lamp=bit>.94?vec3(1.,.78,.26):bit>.81?vec3(1.,.246,.59):bit>.68?vec3(.27,1.,.86):color;
     vec3 pane=mix(vec3(.13,.19,.36),lamp,on);
     vec3 tile=wall*(.86+.14*check);
     if(cell.y==0.||cell.x==0.||cell.x==6.)tile=ink;
     if(cell.y==1.)tile=wall*1.68;
     if(cell.y>=2.&&cell.y<=7.)tile=ink;
     win=float(cell.x>=2.&&cell.x<=4.&&cell.y>=3.&&cell.y<=6.);
     if(win>.5){
       tile=pane*(cell.y<5.?.62:.96);
       if(cell.x==2.&&cell.y==6.)tile+=vec3(.29)*on;
       if(cell.y==4.&&mod(m.z,2.)<1.)tile=wall;
     }
     if(dusk>.84&&cell.y==1.)tile=mix(color,vec3(1.,.25,.54),step(.95,dusk));
     vec2 blur=min(vec2(.47),fwidth(grid)*.55);
     float litWindow=edge(.25,abs(fract(grid.x)-.5),blur.x)*edge(.263,abs(fract(grid.y)-.55),blur.y);
     vec3 small=wall*.6+pane*litWindow*.93;
     c=mix(tile,small,smoothstep(.035,.14,max(blur.x,blur.y)));
   }else if(architecture==2){
     // Fluted glass and inset bronze mullions.
     vec2 grid=vec2(uv.x*.69,h*1.5),cell=abs(fract(grid)-.5);
     vec2 blur=min(vec2(.47),fwidth(grid)*.5);
     win=edge(.29,cell.x,blur.x)*edge(.41,cell.y,blur.y);
     vec3 bronze=vec3(1.,.69,.31);
     float litPane=step(.53-occupancy,noise(floor(grid)+m.z));
     c=vec3(.019,.059,.086)+color*.034+bronze*.34*edge(.055,.5-cell.x,blur.x);
     c+=win*mix(vec3(.04,.18,.21),mix(bronze,vec3(1.,.92,.69),row),litPane*.73);
   }
   float fy=fract(y);
   if(st.r>.2||st.g>.2){
      float t=time*3.;
      float fire=noise(vec2(floor(uv.x*2.),floor(t*3.)));
      float flare=sin(uv.x*3.+t+sin(uv.x*8.-t*1.4))*.16+.52+.09*fire;
      vec3 red=mix(vec3(1.,.065,.021),vec3(1.,.44,.1),smoothstep(.0,.6,flare-fy));
      c=st.r>.2?mix(vec3(.28,.004,.027)+vec3(.4,.04,.02)*win,red,smoothstep(-.12,.08,flare-fy)*(.48+.52*win)):vec3(1.,.55,.05)*(.63+.23*sin(t)+.28*win);
      if(st.g>.2 && fire>.87 && abs(fy-fract(t*.55+fire))<.06)c=vec3(1.);
   }
   if(st.b>.2)c=mix(vec3(.42,.035,.09),vec3(1.,.18,.23),win);
   if(id==runID && !alert){
     float phase=runLight.x;
     float wave=exp(-abs(uv.y+phase*1.4-1.2)*12.);
     vec3 neon=mix(vec3(.04,1.,.64),vec3(1.,.1,.19),runLight.y);
     c=mix(c,neon,.13+.58*win)+neon*(wave+.17*phase);
     c+=vec3(.68,.94,1.)*wave*win;
   }
   if(id==selected && floorID==room){
     if(st.r+st.g<.1)c+=vec3(.09,.36,.41);
     if(min(fy,1.-fy)<.045)c=vec3(.88,1.,1.);
   }
 }else if(kind==8){
   vec2 tile=vec2((world.x+world.z)*4.,world.y*3.48);
   vec2 f=abs(fract(tile)-.5),aa=min(vec2(.48),fwidth(tile)*.56);
   float n=noise(floor(tile)+m.z);
   float row=noise(vec2(floor(tile.y),m.z));
   float lit=edge(.34,f.x,aa.x)*edge(.24,f.y,aa.y)*step(.68,n);
   vec3 lamp=mix(color,vec3(.87,.49,.24),step(.963,n));
   c=vec3(.018,.027,.068)+color*(.007+.021*row)+lamp*lit*(.20+.48*row);
   if(uv.y>.98)c=color*.26;
   if(m.w>.83&&uv.x<.025)c=color*.46;
 }else if(kind==10 || kind==2){
   vec2 q=world.xz;
   vec2 r=abs(mod(q,vec2(12.,9.))-vec2(6.,4.5));
   float road=min(r.x,r.y);
   float speck=noise(floor(q*vec2(19.,82.)));
   c=vec3(.024,.043,.092)+vec3(.014,.021,.052)*speck;
   float shine=pow(max(0.,cos(q.x*2.7+q.y*.73+speck*.7)),6.);
   c+=vec3(.04,.11,.19)*shine*(.6+speck);
   float along=r.y<r.x?q.x:q.y;
   if(road<.024 && fract(along*.86)<.56 && max(r.x,r.y)>.93)c=vec3(.97,.61,.27);
   if(abs(road-.73)<.017)c=vec3(.36,.57,.76);
   if(road<.64 && abs(max(r.x,r.y)-1.13)<.185 && fract(road*7.)<.53)c=vec3(.53,.65,.81);
   if(kind==10){
     c*=.69;
     float lane=abs(road-.39);
     float streak=fract((along+sign((r.y<r.x?mod(q.y,9.)-4.5:mod(q.x,12.)-6.))*time*1.84)*.32);
     c+=mix(vec3(.28,.72,1.),vec3(1.,.2,.31),step(.5,streak))*
       traffic*exp(-lane*29.)*pow(fract(streak*2.),4.)*.92;
     c+=vec3(.17,.15,.29)*exp(-abs(road-.81)*23.);
   }
 }else if(kind==3){
   vec2 a=abs(fract(world.xz*2.)-.5);
   c+=.023*step(max(a.x,a.y),.484);
 }else if(kind==4){
   // Y is in pixels because the sign sheet grows by whole rows.
   vec2 lettering=vec2(uv.x,uv.y/float(textureSize(signs,0).y));
   if(!gl_FrontFacing)lettering.x=(floor(uv.x*8.)*2.+1.)/8.-uv.x;
   float label=texture(signs,lettering).r;
   c=mix(vec3(.014,.032,.081),color,label);
 }else if(kind==7){
   vec2 p=uv*2.-1.;
   c=vec3(.035,.057,.114)+color*exp(-dot(p,p)*2.8)*(.32+.18*noise(floor(world.xz*vec2(85.,32.))));
 }else if(kind==5){
   vec2 p=uv*2.-1.;
   c=vec3(.035,.057,.114)+color*.42*exp(-dot(p,p)*4.);
 }
 if(interior){
   if(kind==13){vec4 tile=texture(roomArt,uv);if(tile.a<.5)discard;c=tile.rgb;}
   if(kind==14){
     // Fine scan lines on the hologram, frozen by reduced motion.
     c*=.70+.30*step(.39,fract(uv.y*23.-time*.68));
     c+=vec3(.14,.3,.32)*step(.955,fract(uv.y-.4*time));
   }
   pixel=vec4(c,.25);return;
 }
 if(kind==0 && id==runID){
   // Carry the scan up spires, roof trims and low shop signs.
   vec3 glow=mix(vec3(.04,1.,.67),vec3(1.,.08,.18),runLight.y);
   float stripe=pow(max(0.,cos(world.y*6.+runLight.x*16.)),8.);
   c+=glow*(.09+runLight.x*stripe*.65+max(color.r,color.b)*.3);
 }
 if(!alert){
   float storm=float(weather!=0);
   float surface=float(kind==1||kind==8||kind==9||kind==0);
   float strength=max(day,warmth*.67);
   if(surface>.5 && strength>.0){
     float nearSide=.15+.85*light;
     float face=.07+.4*light+.11*skyward;
     vec3 shade=mix(vec3(.17,.26,.44),vec3(.25,.16,.33),warmth);
     float glass=float(kind==1||kind==8);
     float ribbon=pow(.5+.5*sin(world.y*.51+floor((world.x+world.z)*1.7)*.36),5.);
     float sunset=warmth*(.07+.88*light)*(.65+.35*ribbon);
     // Daylight fills dark surfaces. Window bands still carry district identity.
     c*=mix(vec3(1.),mix(vec3(.55,.69,.82),vec3(1.,.5,.28),warmth),strength*.78);
     c+=shade*day*(.45+.12*skyward);
     c+=lightColor*(day*face*.41+sunset*(.24+.29*glass))*(1.-storm*.55);
     c+=lightColor*glass*nearSide*ribbon*strength*.14;
   }
   if(kind==2||kind==10||kind==3||kind==5||kind==7){
     c+=lightColor*(day*.08+warmth*.053);
     if(weather==1){
       float stripe=noise(floor(world.xz*vec2(38.,6.)));
       c=c*.72+vec3(.03,.085,.15)*(.25+stripe)+vec3(.035,.07,.12)*sin(world.x*2.1+world.z);
     }
   }
   if(weather==2 && skyward>.7 && kind!=4){
     float cover=kind==2||kind==10?.24:.52;
     c=mix(c,vec3(.68,.78,.98),cover*(.74+.26*noise(floor(world.xz*24.))));
   }
 }
 float fog=smoothstep(3.,farFog,d);
 if(kind>=8){
   float mist=smoothstep(.17,1.25,d/farFog);
   vec3 air=mix(vec3(.074,.089,.193),vec3(.188,.144,.352),.5+.5*sin((world.x-eye.x)*.045));
   c=mix(c,air,mist*.79);
 }else c=mix(c,vec3(.108,.143,.29),fog*.44);
 if(!alert){
   float range=clamp(d/farFog,0.,1.);
   float haze=max(day,.78*warmth)*range;
   c=mix(c,horizon,haze*((kind==8||kind==9)?.24:.085));
   if(weather!=0)c=mix(c,weather==1?vec3(.155,.2,.32):vec3(.53,.61,.77),range*(weather==1?.26:.34));
 }
 pixel=vec4(c,id==selected&&id>0?1.:0.);
}`;
const screen=`#version 300 es
out vec2 v;
void main(){
 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(v*2.-1.,0.,1.);
}`;
const finish=`#version 300 es
precision highp float;
in vec2 v;
uniform sampler2D scene;
uniform vec2 px,scale;
uniform float glow,shift;
uniform int sky,weather;
uniform vec3 upperSky,midSky,horizon,sunDir;
uniform vec2 daylight;
uniform float clock,linkedDay;
uniform vec3 R,U,F;
out vec4 outColor;
float noise(vec2 p){return fract(sin(dot(p,vec2(41.31,289.1)))*43758.5);}
float clouds(vec2 q){
 vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);
 return mix(mix(noise(i),noise(i+vec2(1,0)),f.x),mix(noise(i+vec2(0,1)),noise(i+1.),f.x),f.y);
}
float precipitation(vec2 p,float depth){
 bool rain=weather==1;
 float speed=rain?1.07:.095;
 float t=mod(clock,120.)*speed*depth;
 p.x+=rain?-p.y*.26:p.y*.19+.015*sin(5.*p.y+2.*t);
 p.y+=t;
 vec2 grid=rain?vec2(81.,8.):vec2(36.,26.);
 vec2 q=p*grid/depth;
 vec2 cell=floor(q);
 float seed=noise(cell+depth);
 vec2 f=fract(q)-.15-.7*vec2(noise(cell+8.),noise(cell-7.));
 if(rain)return step(.51,seed)*(1.-smoothstep(.0,.072,abs(f.x)))*(1.-smoothstep(.03,.18,abs(f.y)));
 f.x+=.075*sin(t*5.+seed*8.);
 return step(.68,seed)*(1.-smoothstep(.008,.058*depth,length(f*vec2(.75,1.))));
}
void main(){
 vec4 base=textureLod(scene,v,0.);
 vec3 c=base.rgb;
 vec2 q=(v*2.-1.-vec2(shift,0.))/scale;
 vec3 ray=normalize(F+R*q.x+U*q.y);
 if(dot(c,c)<.00001){
   float y=ray.y;
   float a=atan(ray.x,ray.z);
   float day=daylight.x;
   vec3 twilight=horizon;
   float level=max(0.,y);
   c=mix(horizon,midSky,1.-exp(-7.*level));
   c=mix(c,upperSky,1.-exp(-2.65*level));

   vec2 qCloud=vec2(a*4.,y*34.);
   float vapor=clouds(qCloud)*.59+clouds(qCloud*2.16+19.)*.28+clouds(qCloud*4.1)*.13;
   float cloud=smoothstep(.52,.82,vapor);
   if(sky==1)c+=vec3(.04,.43,.29)*exp(-12.*abs(y-.18-.07*sin(a*6.)-.04*cos(a*11.)))*(.67+.19*sin(a*37.)+.14*sin(a*100.));
   vec2 star=vec2(a,y)*240.;
   if(noise(floor(star))>(sky==2?.96:.991))c+=vec3(.71,.83,1.)*(1.-smoothstep(.03,.29,length(fract(star)-.5)))*.76*(1.-smoothstep(.08,.48,day));
   float solar=daylight.y;
   float disc=distance(ray,normalize(sunDir));
   vec3 shine=mix(vec3(.28,.5,.77),vec3(1.,.61,.2),solar);
   c+=shine*(.26*exp(-disc*5.)+.45*exp(-disc*27.));
   float radius=mix(.023,.038,solar);
   c=mix(c,mix(vec3(.85,.95,1.),vec3(1.,.965,.72),solar),1.-smoothstep(radius-.0015,radius,disc));
   c=mix(c,mix(horizon,vec3(.99,.9,.97),day*.73),cloud*(.06+day*.48));
   if(weather!=0)c=mix(c,vec3(.14,.19,.32)+vec3(.43,.46,.51)*(day*.66+.30*vapor),.54+.3*cloud);
   for(int i=0;i<3;i++){
     float col=(a+float(i)*1.21)*(60.-float(i)*11.);
     float n=noise(vec2(floor(col),float(i)));
     float h=(.028+.080*pow(n,3.))*(1.-float(i)*.26);
     if(y<h-.083 && fract(col)<.93){
       c=mix(twilight,vec3(.058,.068,.167),.36+.20*float(i));
       if(noise(floor(vec2(col*6.,y*280.)))>.78 && fract(y*280.)<.44)c+=vec3(.084,.14,.21);
     }
   }
   if(y<-.1)c=mix(c,vec3(.035,.048,.107),smoothstep(.1,.38,-y));
 }
 vec2 t=px*1.65;
 float rim=max(max(textureLod(scene,v+vec2(t.x,0.),0.).a,textureLod(scene,v-vec2(t.x,0.),0.).a),
               max(textureLod(scene,v+vec2(0.,t.y),0.).a,textureLod(scene,v-vec2(0.,t.y),0.).a));
 c+=vec3(.51,1.,1.)*step(.65,rim)*(1.-step(.65,base.a));
 if(glow>0.){
 vec3 halo=textureLod(scene,v,2.2).rgb*.52+textureLod(scene,v,4.25).rgb*.48;
 c+=max(halo-vec3(.085,.085,.102),vec3(0.))*glow*(1.-.82*linkedDay)*(base.a>.15&&base.a<.4?.43:1.);
 }
 if(weather!=0 && (base.a<.12||base.a>.65)){
   vec2 sp=v*vec2(px.y/px.x,1.);
   float drops=precipitation(sp,.87)+precipitation(sp+7.,1.48);
   c=mix(c,vec3(.83,.91,1.),min(1.,drops*(weather==1?.37:.85)));
 }
 c*=1.-.24*dot(v-.5,v-.5);
 outColor=vec4(c,1.);
}`;
