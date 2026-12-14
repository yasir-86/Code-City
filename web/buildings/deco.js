function buildDeco(context) {
  const {warm, scaleColor, h, kind, neon, y, top, block, localPoint, beam, footprint, connectWalls, shell, shop, variant, vent, badge} = context;
  const brass=[1,.71,.32],stone=[.063,.16,.19],jade=[.21,.81,.69];
  const v=vent,base=top+(shop?.18:0);
  if(shop){
    const d=kind===0?.54:.96;
    for(const s of [-1,1]){
      shell(s*1.28,v,.18,d,y,h,jade);
      for(const j of [-1,1]){
        block(s*1.36,v+j*d,.062,.063,y,h+.31,brass);
        block(s*1.36,v+j*d,.133,.14,top+.29,.067,warm)
      }
    }
  }else{
    shell(0,0,.94,.92,y,h,neon,kind%3===0?8:4);
    for(const s of [-1,1]){
      for(let j=0;j<3;j++){
        const t=h*(.32+.22*j+.061*variant),u=s*(1.32-.32*j),d=.777+j*.23+.04*variant;
        shell(u,0,.16,d,y,t,jade);
        block(u,0,.33,d*2+.02,y+t,.105,stone);
        block(u,0,.35,d*2+.058,y+t+.094,.054,brass);
        for(const f of [-1,1])block(u,f*(d+.017),.046,.052,y,t+.18,brass)
      }
      const u=(.46+.132*variant)*s;
      shell(u,0,.23,1.06,y,h,jade);
      for(const f of [-1,1]){
        const v=1.09*f;
        block(u,v,.21,.14,y,h+.38,stone);
        block(u,v+f*.076,.054,.025,y,h+.49,brass);
        connectWalls(footprint(u,v,.17,.17,top+.38),footprint(u,v,.015,.015,top+.82),brass,false)
      }
    }
  }
  // Gilded crest built from the parapet up. The file's emblem is inlaid
  // on both faces. Silhouette, height and finial vary with landmark type.
  const w=shop?1.32:1.08,d=shop?.36:.95;
  for(let i=0;i<3;i++){
    block(0,v,w*2-i*.32,2*d-i*.11,base+i*.13,.125,stone);
    block(0,v,w*2-i*.32+.02,2*d-i*.11+.02,base+i*.13+.098,.036,brass)
  }
  const a=base+.39,r=shop?.39:.57;
  block(0,v,r*2+.08,.49,a,r*2,stone);
  for(const f of [-1,1]){
    badge(0,v+f*.25,a,r*2,scaleColor(brass,.83));
    block(f*(r+.036),v,.052,.54,a,r*2,brass)
  }
  const apex=a+2*r;
  if(shop||[5,7,12,13,23,26,29,32,34].includes(kind)){
    // Sunburst fans and a fluted central keystone.
    for(let j=-4;j<=4;j++){
      const theta=j*.33,t=shop?1.02:1.51;
      beam(localPoint(0,v,a+.02),localPoint(t*Math.sin(theta),v,a+t*Math.cos(theta)),.035,brass)
    }
    block(0,v,r*2+.14,.54,apex,.052,brass)
  }else if([8,10,22,24,28,30].includes(kind)){
    for(const s of [-1,1]){
      const u=s*.62;
      block(u,v,.21,.62,a,1.14,stone);
      connectWalls(footprint(u,v,.19,.36,a+1.14),footprint(u,v,.015,.015,a+1.91),brass,false)
    }
  }else{
    for(let j=0;j<3;j++){
      const q=.72-.18*j;
      connectWalls(footprint(0,v,q,q,apex+j*.21,8),footprint(0,v,q-.13,q-.13,apex+j*.21+.21,8),j%2?stone:brass,false)
    }
    block(0,v,.073,.073,apex+.6,.52,brass);
    block(0,v,.109,.109,apex+1.12,.122,warm)
  }
}
