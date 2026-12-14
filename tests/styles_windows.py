"""Check architecture, roofs and pickable floors with a private demo profile."""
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
    assert js('display.architecture==="Neon"')
    js('applyDisplay({motion:false,weather:"Clear",sky:"Blue hour"})')
    wait('!dirty&&!writing')
    js('window.lots=city.map(b=>[b.x,b.z,b.f.path]);openSettings(1)')
    assert js("crests.length===35 && new Set(crests).size===35 && crests.every(s=>/^([.#+]{9}\\/){8}[.#+]{9}$/.test(s))")
    meshes=[]
    roofs=[]
    for i,name in enumerate(['Neon','Pixel','Art Deco']):
        js('openSettings(1);$("styles").children['+str(i)+'].click()')
        wait('!dirty&&!writing')
        assert js('display.architecture')==name
        assert js('display.theme==="Pixel" && gl.getError()===0 && JSON.stringify(lots)===JSON.stringify(city.map(b=>[b.x,b.z,b.f.path]))')
        # Capture just the above-parapet mesh, independent of facade changes.
        roofs.append(js("""designs.map((_,k)=>{
          const b=city.find(x=>x.kind===k),end=blockers.find(x=>x.lot===b).end*12;
          const a=new Float32Array(end-b.offset);
          gl.getBufferSubData(gl.ARRAY_BUFFER,4*b.offset,a);
          let points=[],peak=0;
          for(let j=0;j<a.length;j+=12){
            if(a[j+1]>b.h+.111){
              peak=Math.max(peak,a[j+1]-b.h-.11);
              points.push(a[j],a[j+1],a[j+2],a[j+8])
            }
          }
          return [hash(points.join(',')),peak,crownHeight(b)]
        })"""))
        meshes.append(js('city[city.length-1].offset'))
        if i==2:shot('Graphics')
        js('hideMenus()')
        shot(name+' skyline')
        js('selectRoom(city.find(o=>o.kind===31),1,null,true)')
        wait('!dirty')
        shot(name+' tower')
        if name=='Pixel':
            js('selectRoom(city.find(o=>o.kind===1),1,null,true);$("street").click()')
            wait('!dirty')
            shot('Pixel street')
        js('$("reset").click()')
        wait('!dirty')
    assert len(set(meshes))==3
    for k in range(35):
        assert len({style[k][0] for style in roofs})==3,k
        for style in roofs[1:]:
            assert abs(style[k][1]-style[k][2])<.06,(k,style[k])
    print('All 35 crowns change across the three styles and fit label bounds')
    print('Distinct meshes, stable layout and independent UI OK',meshes)
    for name in ['Pixel','Art Deco']:
      js('applyDisplay({architecture:"'+name+'"})')
      wait('!dirty&&!writing')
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
      print(name,'35 pickable landmarks OK')
 with native(W.parent,profile=tmp) as (b,root):
    assert b.js('display.architecture==="Art Deco"')
    b.js('openSettings(1);$("defaults").click()')
    b.wait('!dirty&&!writing && display.architecture==="Neon"')
    print("Restart and reset OK")
