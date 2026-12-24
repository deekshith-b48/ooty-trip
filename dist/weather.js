/* Home: forecast along the route (live on the web app, saved copy elsewhere or if that fails) and trip links in the header. */
(function(root){
const kind=c=>c===0?['☀️','Clear']:c<=2?['⛅','Part cloud']:c===3?['☁️','Cloudy']:c<=48?['🌫️','Fog']:c<=57?['🌦️','Drizzle']:c<=67?['🌧️','Rain']:c<=77?['❄️','Sleet']:c<=82?['🌦️','Showers']:['⛈️','Thunder'];
const flags=p=>[...(p.vis<1000||p.code===45||p.code===48?['fog']:[]),...(p.code>=95?['storm']:p.rain>=40?['rain']:[]),...(p.temp<14?['cold']:[])];
/* one line per day that has fog, heavy rain or a storm at a time the group is on the road or outside */
function watch(points,names){return names.map((n,d)=>{const bad=points.filter(p=>p.d===d&&flags(p).some(f=>f!=='cold'));return bad.length?n+': '+bad.map(p=>flags(p).filter(f=>f!=='cold').join(' and ')+' at '+p.place+' around '+p.t).join('; '):null}).filter(Boolean)}
/* the reply is text from the web: take the JSON out and keep only short strings and https links */
function readLive(text,sources){const j=JSON.parse(String(text).slice(String(text).indexOf('{'),String(text).lastIndexOf('}')+1)),s=v=>String(v??'').slice(0,240);
  return {summary:s(j.summary),places:(Array.isArray(j.places)?j.places:[]).slice(0,6).map(p=>({name:s(p.name),now:s(p.now),trip:s(p.trip)})),warnings:(Array.isArray(j.warnings)?j.warnings:[]).slice(0,5).map(s),
    sources:(Array.isArray(sources)?sources:[]).filter(x=>String(x?.url).startsWith('https://')).slice(0,5).map(x=>({url:x.url,title:s(x.title||x.url)}))}}
/* The same code serves the live load and tools/get-weather.cjs, which refreshes the saved copy. */
const WXDATES=['2026-12-25','2026-12-26','2026-12-27'];
const TOWNS={Bengaluru:[13.033,77.533],Krishnagiri:[12.519,78.214],Salem:[11.664,78.146],Coimbatore:[11.017,76.956],Mettupalayam:[11.306,76.936],Coonoor:[11.346,76.797],Ooty:[11.413,76.703],Gudalur:[11.499,76.492],Bandipur:[11.668,76.632],Mysuru:[12.304,76.653]};
// Where the plan puts the group, and when.
const STOPS=[[0,'03:00','Bengaluru','Leave Peenya'],[0,'05:00','Krishnagiri','Tea'],[0,'07:00','Salem','Breakfast'],[0,'11:00','Mettupalayam','Arrive'],[0,'15:30','Coimbatore','Adiyogi'],
  [1,'06:00','Mettupalayam','Drive up'],[1,'09:15','Ooty','Doddabetta'],[1,'13:00','Ooty','Lunch'],[1,'15:00','Coonoor','Sim’s Park'],[1,'19:00','Mettupalayam','Evening'],
  [2,'07:00','Mettupalayam','Leave'],[2,'08:30','Coonoor','Breakfast'],[2,'11:15','Ooty','Pykara'],[2,'16:00','Ooty','Leave Ooty'],[2,'18:30','Bandipur','Forest road'],[2,'20:45','Mysuru','Dinner'],[2,'23:00','Bengaluru','Near home']];
const wxUrl=()=>{const at=i=>Object.values(TOWNS).map(p=>p[i]).join(',');return 'https://api.open-meteo.com/v1/forecast?latitude='+at(0)+'&longitude='+at(1)+'&hourly=temperature_2m,precipitation_probability,weather_code,visibility&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FKolkata&start_date='+WXDATES[0]+'&end_date='+WXDATES[2]};
/* Open-Meteo's reply for those towns, in the same order. Throws rather than show a made-up number. */
function forecast(list,now=new Date()){
  const data=Object.fromEntries(Object.keys(TOWNS).map((n,i)=>[n,list[i]]));
  const num=v=>{if(typeof v!=='number')throw Error('Forecast is incomplete');return Math.round(v)};
  const points=STOPS.map(([d,t,place,what])=>{const h=data[place].hourly,i=h.time.indexOf(WXDATES[d]+'T'+t.slice(0,2)+':00');return {d,t,place,what,temp:num(h.temperature_2m[i]),rain:h.precipitation_probability[i]??0,code:num(h.weather_code[i]),vis:Math.round(h.visibility[i]??99999)}});
  const daily=['Ooty','Coonoor','Mettupalayam'].flatMap(place=>{const x=data[place].daily;return WXDATES.map((date,d)=>{const i=x.time.indexOf(date);return {d,place,min:num(x.temperature_2m_min[i]),max:num(x.temperature_2m_max[i]),rain:x.precipitation_probability_max[i]??0,code:num(x.weather_code[i])}})});
  return {asOf:new Date(now.getTime()+19800000).toISOString().slice(0,16)+'+05:30',points,daily};
}
if(typeof module!=='undefined'){module.exports={kind,flags,watch,readLive,wxUrl,forecast,TOWNS,WXDATES};return}
const $=s=>document.querySelector(s),out=(href,label,cls='')=>`<a class="${cls}" target="_blank" rel="noreferrer" href="${href}">${label}</a>`;
const todayIn=()=>DATES.indexOf(new Date(Date.now()+19800000).toISOString().slice(0,10));
let day=Math.max(0,todayIn()),live=null,busy=false,canLive=false,note='';
// source: 'saved' until a live load answers, then 'live', or 'failed' if it never did.
let data=WEATHER,source='saved',loading=false,tried=0;
const when=()=>new Date(data.asOf).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hour12:false});
const pill=()=>{const o=data.daily.find(x=>x.place==='Ooty'&&x.d===day);return `<b aria-hidden="true">${kind(o.code)[0]}</b><span>Ooty ${DAYSHORT[day]} · ${o.min}–${o.max}° · ${o.rain}% rain<small>${kind(o.code)[1]} · ${source==='live'?'live':'saved'} ${when()}</small></span>`};

/* ---------- header: weather at a glance and the links people reach for ---------- */
const enc=encodeURIComponent;
const plan='Winter Escape to Ooty, 25–27 Dec\n'+days.map(d=>d[0]+': '+d[1]).join('\n');
const calendar='https://calendar.google.com/calendar/render?action=TEMPLATE&text='+enc('Winter Escape to Ooty')+'&dates=20261224T213000Z/20261227T153000Z&details='+enc(plan)+'&location=Ooty';
$('#view-home .dhero .dtop').insertAdjacentHTML('afterend',`<div class="herobar"><button type="button" class="wxpill" data-wx>${pill()}</button>
  <div class="herolinks">${out(Journey.route(day),'🗺 '+DAYSHORT[day]+' route')}${out(calendar,'📅 Calendar')}${out('https://wa.me/?text='+enc(plan),'💬 WhatsApp')}${out('https://epass.tnega.org/home','🎫 E-pass')}</div></div>`);
$('[data-wx]').addEventListener('click',()=>{const c=$('#weather');c.style.scrollMarginTop='calc(var(--topbar) + 66px)';c.scrollIntoView({behavior:'smooth'})});

/* ---------- forecast card ---------- */
$('#ready').insertAdjacentHTML('beforebegin','<section class="card" id="weather"></section>');
const card=$('#weather');
function render(){
  const P=data.points.filter(p=>p.d===day),D=data.daily.filter(x=>x.d===day),warn=watch(data.points,DAYSHORT),low=Math.min(...P.map(p=>p.temp)),wet=P.some(p=>flags(p).some(f=>f==='rain'||f==='storm'))||D.some(x=>x.rain>=40),fog=P.some(p=>flags(p).includes('fog'));
  card.innerHTML=`<small>WEATHER</small><h2>What the sky may do.</h2><p class="muted">${source==='live'?'Live from Open-Meteo, loaded '+when()+'. It loads again each time you open the app.':!window.WEB?'Forecast saved '+when()+' from Open-Meteo. It does not update by itself.':(source==='failed'?'The live forecast did not load. ':'Loading the live forecast… ')+'Showing the copy saved '+when()+'.'}</p>
  ${warn.length?`<ul class="wxwarn">${warn.map(w=>`<li>⚠️ ${esc2(w)}</li>`).join('')}</ul>`:'<p><span class="chip good">No fog or heavy rain forecast at your stop times.</span></p>'}
  <div class="seg" role="group" aria-label="Forecast day">${DAYSHORT.map((n,i)=>`<button type="button" data-wxday="${i}" aria-pressed="${i===day}">${n}</button>`).join('')}</div>
  <div class="wxrow" tabindex="0" aria-label="Forecast at each stop">${P.map(p=>`<div class="wxstop ${flags(p).some(f=>f!=='cold')?'bad':''}"><small>${p.t}</small><b aria-hidden="true">${kind(p.code)[0]}</b><strong>${p.temp}°</strong><span>${esc2(p.place)}</span><em>${esc2(p.what)}</em><small>${kind(p.code)[1]} · ${p.rain}%${p.vis<1000?' · fog':''}</small></div>`).join('')}</div>
  <div class="wxdays">${D.map(x=>`<div><span>${esc2(x.place)}</span><b>${x.min}–${x.max}°</b><small>${kind(x.code)[0]} ${x.rain}% rain</small></div>`).join('')}</div>
  <p class="wxwear">🧥 ${low<14?'Warm layer and cap: down to '+low+'°.':'Light layer is enough: low of '+low+'°.'}${wet?' Rain jacket and shoes with grip.':''}${fog?' Drive with fog lamps and leave extra time.':''}</p>
  <div class="links">${window.WEB?'<button type="button" data-reload>↻ Reload forecast</button>':''}${canLive?`<button type="button" data-live ${busy?'disabled':''}>${busy?'Searching the web…':'↻ Check live weather'}</button>`:''}${out('https://city.imd.gov.in/citywx/citywxnew.php?id=30006','IMD Ooty ↗','shortlist linkbtn')}${out('https://www.google.com/search?q='+enc('weather Ooty'),'Google weather ↗','shortlist linkbtn')}</div>
  <p role="status" id="wx-note">${esc2(note)}</p>
  ${live?`<div class="wxlive"><small>LIVE CHECK · SUMMARISED BY CLAUDE FROM THE WEB, CONFIRM WITH THE SOURCES</small><p>${esc2(live.summary)}</p>${live.places.map(p=>`<p><b>${esc2(p.name)}</b> — now: ${esc2(p.now)}. Trip days: ${esc2(p.trip)}</p>`).join('')}${live.warnings.length?`<ul class="wxwarn">${live.warnings.map(w=>`<li>⚠️ ${esc2(w)}</li>`).join('')}</ul>`:''}<p class="wxsrc">${live.sources.map(s=>out(esc2(s.url),esc2(s.title))).join(' · ')||'No source links were returned.'}</p></div>`:''}`;
}
async function refresh(){
  if(!window.WEB||loading)return;loading=true;tried=Date.now();
  try{const r=await fetch(wxUrl(),{cache:'no-store',signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error(r.status);data=forecast(await r.json());source='live'}
  catch{if(source!=='live')source='failed'}
  loading=false;$('[data-wx]').innerHTML=pill();render();
}
async function check(){
  if(busy)return;busy=true;note='This can take up to a minute.';render();
  try{const sample=await claude.use('sample');
    const r=await sample('Search the web for the current weather and the forecast for Ooty, Coonoor, Mettupalayam, Coimbatore, Salem, Gudalur, Mysuru and Bengaluru in India for 25 to 27 December 2026, and any current heavy-rain, landslide or ghat-road warnings for the Nilgiris. Today is '+new Date(Date.now()+19800000).toISOString().slice(0,10)+'. Reply with only JSON: {"summary":"one sentence","places":[{"name":"Ooty","now":"temperature and sky now","trip":"short outlook for 25-27 Dec"}],"warnings":["..."]}. Write "unknown" when the sources do not say; never guess.',{webSearch:true,cache:false});
    live=readLive(r.text,r.sources);note=live.sources.length?'':'The search returned no sources, so treat this with care.'}
  catch(e){note=e.code==='not_granted'?'Live check is turned off for this page.':e.code==='rate_limited'?'Too many checks just now. Try again in a few minutes.':'The live check did not work. Use the IMD or Google links.'}
  finally{busy=false;render()}
}
card.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.wxday!==undefined){day=+b.dataset.wxday;render();card.querySelector(`[data-wxday="${day}"]`).focus({preventScroll:true})}else if(b.hasAttribute('data-reload'))refresh();else if(b.hasAttribute('data-live'))check()});
render();
refresh();
// Coming back to the app after ten minutes away loads it again.
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-tried>600000)refresh()});
(async()=>{try{const s=await claude.use('sample');canLive=!!(s&&(await s.limits()).webSearch)}catch{}if(canLive)render()})();
})(typeof globalThis!=='undefined'?globalThis:this);
