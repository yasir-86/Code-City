function buildShops(context) {
  const {quad, sign, metal, roof, black, ice, warm, pink, scaleColor, x, h, id, kind, neon, mint, gold, violet, rose, accent, y, top, block, label, localPoint, beam, circle, footprint, connectWalls, shell, original} = context;
  if(kind<5){
    const fuel=kind===0;
    const v=fuel?-.74:-.28,depth=fuel?.49:.91,front=v+depth;
    shell(0,v,1.29,depth,y,h);
    block(0,v,2.68,depth*2+.09,top,.095,metal);
    block(0,v,2.71,depth*2+.12,top+.084,.043,accent);
    block(0,v,2.62,depth*2+.027,top+.127,.023,roof);
    if(original){
      for(let i=0;i<4;i++)block(-.85+i*.15,v,.085,depth*.8,top+.148,.046,metal);
      block(.7,v,.56,.46,top+.13,.19,roof);
    }
    for(const u of [-1.26,1.26])block(u,front+.03,.064,.072,y,h,accent);
    if(fuel){
      block(0,.67,2.7,1.12,top+.01,.16,black);
      block(0,.67,2.75,1.16,top+.11,.062,gold);
      block(0,.67,2.75,1.17,top+.01,.033,ice);
      block(0,.67,2.64,1.08,top+.17,.018,roof);
      for(let i=-2;i<=2;i++)block(i*.48,.67,.41,.82,top+.19,.01,metal);
      for(const u of [-.82,0,.82]){
        block(u,.46,.093,.1,y,h,roof);
        block(u,.76,.56,.45,y,.065,metal);
        block(u,.76,.27,.26,y+.06,.41,[.72,.16,.042]);
        block(u,.76,.31,.27,y+.4,.27,[.48,.55,.65]);
        block(u,.91,.24,.036,y+.46,.13,black);
        block(u,.93,.16,.01,y+.51,.038,mint);
        beam(localPoint(u+.135,.87,.63),localPoint(u+.22,.81,.34),.024,black)
      }
      block(-1.14,1.14,.064,.064,y,1.69,metal);
      block(-1.14,1.14,.55,.1,1.57,.48,gold);
      label(-1.14,1.20,1.62,.51,.32,ice,'98');
      label(0,1.26,top+.01,1.65,.22,gold,'NOVA  FUEL')
    }else{
      const title=['','ARCADE','RAMEN','CINEMA','VINYL'][kind];
      block(0,front+.16,2.7,.46,top-.24,.19,metal);
      block(0,front+.16,2.73,.48,top-.25,.035,accent);
      label(0,front+.405,top-.205,2.05,.31,accent,title);
      if(kind===1){
        for(const u of [-.91,-.5,.5,.91]){
         block(u,1.01,.32,.32,y,.62,black);
         block(u,1.18,.256,.022,y+.33,.215,scaleColor(neon,.21));
         for(let j=-1;j<=1;j++)block(u+j*.066,1.194,.044,.011,y+.38,.037+(j+1)*.037,u>0?mint:rose);
         block(u,1.18,.33,.15,y+.24,.057,neon);
         block(u+.06,1.22,.033,.04,y+.29,.072,gold)
        }
        if(original){
          const rows=['001000100','000101000','001111100','011010110','111111111','101111101','101000101','000101000'];
          rows.forEach((s,j)=>[...s].forEach((bit,i)=>{if(bit==='1')block((i-4)*.096,.13,.095,.09,top+.19+(7-j)*.096,.096,j===3?ice:rose)}))
        }
      }else if(kind===2){
        for(let j=-4;j<=4;j++){
         block(j*.286,.89,.28,.73,top-.34,.081,j%2?warm:accent);
         if(j%2===0)block(j*.286,1.13,.18,.18,top-.67,.28,gold)
        }
        block(0,1.04,2.25,.22,y+.35,.088,roof);
        for(let j=-2;j<=2;j++){
         block(j*.42,1.29,.055,.055,y,.21,roof);block(j*.42,1.29,.23,.19,y+.21,.056,pink)
        }
        if(original){
          for(let i=-1;i<=1;i++)beam(localPoint(i*.31,.1,top+.15),localPoint(i*.31+.14,.1,top+.61),.033,warm)
        }
      }else if(kind===3){
        if(original){
          block(0,.09,2.48,.23,top+.12,.59,metal);
          label(0,.215,top+.21,2.35,.4,warm,'NOW SHOWING');
          for(let i=-6;i<=6;i++)for(const a of [.15,.64])block(i*.19,.22,.061,.061,top+a,.062,gold);
        }
        for(const u of [-.94,.94]){
          block(u,1,.32,.32,y,.61,black);block(u,1,.34,.34,y+.57,.045,rose)
        }
      }else{
        if(original){
          for(const r of [.46,.36,.13])circle(0,.11,top+.57,r,r<.2?rose:mint);
        }
        for(let j=0;j<7;j++)block((j-3)*.31,1,.22,.37,y,.17+.052*(j%4),j%2?rose:neon)
      }
    }
    return
  }
  // Each storefront has a raised sign and a street-facing display.
  if(kind>=15&&kind<=21){
    const tint=[rose,ice,mint,[.15,.78,1],pink,gold,violet][kind-15];
    const title=['GLAZE','PIANO','BLOOM','SURF','MOTEL','CYCLES','SPIN'][kind-15];
    shell(0,-.33,1.23,.87,y,h);
    block(0,-.28,2.61,1.99,top,.12,roof);
    block(0,-.28,2.65,2.02,top+.07,.044,tint);
    block(0,.74,2.65,.6,top-.23,.18,metal);
    block(0,.74,2.68,.64,top-.24,.041,tint);
    label(0,1.068,top-.20,1.8,.24,tint,title);
    for(const s of [-1,1])block(s*1.22,.8,.074,.084,y,h-.22,tint);
    if(kind===15){
      if(original){
        // A frosted torus with sugar sprinkles above the bar.
        circle(0,.12,top+.65,.37,gold,.145);
        circle(0,.248,top+.66,.37,rose,.105);
        for(let i=0;i<13;i++){
          const t=i*6.28/13,u=.38*Math.sin(t),a=top+.65+.38*Math.cos(t);
          beam(localPoint(u,.37,a),localPoint(u+.045,.37,a+(i%2?.052:-.052)),.017,i%3?ice:mint)
        }
      }
      block(0,1,1.92,.33,y+.37,.09,rose);
      for(let i=-1;i<=1;i++){
        block(i*.52,1.29,.07,.07,y,.22,metal);block(i*.52,1.29,.24,.22,y+.22,.063,warm)
      }
    }else if(kind===16){
      for(let i=0;i<12;i++){
        block((i-5.5)*.194,.93,.181,.62,y+.25,.18,ice);
        if(![2,6,9,11].includes(i))block((i-5)*.194,.78,.09,.34,y+.4,.11,black)
      }
      if(original){
        for(const u of [-.29,.29]){
          block(u,0,.065,.083,top+.25,.72,rose);
          block(u-.094,.01,.26,.123,top+.18,.17,rose)
        }
        beam(localPoint(-.29,0,top+.88),localPoint(.29,0,top+1.01),.068,rose)
      }
    }else if(kind===17){
      for(let i=-2;i<=2;i++){
        block(i*.48,.87,.44,.6,top-.31,.083,i%2?warm:mint);
        block(i*.45,1,.37,.4,y,.23,roof);
        for(let j=-1;j<=1;j++){
          const u=i*.45+.107*j,a=y+.4+.07*Math.cos(i*8+j);
          block(u,1,.047,.054,y+.23,a-y-.23,mint);
          block(u,1,.12,.12,a,.105,j===0?gold:i%2?rose:violet)
        }
      }
      if(original){
        for(let i=0;i<6;i++)circle(.22*Math.cos(i*1.047),.2,top+.56+.22*Math.sin(i*1.047),.145,rose,.036);
        block(0,.2,.24,.2,top+.45,.23,gold)
      }
    }else if(kind===18){
      for(const s of [-1,1]){
        const u=s*1.3;
        if(original){
          quad(localPoint(u,-1.23,top),localPoint(u,.74,top),localPoint(0,.74,top+.74),localPoint(0,-1.23,top+.74),[.08,.29,.45],0,id);
          beam(localPoint(u,.75,top),localPoint(0,.75,top+.74),.047,mint);
        }
        for(let j=0;j<3;j++){
          const x=s*(.63+j*.22),a=1.09-j*.087;
          beam(localPoint(x,1.14,y),localPoint(x-s*.16,.88,a),.073,j===0?warm:j===1?rose:neon);
          beam(localPoint(x-s*.16,.88,a),localPoint(x-s*.19,.847,a+.13),.038,ice)
        }
      }
      if(original){
        label(0,.77,top+.08,1.14,.27,ice,'WAVE')
      }
    }else if(kind===19){
      if(original){
        block(-.81,.41,.68,.16,top+.115,.65,black);
        label(-.81,.5,top+.21,.6,.43,pink,'24H');
      }
      for(let i=-2;i<=2;i++){
        block(i*.46,.58,.33,.055,y,.63,metal);
        block(i*.46+.09,.62,.043,.04,y+.24,.04,warm);
        block(i*.46,.62,.28,.033,y+.66,.049,ice)
      }
      if(original){
        for(let i=0;i<3;i++)block(.55,-.1,.95,.31,top+.18+i*.13,.055,i===1?neon:rose)
      }
    }else if(kind===20){
      if(original){
        for(const s of [-1,1])circle(s*.54,0,top+.49,.31,gold,.046);
        const link=(x,a,u,t)=>beam(localPoint(x,.02,top+a),localPoint(u,.02,top+t),.042,neon);
        link(-.54,.49,0,.49);link(0,.49,.34,.86);link(.34,.86,-.23,.86);
        link(-.23,.86,-.54,.49);link(0,.49,-.27,.99);link(.54,.49,.27,1.04);
      }
      for(const s of [-1,1])for(let j=0;j<3;j++)block(s*.77,.96,.57,.55,y+j*.15,.117,j===1?roof:black)
    }else{
      for(const u of [-.76,0,.76]){
        block(u,.83,.59,.49,y,.65,metal);
        circle(u,1.089,y+.32,.21,mint,.025);
        block(u,1.087,.26,.04,y+.56,.04,neon)
      }
      if(original){
        connectWalls(footprint(0,0,.27,.27,top+.29,8),footprint(0,0,.27,.27,top+.93,8),ice,false);
        connectWalls(footprint(0,0,.31,.31,top+.93,8),footprint(0,0,.02,.02,top+1.36,8),pink,false);
        for(const s of [-1,1])beam(localPoint(s*.2,0,top+.47),localPoint(s*.43,0,top+.14),.09,rose);
        circle(0,.26,top+.68,.11,violet,.046);
        block(0,0,.23,.2,top+.11,.18,gold)
      }
    }
    return
  }
}
