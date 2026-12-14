'use strict';
// Volt Drift is turn-based. The board only repaints on input.
const arcade=$('arcade');
const levels=[
 ['##########','#@......*#','#..##....#','#..##.##.#','#........#','#*..#...*#','##########'],
 ['##########','#.*..*.###','#..##.*#.#','#...*....#','##.@.....#','##..##...#','##########'],
 ['##########','#*@.#.####','#....*#..#','##.......#','#....#..##','#.#**....#','##########'],
 ['##########','#..*.##..#','#...#...*#','#.#.....##','#..#..*.##','##.*@..###','##########'],
 ['##########','#*...#..*#','#.#*...#.#','#...##...#','##..*..#.#','#@.#..*..#','##########']
];
const bot=['  c   c  ',' cwwwwwc ','cwwwwwwwc','cwdddddwc','cwdcdcdwc','cwdddddwc',' ccccccc ',' mpppppm ','  w   w  '];
const cellIcon=['    yyy  ','   yyy   ','  ywy    ',' ywwyyyy ',' yyyyyy  ','   yyy   ','   yy    ','  yy     ','  y      '];
function sprite(g,shape,x,y,k){
 const color={c:'#35f6ff',m:'#c387ff',w:'#f2fff8',d:'#100e32',p:'#ff5584',y:'#ffc635'};
 shape.forEach((row,j)=>[...row].forEach((v,i)=>{
   if(color[v]){g.fillStyle=color[v];g.fillRect(x+i*k,y+j*k,k,k)}
 }))
}
function cabinetScreen(g){
 g.fillStyle='#0b0930';g.fillRect(0,0,256,256);
 for(let j=0;j<39;j++){
   g.fillStyle=j%2?'#aa69fb':'#3288de';g.fillRect(j*91%256,j*j*7%199,3,3)
 }
 g.textAlign='center';g.font='bold 37px monospace';
 g.fillStyle='#f052a4';g.fillText('VOLT DRIFT',129,48);
 g.fillStyle='#fff493';g.fillText('VOLT DRIFT',126,44);
 sprite(g,bot,72,62,12);sprite(g,cellIcon,14,131,5);sprite(g,cellIcon,198,70,5);
 g.fillStyle='#56ffc7';g.fillRect(25,184,206,43);g.fillStyle='#170b33';
 g.font='bold 33px monospace';g.fillText('PLAY [G]',128,216);
 for(let i=0;i<256;i+=4){g.fillStyle='#0a0b2425';g.fillRect(0,i,256,1)}
}
let stage=0,drift,trail=[];
function resetLevel(n){
 stage=n;trail=[];
 const grid=levels[n].join('');
 drift={at:grid.indexOf('@'),cells:[...grid].flatMap((c,i)=>c==='*'?[i]:[])};
 drawBoard()
}
function driftMove(dir){
 const delta={u:-10,d:10,l:-1,r:1}[dir];
 if(!delta||!drift.cells.length)return;
 const grid=levels[stage].join('');
 if(grid[drift.at+delta]==='#')return;
 trail.push(drift);
 let {at,cells}=drift;
 while(grid[at+delta]!=='#'){
   at+=delta;cells=cells.filter(c=>c!==at)
 }
 drift={at,cells};drawBoard()
}
function drawBoard(){
 const board=$('board'),g=board.getContext('2d'),grid=levels[stage].join('');
 const won=!drift.cells.length,last=stage===levels.length-1;
 g.fillStyle='#100f2c';g.fillRect(0,0,320,224);
 for(let i=0;i<grid.length;i++){
   const x=i%10*32,y=Math.floor(i/10)*32;
   if(grid[i]==='#'){
     g.fillStyle='#231455';g.fillRect(x,y,31,31);
     g.fillStyle=won?'#34da98':'#7743cb';g.fillRect(x,y,31,25);
     g.fillStyle=won?'#87ffc6':'#b58aff';g.fillRect(x,y,31,3);
     g.fillStyle=won?'#207660':'#37266e';g.fillRect(x+3,y+4,25,19);
     g.fillStyle=won?'#255b69':'#493480';g.fillRect(x+5,y+6,21,15)
   }else{
     g.fillStyle='#271d4d';g.fillRect(x+1,y+1,30,30);
     g.fillStyle='#474179';g.fillRect(x+15,y+15,2,2)
   }
   if(drift.cells.includes(i))sprite(g,cellIcon,x+2,y+2,3);
   if(i===drift.at)sprite(g,bot,x+2,y+2,3)
 }
 const coord=i=>'row '+Math.floor(i/10)+', column '+(i%10);
 board.setAttribute('aria-label','Robot at '+coord(drift.at)+'. Cells remaining '+drift.cells.map(coord).join(', '));
 $('levelStats').textContent='Level '+(stage+1)+' / '+levels.length+'    ·    '+trail.length+' moves    ·    '+(won?last?'City powered!':'Charged!':drift.cells.length+' cells left');
 $('undoMove').disabled=!trail.length;
 $('nextLevel').hidden=!won;
 $('nextLevel').textContent=last?'Play again':'Next level';
 if(won)$('nextLevel').focus()
}
function openArcade(){
 if(camera.mode!=='room'||display.architecture!=='Pixel'||!selectedBuilding()||$('editor').open||arcade.open)return;
 hideMenus();arcade.showModal();
 if(!drift)resetLevel(0);
 (drift.cells.length?$('dpad').firstElementChild:$('nextLevel')).focus()
}
$('exitGame').onclick=()=>arcade.close();
arcade.onclose=()=>{canvas.focus();invalidate()};
$('retryLevel').onclick=()=>resetLevel(stage);
$('undoMove').onclick=()=>{if(trail.length){drift=trail.pop();drawBoard()}};
$('nextLevel').onclick=()=>{resetLevel((stage+1)%levels.length);$('dpad').firstElementChild.focus()};
for(const button of $('dpad').children)button.onclick=()=>driftMove(button.value);
arcade.addEventListener('keydown',e=>{
 e.stopPropagation();
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 const k=e.key.toLowerCase();
 const dir={arrowleft:'l',arrowright:'r',arrowup:'u',arrowdown:'d',a:'l',d:'r',w:'u',s:'d'}[k];
 if(dir){e.preventDefault();if(!e.repeat)driftMove(dir)}
 else if(k==='r')$('retryLevel').click();
 else if(k==='z')$('undoMove').click()
});
