"""Check the Windows renderer and climate controls using the bundled demo only."""
from resource_usage import *
out=Path(sys.argv[1]) if len(sys.argv)>1 else None
def shot(name):
    if out:
        out.mkdir(exist_ok=True,parents=True)
        b.shot(out/(name+'.png'))
with tempfile.TemporaryDirectory() as tmp:
 with native(W.parent,profile=tmp) as (b,root):
    js,wait=b.js,b.wait
    b.size(1470,910)
    js('applyDisplay({motion:false,weather:"Clear",sky:"Sunset",linkedSky:true})')
    wait('!dirty && !writing')
    assert js('city.length===54 && new Set(city.map(x=>x.kind)).size===35 && choices.sky.length===14')
    assert js('''(()=>{
       let names=new Set(),wx=new Set();
       for(let m=0;m<1440;m++){
         let c=climateAt(new Date(2026,11,14,0,m),{...display,weather:'Auto',realTime:true});
         if(![...c.light,...c.top,...c.star,c.day,c.warm].every(Number.isFinite))return false;
         names.add(c.name);wx.add(c.weather)
       }
       return names.size===12 && wx.size===3
    })()''')
    js('''window.meshCRC=()=>{
      draw(0);
      gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);
      const px=new Uint8Array(canvas.width*canvas.height*4);
      gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,px);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      let hash=0;
      for(let i=0;i<px.length;i+=41)hash=(Math.imul(hash,31)+px[i])>>>0;
      return hash
    }''')
    orig=js('meshCRC()')
    shot('Sunset')
    js('$("climate").click();$("set-linkedSky").click()')
    wait('!dirty&&!writing && !display.linkedSky')
    clear=js('meshCRC()')
    assert orig!=clear
    js('applyDisplay({sky:"Noon"})')
    wait('!dirty&&!writing')
    assert clear==js('meshCRC()')
    js('$("set-linkedSky").click();hideMenus()')
    wait('!dirty&&!writing && display.linkedSky')
    assert js('meshCRC()') not in [orig,clear]
    shot('Noon')
    assert js('''choices.sky.every(s=>{
       applyDisplay({sky:s});draw(0);return gl.getError()===0&&climate.name===s
    })''')
    wait('!writing&&!dirty')
    print('All 14 skies, clock cycle, 3 weather states and linked/unlinked framebuffer checks OK')
    for i in range(35):
        js('selectRoom(city.find(o=>o.kind=='+str(i)+'),1,null,true)')
        wait('!dirty')
        visible=js('''(()=>{
          const w=canvas.width,h=canvas.height,p=new Uint8Array(w*h*4);
          draw(0,true);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,p);
          let facade=0;
          for(let i=0;i<p.length;i+=16)if((p[i]+p[i+1]*256)===selectedBuilding().id && p[i+2]>0)facade++;
          invalidate();
          return facade
        })()''')
        assert visible>20 and js('gl.getError()===0'),(i,visible)
        if i in (15,21,23,29,30,34):shot(js('designs[selectedBuilding().kind]'))
    print('All 35 designs have pickable function floors')
    js('$("reset").click();applyDisplay({sky:"Midnight",weather:"Rain"})')
    wait('!writing&&!dirty')
    shot('Rain')
    rain=js('meshCRC()')
    js('applyDisplay({weather:"Snow"})')
    wait('!writing&&!dirty')
    assert js('meshCRC()')!=rain
    shot('Snow')
    js('$("room").click()')
    wait('!dirty && camera.mode==="room"')
    shot('Inside')
    js('$("reset").click();openSettings(2);$("set-realTime").click();applyDisplay({weather:"Auto"})')
    wait('!writing&&!dirty && $("set-sky").disabled && climate.auto')
    shot('Clock')
    js('''window.OriginalDate=Date;
      window.Date=class extends OriginalDate{constructor(...a){super(...(a.length?a:[2026,10,1,6,30]))}};
      climate.minute=-1;tickClimate()''')
    assert js('climate.name==="Sunrise" && climate.stamp==="06:30"')
    js('window.Date=OriginalDate;tickClimate()')
    b.size(790,555)
    shot('Small')
    print("Simulated local clock, snow, rain and reduced motion OK")
 with native(W.parent,profile=tmp) as (b,root):
    assert b.js('display.realTime && display.linkedSky && climate.auto && display.sky==="Midnight"')
    print('Clock, manual sky and linked state survived restart')
