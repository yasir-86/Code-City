'use strict';
// The cabinet and mantel clock share a texture slot. Only the visible device
// needs an upload, and the clock advances once a minute even in a fixed sky.
let roomArtKey='';
const dial=document.createElement('canvas');
dial.width=dial.height=256;
function updateRoomArt(){
 const style=display.architecture,now=new Date();
 const key=style==='Art Deco'?style+Math.floor(+now/60000):style;
 if(key===roomArtKey)return;
 roomArtKey=key;
 const g=dial.getContext('2d');
 g.clearRect(0,0,256,256);
 if(style==='Art Deco'){
   g.save();g.translate(128,128);
   const disk=(r,color)=>{g.fillStyle=color;g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.fill()};
   disk(126,'#805633');disk(121,'#ffda91');disk(116,'#112e2d');disk(94,'#c38d4c');disk(92,'#0c1e22');
   for(let i=0;i<60;i++){
     g.fillStyle=i%5?'#b49163':'#ffeabc';
     g.fillRect(i%5?-1:-3,-111,i%5?2:6,i%5?6:17);g.rotate(Math.PI/30)
   }
   g.fillStyle='#fada96';g.textAlign='center';g.font='bold 24px Georgia';
   for(const [t,x,y] of [['XII',0,-63],['III',73,8],['VI',0,81],['IX',-73,8]])g.fillText(t,x,y);
   function hand(t,len,w){
     g.save();g.rotate(t*2*Math.PI);g.fillStyle='#fff1bf';
     g.beginPath();g.moveTo(0,15);g.lineTo(-w,-10);g.lineTo(0,-len);g.lineTo(w,-10);g.fill();g.restore()
   }
   hand((now.getHours()+now.getMinutes()/60)/12,58,7);hand(now.getMinutes()/60,93,4);
   disk(9,'#efad53');disk(4,'#42292b');g.restore()
 }else if(style==='Pixel')cabinetScreen(g);
 gl.activeTexture(gl.TEXTURE5);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,dial)
}
setInterval(()=>{
 if(!document.hidden&&camera.mode==='room'&&display.architecture==='Art Deco'&&roomArtKey!=='Art Deco'+Math.floor(Date.now()/60000))invalidate()
},5000);
