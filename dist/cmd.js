/* Command bar ( / or Ctrl/Cmd+K ) and the "Up next" card on Home. */
(()=>{
const $$=s=>document.querySelector(s),jump=(v,sel)=>{show(v);const t=sel&&$$(sel);if(t){t.scrollIntoView();t.focus?.({preventScroll:true})}};
const chapter=i=>{jump('plan','#journey');$$(`#journey .quick [data-ch="${i}"]`).click()};
const BASE=[['coin','Add an expense','money',()=>jump('money','#qx-amount')],['pin','Add a spot','places',()=>{jump('places','#spots-root');if(!$$('#spot-form'))$$('#sp-add').click();$$('#sp-name').focus()}],
...DAYSHORT.map((d,i)=>['route','Open '+d+' chapter','plan day '+(i+1),()=>chapter(i)]),
['bag','Packing list','crew',()=>jump('crew','#packing-root')],['pen','Post a moment','crew',()=>jump('crew','#board-root')],
['route','Go to Home','screen',()=>show('home')],['route','Go to Plan','screen',()=>show('plan')],['route','Go to Map','screen',()=>show('map')],['pin','Go to Places','screen',()=>show('places')],['star','Go to Crew','screen',()=>show('crew')],['coin','Go to Money','screen settle budget',()=>show('money')],['cup','Go to Info','screen weather',()=>show('info')],['bag','Go to Settings','screen backup',()=>show('more')],
['star','Change theme','light dark',()=>$$('#theme-btn').click()],['sos','Call 112 emergency','police help',()=>location.href='tel:112'],['sos','Call 108 ambulance','medical help',()=>location.href='tel:108']];
document.getElementById('appwrap').insertAdjacentHTML('beforeend','<dialog id="cmd" aria-label="Search and commands"><div class="cmdline"><span aria-hidden="true">&gt;</span><input id="cmd-q" type="search" autocomplete="off" aria-label="Search or type a command" placeholder="add expense, Ooty, packing…"></div><div id="cmd-list"></div><p class="note">↑ ↓ to move · Enter to open · Esc to close</p></dialog>');
const dlg=$$('#cmd'),q=$$('#cmd-q'),list=$$('#cmd-list');let shown=[];
function found(){const t=q.value.trim().toLowerCase(),hit=(...s)=>s.join(' ').toLowerCase().includes(t);const B=window.WEB?.friend?BASE.filter(c=>!/^(Add|Post)|Money|Settings/.test(c[1])):BASE;if(!t)return B.slice(0,9);
  return [...B.filter(c=>hit(c[1],c[2])),
    ...Spots.all().filter(s=>hit(s.name,s.area||'')).map(s=>['pin',s.name,s.area||'spot',()=>{jump('places','#spots-root');const i=$$('#sp-fq');i.value=s.name;i.dispatchEvent(new Event('input',{bubbles:true}))}]),
    ...Ledger.db.entries.filter(e=>e.description&&hit(e.description)).map(e=>['coin',e.description,Ledger.fmt(e.amount)+' · '+e.date,()=>jump('money','#money-expenses')])].slice(0,12)}
function draw(){shown=found();list.innerHTML=shown.map((c,i)=>`<button type="button" data-i="${i}">${Dots.icon(c[0])}<span>${esc2(c[1])}</span><small>${esc2(c[2])}</small></button>`).join('')||'<p class="muted">Nothing matches.</p>'}
const open=()=>{if(dlg.open)return;q.value='';draw();dlg.showModal();q.focus()},run=i=>{const c=shown[i];if(!c)return;dlg.close();c[3]()};
q.addEventListener('input',draw);
dlg.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(b)run(+b.dataset.i);else if(e.target===dlg)dlg.close()});
dlg.addEventListener('keydown',e=>{const B=[...list.querySelectorAll('button')],i=B.indexOf(document.activeElement);
  if(e.key==='Enter'&&document.activeElement===q){e.preventDefault();run(0)}
  else if(e.key==='ArrowDown'){e.preventDefault();B[Math.min(i+1,B.length-1)]?.focus()}
  else if(e.key==='ArrowUp'){e.preventDefault();(B[i-1]||q).focus()}});
document.addEventListener('keydown',e=>{const typing=/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)||document.activeElement.isContentEditable;
  if($$('#appwrap').hidden||document.querySelector('dialog[open]'))return;
  if((e.key==='/'&&!typing&&!e.metaKey&&!e.ctrlKey)||(e.key.toLowerCase()==='k'&&(e.metaKey||e.ctrlKey))){e.preventDefault();open()}});
document.addEventListener('click',e=>{if(e.target.closest('[data-cmd]'))open()});

/* Up next: the first plan moment that has not happened yet. */
$$('#home-root').insertAdjacentHTML('beforebegin','<div id="upnext"></div>');
const box=$$('#upnext');
function upnext(){if(box.contains(document.activeElement))return;const L=Journey.upcoming(days,DATES,Date.now());
  if(!L.length){box.innerHTML='';return}const [a,b]=L,m=Math.ceil((a.at-Date.now())/6e4),wait=m>=1440?Math.floor(m/1440)+'d '+Math.floor(m%1440/60)+'h':m>=60?Math.floor(m/60)+'h '+m%60+'m':m+' min';
  box.innerHTML=`<section class="card upnext"><small>Up next · in ${wait}</small><div class="next"><b>${a.time}</b><div><p>${esc2(a.text)}</p><span class="muted">${DAYSHORT[a.day]}${b?' · then '+b.time+', '+esc2(b.text.split(/[.;(]/)[0]):''}</span></div></div><button type="button" class="shortlist" data-nextday="${a.day}">Open this day</button></section>`}
box.addEventListener('click',e=>{const b=e.target.closest('[data-nextday]');if(b){b.blur();chapter(+b.dataset.nextday)}});
upnext();setInterval(()=>{if(!document.hidden)upnext()},60000);

/* pixel icons on the Home quick actions */
const PIX={plus:'coin',pin:'pin',vote:'star',bag:'bag',pencil:'pen'},root=$$('#home-root');
const skin=()=>{for(const s of root.querySelectorAll('.quick svg.ic')){const n=PIX[s.querySelector('use').getAttribute('href').slice(3)];if(n)s.outerHTML=Dots.icon(n)}};
new MutationObserver(skin).observe(root,{childList:true});skin();
})();
