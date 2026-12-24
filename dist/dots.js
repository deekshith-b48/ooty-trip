/* Dot-matrix art and the header card every screen opens with. All artwork is drawn here from seeded noise and small bitmaps. */
const Dots=(()=>{
const rnd=s=>{let h=s*2654435761>>>0;return()=>((h=Math.imul(h^h>>>15,2246822519)+1>>>0)/4294967296)};
const path=(cls,P)=>`<path class="${cls}" d="${P.map(([x,y])=>`M${x} ${y}h0`).join('')}"/>`;
/* bitmap rows -> one path per colour letter */
function bits(rows,ox=0,oy=0){const by={};rows.forEach((r,y)=>[...r].forEach((c,x)=>{if(c!=='.')(by[c]||=[]).push([ox+x,oy+y])}));return Object.entries(by).map(([c,P])=>path('px p'+c,P)).join('')}
const ICON={coin:['..xxxxx..','.x.....x.','x.xxxxx.x','x...x...x','x.xxxxx.x','x...xx..x','x....xx.x','.x.....x.','..xxxxx..'],
pin:['..xxxxx..','.xxxxxxx.','xxx...xxx','xxx...xxx','xxxxxxxxx','.xxxxxxx.','..xxxxx..','...xxx...','....x....'],
star:['....x....','....x....','...xxx...','xxxxxxxxx','.xxxxxxx.','..xxxxx..','..xxxxx..','.xxx.xxx.','.x.....x.'],
bag:['...xxx...','..x...x..','.xxxxxxx.','xxxxxxxxx','xx.....xx','xx.xxx.xx','xx.....xx','xxxxxxxxx','.xxxxxxx.'],
pen:['.......xx','......xxx','.....xxx.','....xxx..','...xxx...','..xxx....','.xxx.....','xxx......','x........'],
cup:['..x..x...','...x..x..','.........','xxxxxxx..','xxxxxxxxx','xxxxxxx.x','xxxxxxxxx','.xxxxx...','xxxxxxx..'],
route:['......xx.','......xx.','.......x.','....xxxx.','....x....','..xxx....','..x......','xx.......','xx.......'],
sos:['...xxx...','...xxx...','...xxx...','xxxxxxxxx','xxxxxxxxx','xxxxxxxxx','...xxx...','...xxx...','...xxx...']};
const icon=n=>`<svg class="dic" viewBox="-.5 -.5 9 9" aria-hidden="true" focusable="false">${bits(ICON[n]||ICON.star)}</svg>`;
/* one object per screen, in colour */
const OBJ={
car:['....ttbbbbtt.....','....bbbbbbbbb....','...oooooooooooo..','..owwwwowwwwwoo..','.oowwwwowwwwwooo.','oooooooooooooooyo','oooooooooooooooyo','ookkkoooooookkkoo','.kkkkk.....kkkkk.','..kkk.......kkk..'],
pin:['....ooooo....','..ooooooooo..','.ooooooooooo.','.oooowwwoooo.','.oooowwwoooo.','.oooowwwoooo.','..ooooooooo..','...ooooooo...','....ooooo....','.....ooo.....','......o......'],
tent:['.........t.........','........ggg........','.......ggggg.......','......ggggggg......','.....gggggggggg....','....gggggyggggg....','...gggggyyyggggg...','..gggggyyyyyggggg..','.gggggyyyyyyyggggg.','gggggyyyyyyyyyggggg'],
coins:['.....yyyyy.....','.....ttttt.....','.....yyyyy.....','.....ttttt.....','.....yyyyyyyyy.','.yyyyytttttyyy.','.tttttyyyyytttt','.yyyyytttttyyy.','.tttttyyyyyttt.'],
sign:['.......t.......','.ttttttttttt...','.twwwwwwwwwwt..','.ttttttttttt...','.......t.......','...ttttttttttt.','..twwwwwwwwwwt.','...ttttttttttt.','.......t.......','.......t.......','.......t.......'],
pack:['....tttt....','...t....t...','.ggggggggg..','ggggggggggg.','ggyyyyyyygg.','ggy.....ygg.','ggyyyyyyygg.','ggggggggggg.','ggggggggggg.','.ggggggggg..']};
const HIKER=['...yyy...','..yyyyy..','...www...','..ttggg..','.tttgggg.','.tttggg.w','..ttggg..','...kk.k..','...k...k.','..kk...kk'];
function scene(seed,obj){const r=rnd(seed),W=240,H=22,G=19,dim=[],mid=[],hi=[],phase=r()*6,o=OBJ[obj];
  for(let x=0;x<W;x++){const t=Math.round(11+3*Math.sin(x/19+phase)+1.8*Math.sin(x/7.3+phase*2));dim.push([x,t]);for(let y=t+1;y<G-1;y++)if((x+y)%2===0&&r()<.55-(y-t)*.05)dim.push([x,y])}
  for(let i=0;i<16;i++){const x=Math.floor(r()*W),h=5+Math.floor(r()*7);if(Math.abs(x-W/2)<14)continue;for(let k=0;k<h;k++){const w=Math.floor(k/3)+(k%3);for(let dx=-w;dx<=w;dx++)if((dx+k)%2===0||Math.abs(dx)===w)(i%3?mid:hi).push([x+dx,G-h+k])}mid.push([x,G],[x,G+1])}
  for(let x=0;x<W;x+=2)hi.push([x,G+1]);
  const flakes=Array.from({length:12},()=>[Math.floor(r()*W),Math.floor(r()*8)]);
  return `<svg class="scene" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">${path('d1',dim)}${path('d2',mid)}${path('d3',hi)}${path('d3 tw',flakes.slice(0,6))}${path('d3 tw late',flakes.slice(6))}<g class="obj">${bits(o,Math.round(W/2-o[0].length/2),G+1-o.length)}</g></svg>`}
/* Home plays: hills and forest scroll at three speeds (each drawn twice, so the loop has no seam), snow falls, a walker goes by, the car bounces. */
const LEGS=['....kk...','....kk...','....kkk..'];
function drive(seed){const r=rnd(seed),W=240,H=58,G=44,TAU=Math.PI*2,twice=P=>[...P,...P.map(([x,y])=>[x+W,y])];
  const ridge=(base,a,p,fade)=>{const P=[];for(let x=0;x<W;x++){const t=Math.round(base+a*Math.sin(x/W*TAU*2+p)+a*.6*Math.sin(x/W*TAU*5+p*2));P.push([x,t]);for(let y=t+1;y<G-1;y++)if((x+y)%2===0&&r()<fade-(y-t)*.05)P.push([x,y])}return twice(P)};
  const mid=[],hi=[];for(let i=0;i<34;i++){const x=Math.floor(r()*W),h=6+Math.floor(r()*13);for(let k=0;k<h;k++){const w=Math.floor(k/3)+(k%3);for(let dx=-w;dx<=w;dx++)if((dx+k)%2===0||Math.abs(dx)===w)(i%3?mid:hi).push([x+dx,G-h+k])}mid.push([x,G])}
  const flakes=Array.from({length:90},()=>[Math.floor(r()*W),Math.floor(r()*G)]),snow=P=>path('d3',P)+path('d3',P.map(([x,y])=>[x,y-G]));
  const road=[];for(let x=0;x<W+8;x++)if(x%8<4)road.push([x,G+1]);
  const car=OBJ.car,cx=Math.round(W/2-car[0].length/2),cy=G+1-car.length,wheel=(cls,P)=>`<g class="${cls}">${path('px pw',[3,13].flatMap(o=>P.map(([x,y])=>[cx+o+x,cy+8+y])))}</g>`;
  return `<svg class="scene rich" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
<g class="far">${path('d1',ridge(18,6,2,.45))}</g><g class="mid">${path('d1',ridge(29,4,5,.66))}</g>
<svg width="${W}" height="${G}" viewBox="0 0 ${W} ${G}"><g class="snow">${snow(flakes.slice(0,45))}</g><g class="snow slow">${snow(flakes.slice(45))}</g></svg>
<g class="near">${path('d2',twice(mid))}${path('d3',twice(hi))}</g><g class="road">${path('d3',road)}</g>
<g transform="translate(${W/2-22} ${G-9})"><g class="walk">${bits(HIKER.slice(0,7))}<g class="fa">${bits(HIKER.slice(7),0,7)}</g><g class="fb">${bits(LEGS,0,7)}</g></g></g>
<g class="puffs">${[0,1,2].map(i=>`<g class="puff" style="animation-delay:${-i*.4}s">${path('d3',[[cx-1,G-3],[cx-2,G-3],[cx-1,G-4]])}</g>`).join('')}</g>
<g class="car">${bits(car,cx,cy)}${wheel('fa',[[-1,0],[1,0]])}${wheel('fb',[[0,-1],[0,1]])}</g>
<g class="gear">${['bag','cup','pin','star','route','pen','coin','cup','bag'].map((n,i)=>`<g transform="translate(${14+i*26} ${G+4})"><g class="bob" style="animation-delay:${i*.18}s">${bits(ICON[n])}</g></g>`).join('')}</g></svg>`}
/* ---------- screen headers ---------- */
const money=v=>Ledger.fmt(v),spots=()=>Spots.all(),planned=()=>spots().filter(s=>Number.isInteger(s.day)&&s.plan!=='B'&&!Spots.isFood(s));
const totals=()=>{try{return ExpenseCore.totals(Ledger.db)}catch{return null}};
const SCREENS={
home:{seed:7,obj:'car',eyebrow:'December 25–27 · dates confirmed',title:'Three days in<br>the blue hills',meta:'Peenya → Salem → Ooty → Bandipur → home',stats:()=>{const p=Packing.progress();return [['Travellers','5'],['Packed',p.done+'/'+p.total]]}},
plan:{photo:'tea',seed:11,obj:'car',eyebrow:'The route',title:'One road,<br>three chapters',meta:'Fri 25 · Sat 26 · Sun 27',stats:()=>[['Total drive','~'+(state.km||940)+' km'],['Stops planned',planned().length]]},
places:{photo:'lake',seed:23,obj:'pin',eyebrow:'Places',title:'Where we<br>will stop',meta:'Vote, tag and drop into a day',stats:()=>[['Our spots',spots().length],['Must go',spots().filter(s=>(s.tags||[]).includes('must')).length]]},
crew:{photo:'charing',seed:31,obj:'tent',eyebrow:'The crew',title:'Five on<br>the road',meta:'Packing, drivers and moments',stats:()=>{const p=Packing.progress();return [['Packed',p.done+'/'+p.total],['Moments',Board.count()]]}},
money:{photo:'garden2',seed:43,obj:'coins',eyebrow:'Money',title:'Every rupee,<br>accounted',meta:'Manual tracking · nothing is paid from here',stats:()=>{const t=totals(),i=Crew.meIdx(),b=t&&i!==null?t.balance[i]:null;return [['Spent so far',t?money(t.spent):'—'],['Your balance',b===null?'—':(b<0?'−':b>0?'+':'')+money(Math.abs(b))]]}},
info:{photo:'frost',seed:59,obj:'sign',eyebrow:'Good to know',title:'Before<br>you roll',meta:'Weather, roads and emergency numbers',stats:()=>[['Emergency','112'],['Ambulance','108']]},
more:{photo:'lambs',seed:67,obj:'pack',eyebrow:'Settings',title:'Keep it<br>safe',meta:'Backup, restore and history',stats:()=>[['Expense records',Ledger.db.entries.length],['Saved spots',spots().length]]}};
const fill=(el,s)=>{el.innerHTML=s.stats().map(([l,v])=>`<div><span>${l}</span><b>${esc2(String(v))}</b></div>`).join('')};
for(const [v,s] of Object.entries(SCREENS)){const view=document.getElementById('view-'+v),head=`<small>${s.eyebrow}</small><p class="dtitle">${s.title.replace('<br>',' ')}</p>`,prompt=`<button type="button" class="prompt" data-cmd>&gt; /${v==='more'?'settings':v}</button>`;
  view.insertAdjacentHTML('afterbegin',s.photo?`<div class="dhero"><div class="dphoto p-${s.photo}">${Art.photo(s.photo)}<div class="dhead">${head}</div></div>${scene(s.seed,s.obj)}<div class="dfoot"><div class="dstats"></div>${prompt}</div></div>`
    :`<div class="dhero home"><div class="dtop"><div><small>${s.eyebrow}</small><p class="dtitle">${s.title}</p></div><div class="dstats"></div></div>${drive(s.seed)}<div class="dfoot">${prompt}<button type="button" class="prompt playbtn">❚❚ Pause</button><span>${s.meta}</span></div></div>`)}
/* anything that moves on its own needs a way to stop it */
document.querySelector('.playbtn').addEventListener('click',e=>{const off=e.currentTarget.closest('.dhero').classList.toggle('paused');e.currentTarget.textContent=off?'▶ Play':'❚❚ Pause'});
function refresh(){for(const [v,s] of Object.entries(SCREENS))fill(document.querySelector('#view-'+v+' .dstats'),s)}
Ledger.hooks.push(refresh);for(const ev of ['spots','packing','board','claims','plan'])Store.on(ev,refresh);setInterval(()=>{if(!document.hidden)refresh()},60000);refresh();
return {icon}
})();
