/* Plan tab opener: the trip as one altitude line in three chapters. Moments are read from days[][3], so the plan text stays the only source.
   Altitudes are approximate town heights; the horizontal axis is not to scale. */
const Journey=(()=>{
const view=document.getElementById('view-plan'),root=document.getElementById('journey'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const CH=[['The early run','Leave in the dark, breakfast at Salem, and the afternoon off.'],['The hill day','Up early for Doddabetta, then tea, gardens and down through Coonoor.'],['The forest way home','A last day in Ooty, then home through the forest from 4 in the afternoon.']];
/* per day: [x, metres, place, time] */
const LEG=[[[45,920,'Peenya','03:00'],[190,280,'Salem','07:00'],[440,330,'Mettupalayam','11:00']],
[[440,330],[540,2240,'Ooty','09:15'],[630,1850,'Coonoor','15:00'],[695,330,'Mettupalayam','by 18:00']],
[[695,330],[765,2240,'Ooty','16:00'],[825,1150,'Gudalur','17:30'],[885,1030,'Bandipur','18:30'],[950,920,'Peenya','00:00']]];
const y=m=>250-m/2400*180;
const curve=P=>P.slice(1).reduce((d,[x,m],i)=>{const [a,b]=P[i],h=(a+x)/2;return d+` C${h} ${y(b)} ${h} ${y(m)} ${x} ${y(m)}`},`M${P[0][0]} ${y(P[0][1])}`);
const ALL=LEG.flatMap((L,i)=>i?L.slice(1):L);
const moments=text=>text.split(/(?<=\.)\s+(?=(?:About )?\d\d:\d\d(?:–\d\d:\d\d)?:|Evening:)/).map(s=>{const m=s.match(/^(?:About )?(\d\d:\d\d(?:–\d\d:\d\d)?|Evening):\s*(.*)$/);return m?[m[1],m[2].charAt(0).toUpperCase()+m[2].slice(1)]:['',s]});
const LEAF='M0 0C9-12 24-11 30 0C22 11 8 12 0 0Z';
/* every timed moment after `now`, in order; "Evening" counts as 19:00 */
const upcoming=(days,dates,now)=>days.flatMap((d,day)=>moments(d[3]).map(([time,text])=>({day,time,text,at:+new Date(dates[day]+'T'+(time==='Evening'?'19:00':time.slice(0,5))+':00+05:30')}))).filter(m=>m.at>now).sort((a,b)=>a.at-b.at);
const today=DATES.indexOf(new Date(Date.now()+19800000).toISOString().slice(0,10));
let sel=today; /* -1 = whole trip */
function chart(){const on=sel<0?ALL:LEG[sel],path=curve(on),dur=sel<0?9:4.5;
  return `<svg viewBox="0 0 1000 300" role="img" aria-label="Approximate altitude along the route: Peenya 920 metres, Ooty about 2,240, Mettupalayam 330, Coonoor about 1,850, and home.">
  <defs><linearGradient id="jg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ok)" stop-opacity=".34"/><stop offset="1" stop-color="var(--ok)" stop-opacity="0"/></linearGradient></defs>
  <path class="land" d="${curve(ALL)} L950 292 L45 292 Z"/>
  ${[440,695].map(x=>`<line class="split" x1="${x}" y1="10" x2="${x}" y2="292"/>`).join('')}
  ${[240,567,825].map((x,i)=>`<text class="day d${i} ${sel<0||sel===i?'':'off'}" x="${x}" y="20">${DAYSHORT[i].toUpperCase()}</text>`).join('')}
  <path class="ghost" d="${curve(ALL)}"/><path class="trail" d="${path}" pathLength="1" style="animation-duration:${dur}s"/>
  ${LEG.map((L,i)=>L.slice(i?1:0).map(([x,m,n,t])=>{const low=m<700,a=sel<0||sel===i||(sel===i+1&&x===L[L.length-1][0]);return `<g class="pt ${a?'':'off'}"><circle cx="${x}" cy="${y(m)}" r="5"/><text class="n" x="${x}" y="${y(m)+(low?24:-28)}">${n}</text><text class="t" x="${x}" y="${y(m)+(low?40:-12)}">${t}</text></g>`}).join('')).join('')}
  <g class="rider">${calm?'':`<animateMotion dur="${dur}s" fill="freeze" path="${path}"/>`}<g ${calm?`transform="translate(${on[0][0]} ${y(on[0][1])})"`:''}><circle r="13"/><path transform="rotate(-38) translate(-10 0) scale(.66)" d="${LEAF}"/></g></g></svg>`}
const route=i=>{const d=days[i],e=encodeURIComponent,full=x=>x==='Mettupalayam'?'{{STAY}}':x;return `https://www.google.com/maps/dir/?api=1&origin=${e(full(d[6]))}&destination=${e(full(d[7]))}&waypoints=${d[8].map(e).join('%7C')}&travelmode=driving`};
const dayText=i=>[days[i][0]+': '+days[i][1],days[i][2],'',...moments(days[i][3]).map(([t,s])=>t+'  '+s),'',route(i)].join('\n');
async function copyDay(){const out=root.querySelector('#copied');try{await navigator.clipboard.writeText(dayText(sel));out.textContent='Copied. Paste it into your group chat.'}catch{out.innerHTML='Copying was blocked. Select all and copy:<textarea rows="8" readonly></textarea>';out.querySelector('textarea').value=dayText(sel)}}
const story=()=>sel<0?`<div class="chapters">${days.map((d,i)=>`<button type="button" class="chapter c${i}" data-ch="${i}" style="--i:${i}"><small>Chapter ${i+1} · ${DAYSHORT[i]}</small><strong>${CH[i][0]}</strong><span>${CH[i][1]}</span><em>${esc2(d[2].split(' · ')[0])}</em></button>`).join('')}</div>`
  :`<div class="told c${sel}"><p class="story">${CH[sel][1]}</p><p class="muted">${esc2(days[sel][1])} · ${esc2(days[sel][2])}</p><div class="dayacts"><a class="primary" target="_blank" rel="noreferrer" href="${route(sel)}">Open driving route ↗</a><button type="button" class="shortlist" data-copyday>Copy day plan</button></div><p class="note" role="status" id="copied"></p><ol class="moments">${moments(days[sel][3]).map(([t,s],i)=>`<li style="--i:${i}">${t?`<b>${t}</b>`:''}<span>${esc2(s)}</span></li>`).join('')}</ol></div>`;
function render(){root.innerHTML=`<section class="card journey"><small>${sel<0?'THE WHOLE LOOP':'CHAPTER '+(sel+1)+' · '+DAYSHORT[sel].toUpperCase()}</small><h2>${sel<0?'One loop, three chapters.':CH[sel][0]+'.'}</h2>
  <div class="quick" role="group" aria-label="Choose a chapter">${['Whole trip',...DAYSHORT].map((l,i)=>`<button type="button" data-ch="${i-1}" aria-pressed="${sel===i-1}">${l}</button>`).join('')}<button type="button" data-replay>Replay the drive</button></div>
  <div class="profile" tabindex="0" aria-label="Route profile, scrolls sideways">${chart()}</div><p class="note">Town heights are approximate; distances along the line are not to scale.</p>${story()}</section>`;
  const p=root.querySelector('.profile');if(sel>0)p.scrollLeft=(LEG[sel][0][0]+LEG[sel].at(-1)[0])/2000*p.scrollWidth-p.clientWidth/2}
root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-copyday'))return copyDay();if(b.dataset.ch!==undefined){sel=+b.dataset.ch;if(sel>=0){currentDay=sel;dayRender()}}const i=b.hasAttribute('data-replay')?'[data-replay]':`.quick [data-ch="${sel}"]`;render();root.querySelector(i).focus({preventScroll:true})});
render();
return {moments,upcoming,route}
})();
