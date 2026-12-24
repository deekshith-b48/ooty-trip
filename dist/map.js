/* Map screen: our own sketch map with pins (the host blocks embedded Google Maps), with Google Maps links for real navigation.
   Roads, water and coordinates are from OpenStreetMap (© OpenStreetMap contributors, ODbL); positions marked ~ are approximate. */
(()=>{
const view=document.getElementById('view-map'),$$=s=>view.querySelector(s);
const TOWN={peenya:[13.033,77.5332,'Peenya'],maddur:[12.5849,77.0449,'Maddur'],mysuru:[12.3041,76.653,'Mysuru'],gundlupet:[11.8085,76.6916,'Gundlupet'],bandipur:[11.7867,76.4207,'Bandipur'],gudalur:[11.4992,76.4924,'Gudalur'],ooty:[11.4127,76.7031,'Ooty'],coonoor:[11.3459,76.7965,'Coonoor'],mtp:[11.3059,76.9357,'Mettupalayam'],cbe:[11.0168,76.9558,'Coimbatore'],salem:[11.647,78.2107,'Salem'],kgi:[12.5186,78.2137,'Krishnagiri'],hosur:[12.7183,77.8229,'Hosur']};
const AT=(k,dy=0,dx=0)=>[TOWN[k][0]+dy,TOWN[k][1]+dx,1];
const GEO={'seed-y-krishnagiri':AT('kgi'),'seed-y-salem':AT('salem'),'seed-y-cbe-lunch':AT('mtp',-.006,.006),'seed-z-mysuru-tea':AT('mysuru'),'seed-z-ooty-lunch':AT('ooty',.004,.004),'seed-y-adiyogi':[10.9722,76.7406],'seed-wild-road':[11.62,76.55,1],'seed-theppakadu':[11.5791,76.5837],'seed-doddabetta':[11.4001,76.7352],'seed-doddabetta-tea':[11.4117,76.7208],dolphin:[11.3691,76.8596],lambs:[11.3517,76.8369],'seed-highfield-tea':[11.3633,76.8045],sims:[11.3564,76.7997],'seed-coonoor-station':[11.3442,76.7913],'seed-mtp-station':[11.2972,76.9359],garden:[11.4193,76.712],charing:[11.4134,76.7084],'seed-ooty-lake':[11.4034,76.6917],'seed-pine-forest':[11.4399,76.66],'seed-9th-mile':[11.442,76.648,1],'seed-pykara-falls':[11.4725,76.6047],'seed-pykara-lake':[11.4544,76.5975],'seed-rose-garden':[11.4057,76.7084],'seed-karnataka-garden':[11.4016,76.6828],'seed-nmr-ride':AT('mtp',.004),
'seed-maddur-tiffanys':AT('maddur'),'seed-mysuru-breakfast':AT('mysuru'),'seed-gundlupet-stop':AT('gundlupet'),'seed-gudalur-lunch':AT('gudalur'),nahar:[11.4111,76.7082],'seed-fri-dinner':AT('mtp',.006,-.006),'seed-sat-breakfast':AT('mtp',-.006,-.006),lakshmi:[11.3505,76.8,1],bedford:[11.3493,76.8011],'seed-sat-dinner':AT('mtp',-.006,.006),hopscotch:AT('coonoor',.006,.006),'seed-sun-breakfast':AT('coonoor',-.006,.006),'seed-sun-lunch':AT('salem'),'seed-sun-tea':AT('hosur'),livora:AT('mtp')};
const xy=(lat,lon)=>[(lon-76.3)*978,(13.2-lat)*1000];
const KINDS=[['all','All'],['must','Must go'],['view','Views'],['nature','Nature'],['food','Food & tea'],['heritage','Heritage'],['stay','Stay']];
const is={all:()=>true,must:p=>p.tags.includes('must'),view:p=>p.tags.some(t=>t==='view'||t==='photo'),nature:p=>p.tags.some(t=>['scenic','wild','hidden'].includes(t)),food:p=>p.tags.some(t=>t==='food'||t==='tea'),heritage:p=>p.tags.includes('heritage'),stay:p=>p.id==='livora'};
let day='all',kind='all',q='',order='plan',from='livora',hideDone=false,big=false,sel=null,adding=false,box={x:100,y:1520,w:600,h:450},shown='';
const NEAR=[['⛽','Fuel','petrol pump'],['🍛','Food','restaurant'],['☕','Tea','tea stall'],['🚻','Toilets','public toilet'],['🏧','ATM','ATM'],['🅿','Parking','parking'],['🔧','Puncture','tyre puncture repair'],['🏥','Hospital','hospital'],['👮','Police','police station']];
function everything(){const own=Spots.all().filter(s=>s.plan!=='B').map(s=>{const set=Number.isFinite(s.lat)&&Number.isFinite(s.lon),g=set?[s.lat,s.lon]:GEO[s.id];return {id:s.id,name:s.name,area:s.area||'',tags:s.tags||[],day:Number.isInteger(s.day)?s.day:null,status:s.status,time:s.time,at:g?[g[0],g[1]]:null,approx:!set&&!!g?.[2],set,spot:true}});
  return [{id:'livora',name:CATALOG.livora?.name||'Livora (our stay)',area:'Mettupalayam',tags:['rest'],day:null,at:GEO.livora.slice(0,2),approx:true},...own]}
const match=p=>(!hideDone||p.status!=='done')&&(day==='all'||(day==='none'?p.day===null&&p.id!=='livora':p.day===+day||p.id==='livora'))&&is[kind](p)&&(!q||(p.name+' '+p.area).toLowerCase().includes(q));
const where=p=>p.set?p.at.join(','):p.name.replace(/\s*\(.*?\)/g,'')+' '+p.area;
const gsearch=p=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(where(p)),gdir=p=>Nav.go(dest(p));
/* a "tea break near Maddur" is not a searchable place, so navigation goes to its town */
function dest(p){return p.id==='livora'?'{{STAY}}':p.approx&&/\b(breakfast|lunch|dinner|tea|chai|snacks|break)\b/i.test(p.name)?p.area:where(p)}
const dayLabel=p=>p.day===null?(p.id==='livora'?'Stay':'Unplanned'):DAYSHORT[p.day]+(p.time?' · '+p.time:'');
const out=(href,label,cls='',aria='')=>`<a class="${cls}" target="_blank" rel="noreferrer" href="${href}"${aria?` aria-label="${esc2(aria)}"`:''}>${label}</a>`;
const tone=p=>p.id==='livora'?'stay':p.tags.includes('must')?'must':is.food(p)?'food':is.view(p)?'view':'nature';
const picture=p=>Art.thumb(p.id)?`<img src="${Art.thumb(p.id)}" alt="" loading="lazy">`:Pics.svg(p.id==='livora'?'stay':Pics.kind(p.name,p.tags),p.id);
view.innerHTML=`<div class="mapwrap"><div class="maphead"><div><small>&gt; /map</small><p class="dtitle">Where we are going</p></div><input id="map-q" type="search" placeholder="Search places" aria-label="Search places on the map"></div>
<div id="map-next"></div>
<div class="nearbar" role="group" aria-label="Find near me in Google Maps"><span>Near me</span>${NEAR.map(([i,l,w])=>out(Nav.near(w),`<b aria-hidden="true">${i}</b>${l}`,'',l+' near me, opens Google Maps')).join('')}</div>
<div class="quick" role="group" aria-label="Day">${[['all','All days'],...DAYSHORT.map((d,i)=>[String(i),d]),['none','Unplanned']].map(([v,l])=>`<button type="button" data-mday="${v}" aria-pressed="${v===day}">${l}</button>`).join('')}</div>
<div class="quick" role="group" aria-label="Kind">${KINDS.map(([v,l])=>`<button type="button" data-mkind="${v}" aria-pressed="${v===kind}"><i class="mk t-${v}" aria-hidden="true"></i>${l}<em data-count="${v}"></em></button>`).join('')}</div>
<div class="mapgrid"><div class="mapbox"><svg id="map-svg" role="group" aria-label="Map of the route and places"></svg><div class="mapctl"><button type="button" data-mz=".7" aria-label="Zoom in">+</button><button type="button" data-mz="1.4" aria-label="Zoom out">−</button><button type="button" data-mfit="hills">Hills</button><button type="button" data-mfit="route">Route</button><button type="button" data-madd aria-pressed="false">Drop a pin</button><button type="button" data-mbig aria-pressed="false">Bigger map</button></div><div id="map-float"></div><p class="mapnote">Roads and places © OpenStreetMap contributors · Blue: water · Dashed purple: hill train</p></div>
<aside><div id="map-card" aria-live="polite"></div>
<div class="listbar"><label>Sort<select id="map-sort"><option value="plan">Plan order</option><option value="near">Nearest first</option><option value="must">Must-go first</option><option value="az">A to Z</option></select></label><label>Distance from<select id="map-from"></select></label><label class="check"><input type="checkbox" id="map-hide">Hide visited</label></div>
<div id="map-legs"></div><div id="map-list"></div></aside></div></div>`;
const svg=$$('#map-svg');
function fit(which){const P=which==='route'?Object.values(TOWN).map(t=>xy(t[0],t[1])):which==='hills'?[xy(11.60,76.56),xy(11.29,76.95)]:which;const X=P.map(p=>p[0]),Y=P.map(p=>p[1]),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y),pad=Math.max((x1-x0),(y1-y0))*.12+20;box={x:x0-pad,y:y0-pad,w:x1-x0+2*pad,h:y1-y0+2*pad};draw()}
const LAYERS=`<path class="water" d="${GEODATA.water}"/><path class="net minor" d="${GEODATA.minor}"/><path class="net main" d="${GEODATA.main}"/><path class="rail" d="${GEODATA.rail}"/>`;
function draw(){const r=svg.getBoundingClientRect();if(!r.width)return;const u=Math.max(box.w/r.width,box.h/r.height),P=everything().filter(p=>p.at&&match(p)),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  svg.setAttribute('viewBox',`${box.x} ${box.y} ${box.w} ${box.h}`);
  /* name only the pins whose label fits without covering another: selected first, then must-go; town names are reserved */
  const taken=Object.values(TOWN).map(t=>{const [x,y]=xy(t[0],t[1]);return [x/u-40,y/u+6,80,16]}),named=new Set();
  for(const p of [...P].sort((a,b)=>(b.id===sel)-(a.id===sel)||b.tags.includes('must')-a.tags.includes('must'))){const [x,y]=xy(p.at[0],p.at[1]),w=Math.min(p.name.replace(/\s*\(.*?\)/g,'').length,26)*6.7+6,r=[x/u-w/2,y/u+4,w,15];
    if(p.id===sel||!taken.some(t=>r[0]<t[0]+t[2]&&t[0]<r[0]+r[2]&&r[1]<t[1]+t[3]&&t[1]<r[1]+r[3])){named.add(p.id);taken.push(r)}}
  const sig=P.map(p=>p.id).join(),fresh=sig!==shown;shown=sig;
  const on=i=>day==='all'||day===String(i);
  svg.innerHTML=`${LAYERS}${GEODATA.route.map((d,i)=>`<path class="road r${i} ${on(i)?'on':''}" d="${d}"/>`).join('')}
  ${/^[012]$/.test(day)&&!calm?`<circle class="rider" r="${6*u}"><animateMotion dur="14s" repeatCount="indefinite" path="${GEODATA.route[+day]}"/></circle>`:''}
  ${Object.values(TOWN).map(([la,lo,n],i)=>{const [x,y]=xy(la,lo),big=['Peenya','Mysuru','Ooty','Coonoor','Mettupalayam','Salem'].includes(n);return `<rect class="town" x="${x-3*u}" y="${y-3*u}" width="${6*u}" height="${6*u}"/>${big||u<1.6?`<text class="tn" x="${x}" y="${y+17*u}" style="font-size:${11*u}px">${n}</text>`:''}`}).join('')}
  ${P.map((p,i)=>{const [x,y]=xy(p.at[0],p.at[1]),s=p.id===sel;return `<g class="pin t-${tone(p)} ${p.status==='done'?'done':''} ${s?'sel':''}" data-pin="${esc2(p.id)}" tabindex="0" role="button" aria-label="${esc2(p.name)}" transform="translate(${x} ${y}) scale(${u*(s?1.45:1)})"><g class="${fresh?'drop':''}" style="animation-delay:${Math.min(i*.02,.6)}s"><circle class="hit" cy="-12" r="14"/><path d="M0 0C-3-7-9-9-9-15a9 9 0 1 1 18 0C9-9 3-7 0 0z"/><circle class="eye" cy="-15" r="3.4"/></g>${named.has(p.id)?`<text class="pn" y="14">${esc2(p.name.replace(/\s*\(.*?\)/g,'').slice(0,26))}</text>`:''}</g>`}).join('')}`;
  const sp=svg.querySelector('.pin.sel');if(sp)svg.append(sp)}
const origins=all=>[...all.filter(x=>x.at&&x.id===from&&x.id!=='livora'),all[0],...Object.entries(TOWN).map(([k,t])=>({id:'town:'+k,name:t[2],at:[t[0],t[1]]}))];
function nextCard(all){const n=Nav.next(all.filter(x=>x.spot),DATES,Date.now());
  $$('#map-next').innerHTML=n?`<article class="nextstop">${picture(n)}<div><small>${Date.now()<+new Date(DATES[0]+'T00:00:00+05:30')?'First stop':'Next stop'} · ${dayLabel(n)}</small><h3>${esc2(n.name)}</h3><p class="muted">${esc2(n.area)}</p></div><div class="dayacts">${out(gdir(n),'▶ Navigate','primary','Navigate to '+n.name)}<button type="button" class="shortlist" data-pick="${esc2(n.id)}">Show on map</button><button type="button" class="shortlist" data-done="${esc2(n.id)}">✓ Visited</button></div></article>`:''}
function side(){const all=everything(),P=all.filter(match),O=origins(all),here=O.find(o=>o.id===from)||all[0],p=all.find(x=>x.id===sel),far=x=>x.at&&x.id!==here.id?` · ${Nav.km(here.at,x.at).toFixed(Nav.km(here.at,x.at)<10?1:0)} km`:'';
  nextCard(all);
  $$('#map-float').innerHTML=p?`<span>${esc2(p.name)}<small>${dayLabel(p)}${far(p)}</small></span>${out(gdir(p),'▶ Navigate','primary','Navigate to '+p.name)}`:'';
  $$('#map-from').innerHTML=O.map(o=>`<option value="${esc2(o.id)}" ${o.id===here.id?'selected':''}>${esc2(o.id==='livora'?'Our stay':o.name)}</option>`).join('');
  KINDS.forEach(([v])=>{const c=$$(`[data-count="${v}"]`),k=kind;kind=v;c.textContent=all.filter(match).length;kind=k});
  $$('#map-card').innerHTML=p?`<article class="pincard"><div class="picband${Art.thumb(p.id)?' big':''}">${Art.spot(p.id)||picture(p)}</div><h3>${esc2(p.name)}</h3><p class="muted">${esc2(p.area)}${p.at?`${far(p)}${far(p)?' from '+esc2(here.id==='livora'?'our stay':here.name)+' (straight line)':''}${p.approx?' · ~pin':''}`:' · no location yet'}</p>
    <div class="dayacts">${out(gdir(p),'▶ Navigate','primary','Navigate to '+p.name)}${out(gsearch(p),'Photos & reviews ↗','shortlist linkbtn')}<button type="button" class="shortlist" data-copy="${esc2(p.id)}">Copy link</button>${p.at?`<button type="button" class="shortlist" data-here="${esc2(p.id)}">We are here</button>`:''}</div><div id="map-copied" role="status"></div>
    ${p.spot?`<div class="row"><label>Day<select data-mset="day"><option value="">Unplanned</option>${DAYSHORT.map((d,i)=>`<option value="${i}" ${p.day===i?'selected':''}>${d}</option>`).join('')}</select></label><label class="check"><input type="checkbox" data-mset="status" ${p.status==='done'?'checked':''}> Visited</label></div>`:''}</article>`
    :`<p class="hint">Tap a pin or a place to see it.</p>`;
  const lost=P.filter(x=>!x.at).length,drive=/^[012]$/.test(day)?Nav.sort(P.filter(x=>x.spot&&x.day===+day&&x.status!=='done'),'plan').map(dest):[];
  $$('#map-legs').innerHTML=drive.length?`<p class="count">Drive ${DAYSHORT[+day]} in order, from where you are</p><div class="dayacts">${Nav.legs(drive).map(l=>out(l.url,`▶ ${l.from===l.to?'Stop '+l.from:'Stops '+l.from+'–'+l.to}`,'shortlist linkbtn')).join('')}</div>`:'';
  $$('#map-list').innerHTML=`<p class="count">${P.length} place${P.length===1?'':'s'}${lost?` · ${lost} without a pin`:''}</p>`
    +(Nav.sort(P,order,here.at).map(x=>`<div class="row-pin ${x.id===sel?'on':''} ${x.status==='done'?'done':''}"><button type="button" class="pickrow" data-pick="${esc2(x.id)}">${picture(x)}<span>${esc2(x.name)}<small>${dayLabel(x)}${far(x)}${x.at?'':' · no pin'}</small></span></button>${out(gdir(x),'▶<i>Go</i>','gobtn','Navigate to '+x.name)}${x.spot?`<button type="button" class="donebtn" data-done="${esc2(x.id)}" aria-pressed="${x.status==='done'}" aria-label="Visited ${esc2(x.name)}">✓</button>`:''}</div>`).join('')||'<p class="hint">Nothing matches. Try All, or clear the search.</p>')}
/* re-rendering replaces buttons, so give keyboard focus back to the same one */
const redraw=()=>{draw();if(view.querySelector('#map-card select:focus, #map-from:focus'))return;const a=document.activeElement,k=a&&view.contains(a)&&['data-done','data-pick','data-here','data-copy'].find(n=>a.hasAttribute(n));const box2=k&&a.closest('#map-list,#map-card,#map-next');side();if(box2)view.querySelector(`#${box2.id} [${k}="${CSS.escape(a.getAttribute(k))}"]`)?.focus({preventScroll:true})};
function pick(id,move){sel=id;const p=everything().find(x=>x.id===id);if(move&&p?.at){const [x,y]=xy(p.at[0],p.at[1]);const want=Math.max(110,svg.getBoundingClientRect().width*.25);if(box.w>want){box.h*=want/box.w;box.w=want}box.x=x-box.w/2;box.y=y-box.h/2}redraw();if(innerWidth<900)$$('#map-card').scrollIntoView({block:'nearest',behavior:'smooth'})}
function setBig(v){big=v;const b=$$('[data-mbig]');b.setAttribute('aria-pressed',v);b.textContent=v?'Close map':'Bigger map';$$('.mapbox').classList.toggle('big',v);document.body.classList.toggle('mapbig',v)}
function zoom(f){const w=Math.min(3200,Math.max(60,box.w*f)),k=w/box.w;box={x:box.x+box.w*(1-k)/2,y:box.y+box.h*(1-k)/2,w,h:box.h*k};draw()}
view.addEventListener('click',async e=>{const t=e.target,b=t.closest('button');
  if(b?.dataset.done){const x=everything().find(p=>p.id===b.dataset.done);try{await Store.merge('spots',x.id,{status:x.status==='done'?'todo':'done'})}catch{}redraw()}
  else if(b?.dataset.here){from=b.dataset.here;order='near';$$('#map-sort').value=order;redraw()}
  else if(b?.dataset.copy){const link=gsearch(everything().find(p=>p.id===b.dataset.copy)),say=$$('#map-copied');try{await navigator.clipboard.writeText(link);say.textContent='Link copied.'}catch{say.innerHTML=`<input readonly aria-label="Map link" value="${esc2(link)}">`;say.firstChild.select()}}
  else if(b?.hasAttribute('data-mbig'))setBig(!big);
  else if(b?.dataset.mday!==undefined){day=b.dataset.mday;sel=null;view.querySelectorAll('[data-mday]').forEach(x=>x.setAttribute('aria-pressed',x===b));const P=everything().filter(p=>p.at&&match(p)&&p.id!=='livora').map(p=>xy(p.at[0],p.at[1]));if(day==='all')fit('route');else if(P.length>1)fit(P);else draw();side()}
  else if(b?.dataset.mkind){kind=b.dataset.mkind;view.querySelectorAll('[data-mkind]').forEach(x=>x.setAttribute('aria-pressed',x===b));redraw()}
  else if(b?.dataset.mz)zoom(+b.dataset.mz);else if(b?.dataset.mfit)fit(b.dataset.mfit);
  else if(b?.hasAttribute('data-madd')){adding=!adding;b.setAttribute('aria-pressed',adding);b.textContent=adding?'Tap the map…':'Drop a pin'}
  else if(b?.dataset.pick)pick(b.dataset.pick,true)});
view.addEventListener('input',e=>{if(e.target.id==='map-q'){q=e.target.value.trim().toLowerCase();redraw()}});
view.addEventListener('change',async e=>{const t=e.target;if(t.id==='map-sort'){order=t.value;return side()}if(t.id==='map-from'){from=t.value;order='near';$$('#map-sort').value=order;t.blur();return side()}if(t.id==='map-hide'){hideDone=t.checked;return redraw()}const k=t.dataset.mset;if(!k)return;try{await Store.merge('spots',sel,k==='day'?{day:e.target.value===''?null:+e.target.value}:{status:e.target.checked?'done':'todo'})}catch{redraw()}});
/* drag to pan; a press that barely moves is a tap on a pin, or a new pin in "drop" mode */
let drag=null,pinch=0;const fingers=new Map(),spread=()=>{const [a,b]=[...fingers.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
svg.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();zoom(e.deltaY>0?1.12:.89)},{passive:false});
for(const ev of ['pointerup','pointercancel'])svg.addEventListener(ev,e=>{fingers.delete(e.pointerId);if(fingers.size<2)pinch=0});
svg.addEventListener('pointerdown',e=>{fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(fingers.size===2){pinch=spread();drag=null;return}drag={x:e.clientX,y:e.clientY,bx:box.x,by:box.y,pin:e.target.closest('[data-pin]')?.dataset.pin,moved:false};svg.setPointerCapture(e.pointerId)});
svg.addEventListener('pointermove',e=>{if(fingers.has(e.pointerId))fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pinch&&fingers.size===2){const d=spread();if(Math.abs(d-pinch)>8){zoom(pinch/d);pinch=d}return}if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)<6)return;drag.moved=true;const r=svg.getBoundingClientRect(),u=Math.max(box.w/r.width,box.h/r.height);box.x=drag.bx-dx*u;box.y=drag.by-dy*u;svg.setAttribute('viewBox',`${box.x} ${box.y} ${box.w} ${box.h}`)});
svg.addEventListener('pointerup',e=>{const d=drag;drag=null;if(!d||d.moved)return;if(d.pin)return pick(d.pin,false);if(!adding)return;
  const m=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse()),lat=(13.2-m.y/1000).toFixed(4),lon=(m.x/978+76.3).toFixed(4);
  adding=false;const b=$$('[data-madd]');b.setAttribute('aria-pressed','false');b.textContent='Drop a pin';show('places');const form=()=>document.getElementById('sp-loc');if(!form())document.getElementById('sp-add').click();form().value=lat+', '+lon;document.getElementById('spot-form').scrollIntoView({block:'center'});document.getElementById('sp-name').focus()});
svg.addEventListener('keydown',e=>{const g=e.target.closest('[data-pin]');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();pick(g.dataset.pin,false);svg.querySelector(`[data-pin="${CSS.escape(sel)}"]`)?.focus()}});
for(const ev of ['spots','votes'])Store.on(ev,redraw);
addEventListener('keydown',e=>{if(e.key==='Escape'&&big)setBig(false)});
addEventListener('hashchange',()=>{if(big)setBig(false)});
setInterval(()=>{if(!view.hidden&&!view.contains(document.activeElement))nextCard(everything())},60000);
new ResizeObserver(()=>draw()).observe(svg);fit('hills');side();
})();
