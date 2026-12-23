/* Home: saved forecast along the route, an on-demand live check through Claude's web search, and trip links in the header. */
(function(root){
const kind=c=>c===0?['☀️','Clear']:c<=2?['⛅','Part cloud']:c===3?['☁️','Cloudy']:c<=48?['🌫️','Fog']:c<=57?['🌦️','Drizzle']:c<=67?['🌧️','Rain']:c<=77?['❄️','Sleet']:c<=82?['🌦️','Showers']:['⛈️','Thunder'];
const flags=p=>[...(p.vis<1000||p.code===45||p.code===48?['fog']:[]),...(p.code>=95?['storm']:p.rain>=40?['rain']:[]),...(p.temp<14?['cold']:[])];
/* one line per day that has fog, heavy rain or a storm at a time the group is on the road or outside */
function watch(points,names){return names.map((n,d)=>{const bad=points.filter(p=>p.d===d&&flags(p).some(f=>f!=='cold'));return bad.length?n+': '+bad.map(p=>flags(p).filter(f=>f!=='cold').join(' and ')+' at '+p.place+' around '+p.t).join('; '):null}).filter(Boolean)}
/* the reply is text from the web: take the JSON out and keep only short strings and https links */
function readLive(text,sources){const j=JSON.parse(String(text).slice(String(text).indexOf('{'),String(text).lastIndexOf('}')+1)),s=v=>String(v??'').slice(0,240);
  return {summary:s(j.summary),places:(Array.isArray(j.places)?j.places:[]).slice(0,6).map(p=>({name:s(p.name),now:s(p.now),trip:s(p.trip)})),warnings:(Array.isArray(j.warnings)?j.warnings:[]).slice(0,5).map(s),
    sources:(Array.isArray(sources)?sources:[]).filter(x=>String(x?.url).startsWith('https://')).slice(0,5).map(x=>({url:x.url,title:s(x.title||x.url)}))}}
if(typeof module!=='undefined'){module.exports={kind,flags,watch,readLive};return}
const $=s=>document.querySelector(s),out=(href,label,cls='')=>`<a class="${cls}" target="_blank" rel="noreferrer" href="${href}">${label}</a>`;
const todayIn=()=>DATES.indexOf(new Date(Date.now()+19800000).toISOString().slice(0,10));
let day=Math.max(0,todayIn()),live=null,busy=false,canLive=false,note='';
const asOf=new Date(WEATHER.asOf).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hour12:false});

/* ---------- header: weather at a glance and the links people reach for ---------- */
const ooty=WEATHER.daily.find(x=>x.place==='Ooty'&&x.d===day),enc=encodeURIComponent;
const plan='Winter Escape to Ooty, 25–27 Dec\n'+days.map(d=>d[0]+': '+d[1]).join('\n');
const calendar='https://calendar.google.com/calendar/render?action=TEMPLATE&text='+enc('Winter Escape to Ooty')+'&dates=20261224T213000Z/20261227T153000Z&details='+enc(plan)+'&location=Ooty';
$('#view-home .dhero .dtop').insertAdjacentHTML('afterend',`<div class="herobar"><button type="button" class="wxpill" data-wx><b aria-hidden="true">${kind(ooty.code)[0]}</b><span>Ooty ${DAYSHORT[day]} · ${ooty.min}–${ooty.max}° · ${ooty.rain}% rain<small>${kind(ooty.code)[1]} · forecast of ${asOf}</small></span></button>
  <div class="herolinks">${out(Journey.route(day),'🗺 '+DAYSHORT[day]+' route')}${out(calendar,'📅 Calendar')}${out('https://wa.me/?text='+enc(plan),'💬 WhatsApp')}${out('https://epass.tnega.org/home','🎫 E-pass')}</div></div>`);
$('[data-wx]').addEventListener('click',()=>{const c=$('#weather');c.style.scrollMarginTop='calc(var(--topbar) + 66px)';c.scrollIntoView({behavior:'smooth'})});

/* ---------- forecast card ---------- */
$('#ready').insertAdjacentHTML('beforebegin','<section class="card" id="weather"></section>');
const card=$('#weather');
function render(){
  const P=WEATHER.points.filter(p=>p.d===day),D=WEATHER.daily.filter(x=>x.d===day),warn=watch(WEATHER.points,DAYSHORT),low=Math.min(...P.map(p=>p.temp)),wet=P.some(p=>flags(p).some(f=>f==='rain'||f==='storm'))||D.some(x=>x.rain>=40),fog=P.some(p=>flags(p).includes('fog'));
  card.innerHTML=`<small>WEATHER</small><h2>What the sky may do.</h2><p class="muted">Forecast saved ${asOf} from Open-Meteo. It does not update by itself.</p>
  ${warn.length?`<ul class="wxwarn">${warn.map(w=>`<li>⚠️ ${esc2(w)}</li>`).join('')}</ul>`:'<p><span class="chip good">No fog or heavy rain forecast at your stop times.</span></p>'}
  <div class="seg" role="group" aria-label="Forecast day">${DAYSHORT.map((n,i)=>`<button type="button" data-wxday="${i}" aria-pressed="${i===day}">${n}</button>`).join('')}</div>
  <div class="wxrow" tabindex="0" aria-label="Forecast at each stop">${P.map(p=>`<div class="wxstop ${flags(p).some(f=>f!=='cold')?'bad':''}"><small>${p.t}</small><b aria-hidden="true">${kind(p.code)[0]}</b><strong>${p.temp}°</strong><span>${esc2(p.place)}</span><em>${esc2(p.what)}</em><small>${kind(p.code)[1]} · ${p.rain}%${p.vis<1000?' · fog':''}</small></div>`).join('')}</div>
  <div class="wxdays">${D.map(x=>`<div><span>${esc2(x.place)}</span><b>${x.min}–${x.max}°</b><small>${kind(x.code)[0]} ${x.rain}% rain</small></div>`).join('')}</div>
  <p class="wxwear">🧥 ${low<14?'Warm layer and cap: down to '+low+'°.':'Light layer is enough: low of '+low+'°.'}${wet?' Rain jacket and shoes with grip.':''}${fog?' Drive with fog lamps and leave extra time.':''}</p>
  <div class="links">${canLive?`<button type="button" data-live ${busy?'disabled':''}>${busy?'Searching the web…':'↻ Check live weather'}</button>`:''}${out('https://city.imd.gov.in/citywx/citywxnew.php?id=30006','IMD Ooty ↗','shortlist linkbtn')}${out('https://www.google.com/search?q='+enc('weather Ooty'),'Google weather ↗','shortlist linkbtn')}</div>
  <p role="status" id="wx-note">${esc2(note)}</p>
  ${live?`<div class="wxlive"><small>LIVE CHECK · SUMMARISED BY CLAUDE FROM THE WEB, CONFIRM WITH THE SOURCES</small><p>${esc2(live.summary)}</p>${live.places.map(p=>`<p><b>${esc2(p.name)}</b> — now: ${esc2(p.now)}. Trip days: ${esc2(p.trip)}</p>`).join('')}${live.warnings.length?`<ul class="wxwarn">${live.warnings.map(w=>`<li>⚠️ ${esc2(w)}</li>`).join('')}</ul>`:''}<p class="wxsrc">${live.sources.map(s=>out(esc2(s.url),esc2(s.title))).join(' · ')||'No source links were returned.'}</p></div>`:''}`;
}
async function check(){
  if(busy)return;busy=true;note='This can take up to a minute.';render();
  try{const sample=await claude.use('sample');
    const r=await sample('Search the web for the current weather and the forecast for Ooty, Coonoor, Mettupalayam, Mysuru and Bengaluru in India for 25 to 27 December 2026, and any current heavy-rain, landslide or ghat-road warnings for the Nilgiris. Today is '+new Date(Date.now()+19800000).toISOString().slice(0,10)+'. Reply with only JSON: {"summary":"one sentence","places":[{"name":"Ooty","now":"temperature and sky now","trip":"short outlook for 25-27 Dec"}],"warnings":["..."]}. Write "unknown" when the sources do not say; never guess.',{webSearch:true,cache:false});
    live=readLive(r.text,r.sources);note=live.sources.length?'':'The search returned no sources, so treat this with care.'}
  catch(e){note=e.code==='not_granted'?'Live check is turned off for this page.':e.code==='rate_limited'?'Too many checks just now. Try again in a few minutes.':'The live check did not work. Use the IMD or Google links.'}
  finally{busy=false;render()}
}
card.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.wxday!==undefined){day=+b.dataset.wxday;render();card.querySelector(`[data-wxday="${day}"]`).focus({preventScroll:true})}else if(b.hasAttribute('data-live'))check()});
render();
(async()=>{try{const s=await claude.use('sample');canLive=!!(s&&(await s.limits()).webSearch)}catch{}if(canLive)render()})();
})(typeof globalThis!=='undefined'?globalThis:this);
