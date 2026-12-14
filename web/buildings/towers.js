function buildTowers(context) {
  const {quad, metal, roof, ice, warm, pink, b, x, h, id, kind, side, neon, mint, gold, violet, rose, y, top, block, label, localPoint, beam, circle, footprint, connectWalls, shell, rim} = context;
  if(kind===22){
    // Harbour lighthouse with a lantern room and balcony.
    for(let i=0;i<4;i++){
      const w=1.08-i*.13;
      connectWalls(footprint(0,0,w,w,y+h*i/4,12),footprint(0,0,w-.13,w-.13,y+h*(i+1)/4,12),i%2?ice:neon);
      rim(y+h*i/4,w+.045,w+.045,i%2?pink:ice,12)
    }
    rim(top,.92,.92,metal,12);
    for(let i=0;i<8;i++)block(.52*Math.sin(i*.785),.52*Math.cos(i*.785),.063,.063,top,.78,roof);
    block(0,0,.67,.67,top+.12,.51,warm);
    connectWalls(footprint(0,0,.77,.77,top+.77,12),footprint(0,0,.05,.05,top+1.24,12),[.61,.12,.15],false);
    block(0,0,.053,.053,top+1.21,.27,gold)
  }else if(kind===23){
    shell(0,0,1.27,.82,y,h);rim(top,1.29,.85,neon);
    for(const s of [-1,1])beam(localPoint(.84*s,0,top),localPoint(0,0,top+1.26),.082,roof);
    for(const v of [-.19,.19])circle(0,v,top+1.26,1.01,v>0?rose:neon,.035);
    for(let j=0;j<10;j++){
      const u=Math.cos(j*.628),a=top+1.26+Math.sin(j*.628);
      beam(localPoint(0,0,top+1.26),localPoint(u,0,a),.021,ice);
      block(u,0,.205,.51,a-.13,.19,j%2?gold:violet)
    }
  }else if(kind===24){
    shell(0,0,1.07,.99,y,h);
    for(const s of [-1,1])for(const t of [-1,1])beam(localPoint(s*.88,t*.76,top),localPoint(s*.57,t*.54,top+.85),.076,roof);
    connectWalls(footprint(0,0,.71,.71,top+.38,12),footprint(0,0,1.1,1.1,top+.71,12),metal,false);
    connectWalls(footprint(0,0,1.1,1.1,top+.71,12),footprint(0,0,1.1,1.1,top+1.42,12),[.09,.28,.46],false);
    for(const a of [.71,1.04,1.41])rim(top+a,1.11,1.11,mint,12);
    connectWalls(footprint(0,0,1.12,1.12,top+1.47,12),footprint(0,0,.21,.21,top+1.72,12),roof,false)
  }else if(kind===25){
    shell(0,-.21,1.24,.91,y,h);
    for(let j=-2;j<=2;j++){
      block(j*.54,1.06,.14,.19,y,h,roof);
      block(j*.54,1.06,.24,.26,top-.26,.15,warm)
    }
    for(let j=0;j<3;j++)block(0,.99+j*.104,2.59,.42,y,.29-.083*j,metal);
    for(const s of [-1,1]){
      quad(localPoint(1.38*s,-1.14,top),localPoint(1.38*s,1.23,top),localPoint(0,1.23,top+.91),localPoint(0,-1.14,top+.91),metal,0,id);
      beam(localPoint(1.38*s,1.24,top),localPoint(0,1.24,top+.91),.05,gold)
    }
    quad(localPoint(-1.38,1.22,top),localPoint(1.38,1.22,top),localPoint(0,1.22,top+.91),localPoint(0,1.22,top+.91),roof,0,id);
    label(0,1.24,top+.12,1.52,.29,warm,'LIBRARY')
  }else if(kind===26){
    shell(0,0,1.1,1.04,y,h,neon,8);
    block(0,0,.4,.42,top,.63,roof);
    const dish=(r,a)=>footprint(0,0,r,r,top+a,16).map(([X,Y,Z])=>[X,Y+(X-x)*.46,Z]);
    connectWalls(dish(.16,.48),dish(1.21,1.03),[.22,.31,.47],false);
    const ring=dish(1.21,1.04);
    for(let i=0;i<16;i++){
      beam(ring[i],ring[(i+1)%16],.035,neon);
      if(i%4===0)beam(ring[i],localPoint(-.43*side,0,top+1.57),.022,ice)
    }
    block(-.43*side,0,.17,.17,top+1.55,.17,rose)
  }else if(kind===27){
    for(let i=0;i<5;i++){
      const a=y+i*h/5,w=1.22-.105*i,v=(i%2-.5)*.42;
      shell(0,v,w,.91,a,h/5);
      block(0,v,w*2+.23,2.04,a+h/5-.12,.13,roof);
      block(0,v,w*2+.24,2.05,a+h/5-.14,.038,mint);
      for(let k=-1;k<=1;k++)block(k*w*.76,v+.89,.32,.22,a+h/5,.12+.075*(k+1),[.03,.52,.25])
    }
    block(0,0,.16,.16,top,.51,metal);block(0,0,.72,.7,top+.37,.46,mint)
  }else if(kind===28){
    shell(0,-.29,1.2,.94,y,h);
    for(const u of [-.85,.85]){
      shell(u,.76,.44,.44,y,h,ice,8);
      connectWalls(footprint(u,.76,.57,.57,top,8),footprint(u,.76,.02,.02,top+1.76,8),[.25,.17,.43],false);
      block(u,.76,.075,.075,top+1.63,.35,warm)
    }
    circle(0,.68,top-.66,.37,rose,.032);
    for(let i=0;i<6;i++)beam(localPoint(0,.68,top-.66),localPoint(.35*Math.sin(i*1.047),.68,top-.66+.35*Math.cos(i*1.047)),.02,gold);
    for(const s of [-1,1])beam(localPoint(s*1.17,-.32,top),localPoint(0,-.32,top+1.2),.083,neon)
  }else if(kind===29){
    shell(0,0,1.24,.87,y,h);rim(top,1.29,.94,gold);
    for(const s of [-1,1])beam(localPoint(s*.92,0,top),localPoint(s*.43,0,top+.72),.038,ice);
    const slice=i=>Array.from({length:10},(_,j)=>{
      const a=i*Math.PI/8,r=Math.sin(a)*.55;
      return localPoint(1.32*Math.cos(a),r*Math.sin(.628*j),top+1.12+r*Math.cos(.628*j))
    });
    for(let i=0;i<8;i++){
      const A=slice(i),B=slice(i+1);
      for(let j=0;j<10;j++){const k=(j+1)%10;quad(A[j],A[k],B[k],B[j],(i===1||i===6)?gold:j===2?neon:roof,0,id)}
    }
    block(0,0,.65,.38,top+.36,.23,metal);
    block(-1.04,0,.32,.085,top+.62,1.04,rose)
  }else if(kind===30){
    const ring=(a,w,u)=>footprint(u,0,w,w,a,6);
    for(const [u,w,t] of [[-.79,.52,.58],[.76,.56,.73],[0,.89,1]]){
      const a=y+h*t,A=ring(y,w,u),B=ring(a,w*.77,u*.91),C=ring(a+1.41,.026,u*.91+.23);
      connectWalls(A,B);connectWalls(B,C,[.21,.19,.48],false);
      for(let j=0;j<6;j+=2){beam(A[j],B[j],.024,neon);beam(B[j],C[j],.022,ice)}
    }
  }else if(kind===31){
    for(let i=0;i<5;i++){
      const w=1.29-.18*i,a=y+h*i/5;
      shell(0,0,w,w,a,h/5);rim(a+h/5,w+.044,w+.044,gold);
      for(const u of [-w,w])for(const v of [-w,w])block(u,v,.074,.074,a,h/5,warm)
    }
    for(let j=0;j<8;j++){
      const u=.53*Math.sin(.785*j),v=.53*Math.cos(.785*j);
      beam(localPoint(u,v,top),localPoint(u*.4,v*.4,top+1.32),.045,gold)
    }
    block(0,0,.09,.09,top,2.15,ice);block(0,0,.13,.13,top+2.12,.12,pink)
  }else if(kind===32){
    connectWalls(footprint(0,0,1.13,1.13,y,10),footprint(0,0,.62,.62,top,10));
    for(let j=0;j<4;j++)rim(y+h*j*.25,1.15-j*.126,1.15-j*.126,mint,10);
    block(0,0,.19,.21,top,1.17,metal);
    circle(0,.29,top+1.17,1.16,ice,.027);
    for(let j=0;j<3;j++){
      const p=(a,r)=>localPoint(Math.sin(a+j*2.094)*r,.29,top+1.17+Math.cos(a+j*2.094)*r);
      quad(p(0,0),p(.26,.5),p(0,1.13),p(-.28,.6),mint,0,id)
    }
    block(0,.3,.2,.29,top+1.07,.2,neon)
  }else if(kind===33){
    for(let i=0;i<6;i++){
      const a=y+h*i/6,w=i%2?1.14:.95;
      connectWalls(footprint(0,0,w*.78,w*.78,a,8),footprint(0,0,w,w,a+h/12,8),i%2?neon:rose);
      connectWalls(footprint(0,0,w,w,a+h/12,8),footprint(0,0,w*.78,w*.78,a+h/6,8),i%2?neon:rose);
      rim(a,w*.84,w*.84,warm,8)
    }
    block(0,0,.17,.17,top,.67,gold)
  }else if(kind===34){
    // Two curving slabs meet at the apex, with a hollow central arch.
    for(const s of [-1,1]){
      const slab=i=>footprint(s*(.29+.61*Math.cos(i*Math.PI/20)),0,.385,.88,y+h*i/10);
      for(let j=0;j<10;j++){
        const A=slab(j),B=slab(j+1);connectWalls(A,B);
        for(const k of [0,1])beam(A[k],B[k],.042,s>0?rose:ice)
      }
    }
    block(0,0,1.4,1.8,top,.35,metal);rim(top+.34,.71,.92,neon)
  }else if(kind===5){
   shell(0,0,1.18,1.18,y,h,neon,12);rim(top,1.21,1.21,mint,12);
   for(let j=0;j<5;j++){
     const ring=k=>footprint(0,0,1.06*Math.cos(k*.306),1.06*Math.cos(k*.306),top+.06+Math.sin(k*.306),12);
     const a=ring(j),b=ring(j+1);connectWalls(a,b,j%2?[.048,.32,.29]:[.06,.23,.29],false);
     a.forEach((p,i)=>{if(i%2===0)beam(p,b[i],.018,mint)})
   }
   for(const s of [-1,1])for(let i=-1;i<=1;i++)block(i*.68,s*1.17,.45,.26,.15,.34,[.05,.47,.31])
  }else if(kind===6){
   shell(0,0,1.02,1.02,y,h);
   block(0,0,1.68,1.68,top,1.25,metal);
   for(const dir of [-1,1]){
    circle(0,.85*dir,top+.61,.47,warm);
    for(let j=0;j<12;j++){const a=j*Math.PI/6;block(.37*Math.sin(a),.86*dir,.043,.044,top+.59+.37*Math.cos(a),.055,ice)}
    for(const [u,a] of [[-.21,.14],[.14,.32]])beam(localPoint(0,.89*dir,top+.61),localPoint(u,.89*dir,top+.61+a),.026,warm)
   }
   connectWalls(footprint(0,0,1,1,top+1.25),footprint(0,0,.06,.06,top+2.05),[.18,.19,.4],false);
   rim(top+1.23,1,1,neon)
  }else if(kind===7){
   shell(0,0,.89,.89,y,h,neon,8);
   for(const s of [-1,1])beam(localPoint(s*.64,0,top),localPoint(0,0,top+1.97),.059,roof);
   for(let j=0;j<5;j++)rim(top+j*.34,.83-j*.14,.83-j*.14,j%2?rose:ice,8);
   block(0,0,.06,.06,top,2.44,neon);block(0,0,.1,.1,top+2.4,.11,pink)
  }else if(kind===8){
   shell(0,0,1.27,.98,y,h);
   for(let j=-1;j<=1;j++){
     const u=j*.78;
     connectWalls(footprint(u,0,.32,.32,top,8),footprint(u,0,.21,.21,top+1.4,8),roof,false);
     for(const a of [.85,1.15,1.41])connectWalls(footprint(u,0,.27,.27,top+a,8),footprint(u,0,.27,.27,top+a+.087,8),mint,false)
   }
   for(const s of [-1,1])block(s*1.28,0,.103,1.5,.23,h*.89,metal)
  }else if(kind===9){
    for(let i=0;i<4;i++){
     const a=y+h*i/4,t=a+h/4,w=1.14-.115*i;
     shell(0,0,w,w,a,h/4);
     connectWalls(footprint(0,0,w+.22,w+.22,t-.14),footprint(0,0,w-.12,w-.12,t+.05),metal,false);
     rim(t-.16,w+.22,w+.22,i%2?neon:rose)
    }
    block(0,0,.078,.078,top,.99,warm);
    for(let j=0;j<4;j++)rim(top+.12+j*.18,.4-j*.08,.4-j*.08,neon,8)
  }else if(kind===10){
    for(const u of [-.82,.82]){
     shell(u,0,.51,.95,y,h);
     block(u,0,.88,1.67,top,.42,metal);block(u,0,.93,1.72,top+.36,.06,ice);
     block(u,0,.065,.065,top+.4,.85,neon)
    }
    for(const a of [.32,.77]){
      shell(0,0,.346,.54,y+h*a,.62,ice);
      block(0,0,.76,1.1,y+h*a,.048,neon)
    }
  }else if(kind===11){
    const ring=i=>footprint(0,0,.92,.92,y+h*i/12,4,i*.132);
    for(let j=0;j<12;j++){
      const a=ring(j),b=ring(j+1);connectWalls(a,b);
      a.forEach((p,i)=>beam(p,b[i],.028,i%2?ice:neon))
    }
    rim(top,.74,.74,neon,12)
  }else if(kind===12){
    shell(0,0,1.22,.83,y,h);
    for(const s of [-1,1]){
      block(1.04*s,0,.36,1.66,top,1.9,metal);
      for(const dir of [-1,1])block(s*.87,dir*.84,.06,.047,y,h+1.95,rose)
    }
    block(0,0,2.45,1.73,top+1.9,.36,metal);block(0,0,2.49,1.76,top+1.93,.06,rose);
    circle(0,0,top+.95,.61,neon)
  }else if(kind===13){
    shell(0,0,.87,.87,y,h,neon,16);
    for(const a of [.32,.71,.94])rim(y+h*a,1.03,1.03,ice,16);
    for(const s of [-1,1])circle(0,0,top+.34,1.31,s>0?mint:neon,.05,Math.PI*.5+s*.39);
    block(0,0,.099,.099,top,1.46,ice)
  }else{
    const ring=i=>footprint(.48*Math.sin(i*.31),0,1.18-.084*i,.83,y+h*i/10);
    for(let i=0;i<10;i++){
      const a=ring(i),b=ring(i+1);connectWalls(a,b);
      for(const j of [0,3])beam(a[j],b[j],.047,gold)
    }
    block(.13,0,.064,.064,top,1.37,ice)
  }
}
