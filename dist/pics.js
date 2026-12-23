/* Dot pictures: one small original pixel scene per kind of thing, used on spot cards, the map and card corners. */
const Pics=(()=>{
const ART={
view:['...........yyy.....','...........yyy.....','......w....yyy.....','.....www...........','....ggwgg....g.....','...gggggg...ggg....','..ggggggggggggggg..','.ggggggggggggggggg.','ggggggggggggggggggg'],
falls:['gggg.......gggg','ggggg.bbb.ggggg','ggggg.bwb.ggggg','ggggg.bbb.ggggg','ggg...bwb...ggg','gg....bbb....gg','g...bbwbwbb...g','..bbbbbbbbbbb..','bbwbbbwbbbwbbbb'],
lake:['........w........','.......ww........','......www........','.....wwww........','....ooooooooo....','.....ooooooo.....','bbbbbbbbbbbbbbbbb','.bb.bbbb.bbbb.bb.','bbbbbb.bbbbbb.bbb'],
wild:['.....wwwwwww......','..www wwwwwwww....','.wwwwwwwwwwwwww...','wwkwwwwwwwwwwwww..','wwwwwwwwwwwwwwwww.','w.wwwwwwwwwwwwww.w','w..ww..ww..ww.ww..','w..ww..ww..ww.ww..','ww.................'],
tea:['...................','.......gg..........','..gg..gggg....gg...','.gggg.gggg...gggg..','gggggggggggggggggg.','ttttttttttttttttttt','.gg.ggg.gg.ggg.gg..','gggggggggggggggggg.','ttttttttttttttttttt'],
train:['....ww.ww.........','.....ww...........','...kk.....bbbbbbb.','..ooo.....bwwbwwb.','.ooooooooobwwbwwb.','yooooooooobbbbbbb.','ooooooooooobbbbbb.','.ww..ww..ww..ww...','ttttttttttttttttttt'],
garden:['..o.....y.....o..','.ooo...yyy...ooo.','..o.....y.....o..','..g.....g.....g..','.gg..o..gg..o.g..','..g.ooo.g..ooogg.','..g..o..g...o.g..','..g..g..g...g.g..','ttttttttttttttttt'],
pine:['...g.......g.....','..ggg.....ggg....','.ggggg...ggggg...','..ggg..g..ggg....','.ggggg.g.ggggg..g','gggggggggggggggggg','...t...ggg.t...ggg','...t....t..t....t.','ttttttttttttttttt'],
food:['......w..w.......','.......w..w......','......w..w.......','...ttttttttttt...','..twwyywwoowwwt..','..twwyywwoowwwt..','...ttttttttttt...','....ttttttttt....'],
cup:['.....w..w......','....w..w.......','.....w..w......','..oooooooooo...','..oooooooooooo.','..oooooooooo.o.','..oooooooooooo.','...oooooooo....','.tttttttttttt..'],
shop:['.....tttt......','....t....t.....','..yyyyyyyyyy...','..yyyyyyyyyy...','..yyywwwwyyy...','..yyyywwyyyy...','..yyyyyyyyyy...','..yyyyyyyyyy...'],
stay:['.......t.........','.....ttttt.......','...ttttttttt.....','.ttttttttttttt...','..wwwwwwwwwww....','..wyywwwwwyyw....','..wyywkkkwyyw....','..wwwwkkkwwww....','ggggggggggggggggg'],
road:['........ttttt....','........twwwt....','........ttttt....','..........t......','....oooo..t......','...owwwwo.t......','..oooooooot......','...kk..kk.t......','wwwwwwwwwwwwwwwww']};
ART.coins=['........yyy......','.......yyyyy.....','.......yyyyy.....','..yyy...yyy......','.yyyyy..ooooooo..','.yyyyy..ttttttt..','..yyy...ooooooo..','ooooooo.ttttttt..','ttttttt.ooooooo..'];
ART.crew=['..ooo....yyy....ggg..','..ooo....yyy....ggg..','...o......y......g...','.ooooo..yyyyy..ggggg.','ooooooo.yyyyy.ggggggg','.o...o...y.y...g...g.','.o...o...y.y...g...g.'];
const rules=[[/\bcar\b|rental|fuel|drive/i,'road'],[/pack|bag/i,'shop'],[/who|crew|moment|group/i,'crew'],[/spent|rupee|money|budget|balance|pay|cost|estimate|settle|trip might/i,'coins'],[/fall/i,'falls'],[/boat|lake/i,'lake'],[/elephant|wildlife|forest road|bandipur/i,'wild'],[/tea.?factory|tea-garden|highfield/i,'tea'],[/station|railway|steam|train/i,'train'],[/pine/i,'pine'],[/garden|sim.s park|rose/i,'garden'],[/peak|nose|rock|9th mile|viewpoint|doddabetta/i,'view'],[/chai|tea break|tea and/i,'cup'],[/breakfast|lunch|dinner|cafe|restaurant|hopscotch|tiffin|food|\beat\b/i,'food'],[/charing|shop/i,'shop'],[/livora|stay|night/i,'stay'],[/fuel|drive|road|leave|depart|traffic|check|route/i,'road']];
const TAG={view:'view',wild:'wild',food:'food',tea:'cup',shop:'shop',heritage:'train',scenic:'pine'};
const kind=(name,tags=[])=>{for(const [re,k] of rules)if(re.test(name))return k;for(const t of tags)if(TAG[t])return TAG[t];return 'view'};
const paint=(rows,ox,oy)=>{const by={};rows.forEach((r,y)=>[...r].forEach((c,x)=>{if(c!=='.'&&c!==' ')(by[c]||=[]).push(`M${ox+x} ${oy+y}h0`)}));return Object.entries(by).map(([c,d])=>`<path class="px p${c}" d="${d.join('')}"/>`).join('')};
/* sparse sky dots and a dotted ground line, seeded so a place always looks the same */
function svg(k,seed=k){let h=7;for(const c of String(seed))h=Math.imul(h^c.charCodeAt(0),16777619);const r=()=>((h=Math.imul(h^h>>>15,2246822519)+1>>>0)/4294967296),a=ART[k]||ART.view,W=40,H=18;
  let sky='',land='';for(let i=0;i<26;i++)sky+=`M${Math.floor(r()*W)} ${Math.floor(r()*9)}h0`;for(let x=0;x<W;x++){const t=12+Math.round(2*Math.sin(x/5+r()*.6));for(let y=t;y<H-1;y++)if((x+y)%2===0&&r()<.5)land+=`M${x} ${y}h0`}
  return `<svg class="pic pic-${k}" viewBox="-.5 -.5 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false"><path class="d" d="${sky}"/><path class="d" d="${land}"/>${paint(a,Math.round((W-a[0].length)/2),H-1-a.length)}<path class="g" d="${Array.from({length:W/2},(_,i)=>`M${i*2} ${H-1}h0`).join('')}"/></svg>`}
/* a small picture in the corner of every titled card; cards re-render, so watch for new ones */
const decorate=()=>{for(const c of document.querySelectorAll('#appwrap .card')){const h=c.querySelector(':scope>h2,:scope>h3');if(!h||c.querySelector(':scope>.cardpic,:scope>.art,:scope>.picband'))continue;const label=(c.querySelector(':scope>small')?.textContent||'')+' '+h.textContent;c.insertAdjacentHTML('afterbegin',`<span class="cardpic">${svg(kind(label),label)}</span>`)}};
let queued=false;new MutationObserver(()=>{if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;decorate()})}}).observe(document.getElementById('appwrap'),{childList:true,subtree:true});
return {svg,kind,decorate}
})();
