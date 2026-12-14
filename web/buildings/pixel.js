function buildPixel(context) {
  const {h, kind, neon, y, top, block, shell, shop, variant, pixel, vent, badge} = context;
  // Handheld-style skyline. Fine ledges, staggered glass, ribbon signs and
  // narrow aerials keep even the tallest buildings at the same pixel scale.
  const navy=[.057,.043,.16],tile=[.19,.14,.37],pop=[1,.22,.56],aqua=[.28,1,.84];
  const ink=[neon,pop,aqua,[1,.72,.23]][variant];
  const trim=(u,v,w,d,a,c)=>{
    block(u,v,w+.08,d+.08,a-.125,.115,navy);
    block(u,v,w+.12,d+.12,a-.057,.052,c);
    block(u,v,w+.06,d+.06,a-.008,.038,tile)
  };
  let cap=shop?1.22:.86;
  if(shop){
    for(const s of [-1,1]){
      block(s*1.305,vent,.096,kind===0?1.08:1.92,y,h,navy);
      block(s*1.33,vent,.065,kind===0?1.09:1.93,y,.08,ink)
    }
    for(let i=-5;i<=5;i++)block(i*.236,kind===0?1.17:.965,.231,.22,top-.33,.09,i%2?ink:tile)
  }else if(kind===10||kind===34){
    // An open arch or a pair of towers with pixel-thin skybridges.
    cap=1.25;
    for(const s of [-1,1]){
      shell(.815*s,0,.455,.84,y,h,s<0?neon:ink);
      for(const t of [.18,.82,1])trim(.815*s,0,.93,1.71,y+h*t,s<0?ink:neon)
    }
    for(const t of kind===10?[.31,.67,.94]:[.81,.91]){
      shell(0,0,.368,.49,y+h*t,.38,ink);
      trim(0,0,.73,1,y+h*t+.38,neon)
    }
  }else{
    const tower=isTall(kind),tiers=tower?9:6;
    for(let j=0;j<tiers;j++){
      const a=y+h*j/tiers,f=j/(tiers-1);
      let w=1.19,d=.96,u=0;
      if([9,27,33].includes(kind)){w=1.22-.32*f-.085*(j%2);d=w}
      else if([11,14,30].includes(kind)){u=.098*Math.round(3*Math.sin(j*.82));w=.97-.21*f;d=.93-.19*f}
      else if([6,7,22,31,32].includes(kind)){w=1.23-.086*Math.round(7*f);d=w}
      else if([5,13,23,26].includes(kind)){w=1.04+.078*Math.round(2*Math.sin(j*.8));d=1.02}
      else{w=1.18-(j>=tiers-2?.19:0)-(j===tiers-1?.14:0);d=.92}
      shell(u,0,w,d,a,h/tiers,j%4===3?ink:neon);
      if(j===tiers-1||j%3===1||kind===9||kind===33)trim(u,0,2*w,2*d,a+h/tiers,j%2?ink:neon);
      if(j===tiers-1)cap=w
    }
    // Pixel inlays on the lower facade, kept clear of the selectable glass.
    for(const s of [-1,1]){
      const u=s*(kind===11||kind===14||kind===30?.72:1.05);
      block(u,0,.132,2.02,y,h*.22,navy);
      block(u,0,.064,2.044,y+.06,h*.22-.11,ink)
    }
  }
  const base=top+(shop?.17:.04),tall=isTall(kind);
  const pad=shop?1.1:Math.min(1.02,cap);
  block(0,vent,2*pad,shop?.65:1.18,base,.112,navy);
  block(0,vent,2*pad-.07,shop?.59:1.1,base+.1,.044,ink);
  const rise=shop?0:kind%3+1;
  for(let j=0;j<rise;j++){
    const w=pad*(1.55-.27*j);
    block(0,vent,w,.92-j*.18,base+.144+j*.14,.14,j%2?tile:navy)
  }
  const start=base+.144+rise*.14;
  const size=shop?1.18:tall?1.79:1.49;
  for(const s of [-1,1]){
    const t=shop?.27:.37+.14*((kind+(s>0?1:0))%4);
    const u=s*pad*.88;
    block(u,vent,.085,.085,base+.14,t,tile);
    block(u,vent,.115,.115,base+.14+t,.114,s<0?pop:aqua)
  }
  block(0,vent,.083,.083,start,.24,tile);
  badge(0,vent,start+.03,size,ink);
}
