function buildInterior({box,quad,plane,metal,roof,black,ice,warm,pink,scaleColor}){
 const b=selectedBuilding(),pixel=display.architecture==='Pixel',deco=display.architecture==='Art Deco';
 const accent=rgb(b.block.color),cyan=[.12,.91,1],lilac=[.61,.32,1],coral=[1,.21,.56],mint=[.21,1,.74];
 const gold=[.95,.68,.32],bronze=[.48,.26,.113],cream=[1,.87,.59],pine=[.023,.135,.125],wood=[.26,.108,.067];
 const base=deco?[.093,.051,.042]:pixel?[.082,.044,.17]:[.031,.05,.1];
 const frame=deco?bronze:pixel?[.22,.108,.39]:[.103,.15,.23];
 const trim=deco?gold:pixel?coral:cyan,shade=deco?pine:pixel?[.14,.085,.27]:[.068,.098,.17];
 const solid=(x,y,z,w,h,c,id=0,k=0)=>quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],c,k,id);
 const art=(x,y,z,w,h,id=0)=>quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],ice,13,id,0,0,1,1,0);
 function beam(x,y,X,Y,z,w,c){
   const m=w/(2*Math.max(.0001,Math.hypot(X-x,Y-y))),a=(Y-y)*m,d=(x-X)*m;
   quad([x+a,y+d,z],[x-a,y-d,z],[X-a,Y-d,z],[X+a,Y+d,z],c)
 }
 function lathe(x,z,r,R,y,h,c,n=24,id=0){
   const p=(j,r,y)=>[x+r*Math.cos(j*2*Math.PI/n),y,z+r*Math.sin(j*2*Math.PI/n)];
   for(let j=0;j<n;j++){
     const t=(j+.5)*Math.PI*2/n;
     const light=.52+.4*Math.max(0,Math.sin(t-.6))+.35*Math.pow(Math.abs(Math.cos(t+.55)),16);
     quad(p(j,r,y),p(j+1,r,y),p(j+1,R,y+h),p(j,R,y+h),scaleColor(c,light),0,id);
     if(R)quad(p(j,R,y+h),p(j+1,R,y+h),[x,y+h,z],[x,y+h,z],c,0,id)
   }
 }
 // Seal all four corners with solid walls extending through the ceiling and floor.
 // The two side walls meet the avenue window at full-height corner posts.
 const wall=2.78;
 box(0,1.95,wall*2,.16,-1.17,3.12,base);
 for(const side of [-1,1]){
   const x=side*wall;
   const strip=(z,w,y,h,c,inset=.075)=>box(x-side*inset,z,.024,w,y,h,c);
   box(x,-.35,.13,4.64,-1.17,3.12,shade);
   box(x-side*.06,-2.55,.22,.25,-1.15,3.1,base);
   for(let j=0;j<7;j++){
     const z=-2.1+j*.63;
     strip(z,.6,-.79,2.34,base);
     strip(z,.554,-.72,2.21,shade,.094);
     strip(z-.256,.016,-.72,2.21,frame,.112);
     if(deco){
       for(let i=-2;i<=2;i++)strip(z+i*.075,.021,.42,.87-.106*Math.abs(i),i?bronze:gold,.116)
     }else if(pixel){
       for(let i=-2;i<=2;i++)strip(z+i*.081,.071,.79-.079*Math.abs(i),.072,[coral,lilac,cyan][Math.abs(i)],.115)
     }else{
       strip(z,.37,1.17,.019,accent,.111);
       strip(z,.24,1.09,.009,frame,.111)
     }
   }
   for(const y of [-.96,1.54]){
     strip(-.3,4.5,y,.22,base,.118);
     strip(-.3,4.5,y+.102,.026,trim,.137)
   }
   // Built-in shelving, with book heights and colors keyed to the file.
   for(let j=0;j<3;j++){
     const y=-.79+j*.35;
     box(x-side*.245,-.71,.33,2.83,y,.048,frame);
     strip(-.71,2.83,y+.012,.012,trim,.414);
     for(let i=0;i<27;i++){
       const n=(b.seed%41+i*7+j*11)%23;
       if(n<4)continue;
       const h=.16+n*.0058,z=-2.02+i*.1;
       const c=(deco?[wood,pine,bronze]:[metal,frame,scaleColor(accent,.38),scaleColor(trim,.38)])[n%(deco?3:4)];
       box(x-side*.252,z,.242,.089,y+.048,h,c);
       strip(z,.065,y+h-.008,.012,deco?gold:accent,.376)
     }
   }
 }

 // The plaque repeats the selected landmark's rooftop motif.
 function emblem(x,y,z,w){
   quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+w,z],[x-w/2,y+w,z],deco?gold:accent,12,0,b.kind)
 }
 plane(0,-1,11,6,-1.14,base);plane(0,-.3,11,4.58,1.91,shade);
 for(let j=-3;j<=3;j++){
   const x=j*2.65+1.29;
   box(x,-2.58,.107,.17,-1.14,3.06,base);
   box(x,-2.485,.047,.025,-1.14,3.06,frame);
   box(x,-1.5,.2,2.6,1.81,.09,base);
   if(deco){
     for(const s of [-1,1]){
       box(x+s*.072,-2.465,.018,.02,-.96,2.68,gold);
       for(let i=0;i<3;i++)beam(x+s*.084,1.05+i*.15,x+s*(.62-i*.15),1.615,-2.44,.023,i===0?gold:bronze)
     }
   }else if(pixel){
     for(let i=0;i<5;i++)box(x,-2.434,.165+.145*i,.08,1.14+i*.1,.087,i===2?trim:frame);
     box(x,-2.459,.024,.02,-.91,1.99,lilac)
   }else{
     box(x+.044,-2.455,.012,.016,-.91,2.6,accent);
     plane(x,-1.77,.033,1.3,1.80,j%2?ice:lilac)
   }
 }
 for(const y of [-.87,1.62]){
   box(0,-2.56,11,.21,y,.14,base);
   box(0,-2.44,11,.018,y+.032,.025,trim);
   box(0,-2.44,11,.018,y+.092,.012,frame)
 }
 box(0,-2.54,11,.33,-1.13,.32,base);
 box(0,-2.54,11,.33,1.756,.156,shade);
 // Pendants give the edges of the window a different silhouette in each style.
 for(const side of [-1,1]){
   const x=side*1.845;
   if(deco){
     lathe(x,-2.24,.02,.02,1.17,.74,bronze,8);
     lathe(x,-2.24,.05,.25,1.07,.18,gold,8);
     lathe(x,-2.24,.17,.25,.75,.33,cream,8);
     lathe(x,-2.24,.045,.18,.65,.11,gold,8);
     for(let i=0;i<3;i++)lathe(x,-2.24,.187+i*.02,.19+i*.02,.79+i*.08,.018,bronze,8)
   }else if(pixel){
     box(x,-2.26,.035,.04,1.12,.69,frame);
     for(let j=0;j<5;j++){
       const w=[.12,.32,.5,.32,.12][j];
       box(x,-2.26,w,.25,.69+.096*j,.096,[lilac,coral,cream,coral,lilac][j])
     }
   }else{
     for(let i=0;i<3;i++){
       const u=x+i*.104,t=.89+i*.17;
       box(u,-2.33,.012,.016,t,1.86-t,metal);
       box(u,-2.33,.049,.058,t-.31,.34,i===1?accent:ice)
     }
   }
 }
 // Inlaid worktop and inset pad.
 box(0,-1.04,3.8,1.18,-.64,.09,deco?wood:shade);
 box(0,-.45,3.8,.012,-.614,.012,trim);
 box(-.1,-.902,1.22,.59,-.55,.006,frame);
 box(-.1,-.902,1.201,.574,-.544,.005,deco?pine:base);
 // Screen bounds are shared by all three laptops and the inline editor.
 box(-.18,-1.21,.48,.29,-.54,.023,base);
 box(-.18,-1.24,.088,.087,-.54,.31,frame);
 box(-.18,-1.227,1.395,.104,-.452,.864,base);
 box(-.18,-1.173,1.374,.012,-.441,.843,frame);
 box(-.18,-1.164,1.33,.007,-.424,.807,black);
 box(-.18,-1.161,1.31,.005,-.437,.006,trim);
 const screenCorner = (x, y) => [
   monitor.centerX + x * monitor.width / 2,
   monitor.centerY + y * monitor.height / 2,
   -monitor.depth
 ];
 quad(screenCorner(-1,-1),screenCorner(1,-1),screenCorner(1,1),screenCorner(-1,1),ice,11,0,0,0,1,1,0);
 if(deco){
   for(const s of [-1,1]){
     box(-.18+s*.678,-1.163,.012,.02,-.45,.84,gold);
     for(let i=0;i<3;i++)box(-.18+s*(.6-i*.04),-1.17,.025,.058,.397,.03+.026*i,bronze)
   }
   for(let i=-3;i<=3;i++)box(-.18+i*.048,-1.2,.044,.085,.403,.155-.03*Math.abs(i),i%2?bronze:gold)
 }else{
   for(let i=0;i<3;i++)solid(.389+i*.03,-.433,-1.15,.017,.008,[coral,mint,ice][i]);
   if(pixel){
     for(let j=0;j<10;j++)solid(-.8+j*.025,.38,-1.158,.02,.015,[coral,lilac,cyan,mint][j%4]);
     for(const s of [-1,1])box(-.18+s*.678,-1.162,.012,.006,-.41,.79,s>0?cyan:coral)
   }else box(-.18,-1.172,.38,.026,.401,.009,accent)
 }
 box(-.17,-.865,.706,.243,-.539,.024,deco?bronze:frame);
 for(let j=0;j<5;j++)for(let k=0;k<15;k++){
   if(j===4&&k>4&&k<10)continue;
   const x=-.484+k*.045,z=-.951+j*.044;
   if(deco)lathe(x,z,.017,.019,-.515,.016,scaleColor(cream,.75),8);
   else box(x,z,.04,.038,-.515,.016,pixel?(k===0||k===14?coral:j===0?lilac:[.56,.6,.88]):metal);
   plane(x,z,.019,.006,-.498,deco?wood:pixel?base:k<5?cyan:k>10?pink:accent)
 }
 box(-.169,-.775,.212,.037,-.513,.015,trim);
 box(.314,-.85,.102,.159,-.539,.044,deco?wood:frame);
 plane(.314,-.85,.009,.083,-.494,trim);
 // A framed file crest, anchored left of the screen on every desk.
 const lift=pixel?.31:0;
 box(-1.052,-1.32,.293,.17,-.55,.455+lift,base);
 box(-1.052,-1.231,.27,.017,-.426+lift,.302,frame);
 solid(-1.052,-.417+lift,-1.22,.25,.284,black);
 emblem(-1.052,-.39+lift,-1.216,.23);
 for(let j=0;j<7;j++)solid(-1.154+j*.034,-.518+lift,-1.22,.019,.016+.047*Math.abs(Math.sin(j*13.7+index)),j%2?trim:deco?cream:accent);

 if(pixel){
   // A tabletop arcade cabinet. Its pick ID is outside the file ID range.
   const id=65534,x=.832;
   const shell=(u,z,w,d,y,h,c)=>box(x+u,z-.102,w,d,y,h,c,id);
   shell(0,-1.333,.57,.39,-.55,.975,base);
   shell(0,-1.123,.539,.043,-.546,.951,frame);
   shell(0,-1.096,.507,.018,-.228,.529,black);
   art(x,-.209,-1.183,.479,.48,id);
   for(const s of [-1,1]){
     shell(s*.283,-1.295,.039,.428,-.55,.988,shade);
     shell(s*.282,-1.072,.019,.018,-.544,.977,s<0?coral:cyan);
     shell(s*.232,-1.056,.021,.025,.322,.044,cream)
   }
   shell(0,-1.139,.606,.216,.298,.152,base);
   for(let i=0;i<11;i++)shell((i-5)*.05,-1.026,.044,.014,.344,.055,[coral,lilac,cyan,mint][i%4]);
   shell(0,-1.026,.57,.016,.302,.012,coral);
   shell(0,-1.054,.589,.241,-.346,.095,frame);
   shell(0,-.932,.586,.017,-.333,.018,cyan);
   lathe(x-.145,-1.08,.055,.041,-.251,.021,black,16,id);
   shell(-.145,-.978,.019,.021,-.23,.046,ice);
   lathe(x-.145,-1.08,.029,.045,-.189,.033,coral,16,id);
   lathe(x-.145,-1.08,.045,.018,-.156,.023,coral,16,id);
   for(let j=0;j<3;j++)lathe(x+.045+.072*j,-1.091-.023*j,.032,.03,-.25,.029,[mint,coral,gold][j],16,id);
   shell(0,-1.09,.157,.028,-.507,.124,black);
   shell(0,-1.064,.081,.023,-.445,.014,coral);
   // Sprouting pixel cactus in a two-tone pot.
   box(-.786,-.816,.17,.15,-.55,.118,coral);
   box(-.786,-.816,.195,.171,-.447,.036,lilac);
   box(-.786,-.816,.073,.066,-.411,.248,mint);
   for(const s of [-1,1]){
     box(-.786+s*.055,-.816,.085,.04,-.348+.027*s,.034,[.07,.65,.5]);
     box(-.786+s*.094,-.816,.038,.044,-.35+.027*s,.107,mint)
   }
   box(-.78,-.815,.052,.05,-.17,.042,coral);
   box(-.78,-.80,.023,.048,-.157,.019,cream)
 }else if(deco){
   // Mahogany mantel clock and sunburst moulding.
   const x=.846;
   for(let i=0;i<3;i++)box(x,-1.406,.69-.068*i,.324-.024*i,-.55+i*.061,.06,i===1?gold:wood);
   for(let j=-5;j<=5;j++){
     const t=.63-.043*Math.abs(j);
     box(x+j*.056,-1.4,.054,.246,-.37,t,Math.abs(j)%2?wood:bronze);
     box(x+j*.056,-1.267,.014,.026,-.37,t-.022,gold)
   }
   art(x,-.327,-1.24,.517,.517);
   // Banker lamp with a ribbed green glass shade and brass pull chain.
   lathe(-1.021,-1.01,.17,.126,-.55,.052,bronze);
   lathe(-1.021,-1.01,.11,.044,-.498,.045,gold);
   lathe(-1.021,-1.01,.021,.016,-.453,.714,bronze);
   lathe(-1.021,-1.01,.04,.04,.15,.05,gold);
   const shadePoint=(s,j)=>[-1.012+s*.179,.174+.116*Math.sin(j*.19635),-1.01+.106*Math.cos(j*.19635)];
   for(let i=0;i<16;i++){
     const c=[.018,.193+.24*Math.sin(i*.196)+.26*Math.exp(-((i-4)**2)),.17];
     quad(shadePoint(-1,i),shadePoint(1,i),shadePoint(1,i+1),shadePoint(-1,i+1),c);
     for(const s of [-1,1]){
       const p=shadePoint(s,i),q=shadePoint(s,i+1);
       quad(p,q,[p[0],.174,-1.01],[p[0],.174,-1.01],pine)
     }
   }
   box(-1.012,-1.01,.348,.205,.156,.022,cream);
   box(-1.012,-.898,.369,.012,.172,.014,gold);
   box(-.932,-.942,.006,.006,-.038,.201,gold);
   lathe(-.932,-.942,.012,.016,-.074,.04,gold);
   for(let j=0;j<3;j++){
     const u=.737+j*.027,w=.41-j*.047;
     box(u,-.932,w,.21,-.55+j*.058,.056,[wood,pine,bronze][j]);
     solid(u,-.538+j*.058,-.825,w-.035,.027,cream)
   }
   lathe(.724,-.95,.056,.04,-.376,.08,black);
   lathe(.724,-.95,.043,.043,-.296,.021,gold);
   beam(.724,-.277,.844,-.08,-.949,.016,cream)
 }else{
   // Holographic miniature. The centre tower marks the current floor.
   const x=.834,z=-1.244;
   lathe(x,z,.303,.303,-.55,.094,metal,12);
   lathe(x,z,.304,.304,-.456,.015,cyan,12);
   lathe(x,z,.295,.266,-.441,.045,black,12);
   lathe(x,z,.253,.235,-.396,.012,scaleColor(accent,.68),12);
   for(let j=0;j<9;j++){
     const u=x+(j%3-1)*.116,v=z+(Math.floor(j/3)-1)*.116;
     const t=j===4?.59:.12+.26*((b.seed>>>(2*j))%13)/12;
     const c=j===4?cyan:j%2?accent:lilac;
     box(u,v,.085,.086,-.354,t,scaleColor(c,.69),0,14);
     for(let k=1;k<=5;k++)box(u,v,.09,.092,-.36+t*k/5,.007,c);
     if(j===4){
       box(u,v,.009,.01,.234,.125,ice);box(u,v,.025,.025,.352,.025,coral);
       box(u,v,.105,.105,-.349+t*(index+.5)/b.f.rooms.length,.018,cream)
     }
   }
   for(const j of [0,1]){
     const point=(i,h)=>[x+.33*Math.cos(i*.15708),-.095+h+.143*Math.sin(i*.15708+j*2),z+.32*Math.sin(i*.15708)];
     for(let i=0;i<40;i++)quad(point(i,0),point(i+1,0),point(i+1,.009),point(i,.009),j?accent:cyan)
   }
   lathe(-.729,-.876,.083,.09,-.55,.193,metal);
   lathe(-.729,-.876,.091,.091,-.357,.011,accent);
   lathe(-.729,-.876,.078,.078,-.346,.001,black);
   box(-.824,-.876,.074,.026,-.498,.09,frame);
   solid(-.729,-.49,-.785,.076,.049,black);
   solid(-.729,-.467,-.782,.05,.011,cyan);
   // Bioluminescent foliage beside the projector.
   box(1.53,-1.49,.23,.222,-.55,.19,metal);
   for(let j=0;j<14;j++){
     const a=j*2.4,r=.1+j%4*.039;
     const p=[1.53+Math.cos(a)*r,-.19+.23*Math.sin(j*9.6)**2,-1.49+Math.sin(a)*r];
     const m=[(1.53+p[0])/2,p[1]-.052,(-1.49+p[2])/2];
     quad([1.53,-.36,-1.49],[m[0]-.04,m[1],m[2]],p,[m[0]+.04,m[1],m[2]],[.038,.32+.16*(j%4),.38+.09*(j%3)])
   }
 }
}
