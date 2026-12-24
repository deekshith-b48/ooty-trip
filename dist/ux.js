/* Helpers that span screens: section jump bar, "Ready to roll" checklist on Home, quick-add button and a toast. */
(()=>{
const $$=s=>document.querySelector(s),wrap=$$('#appwrap');
/* ---------- jump bar. '~Text' finds the block whose label starts with Text; targets are looked up on tap because screens re-render. ---------- */
const JUMP={home:[['Weather','#weather'],['Up next','#upnext'],['Ready check','#ready'],['Balance','#home-root'],['Numbers','~WRAP-UP'],['Stay & drive','.trip-stats']],
plan:[['Route','#journey'],['Days','#plan-extra'],['Stops','#plan-stops'],['Food & tea','~FOOD AND TEA'],['Weather','~WEATHER BACKUP'],['Day view','#plan'],['Map','#map']],
places:[['Our spots','#spots-root'],['Library','#explore'],['Stay','#stays'],['Eat','#food']],
crew:[['Who’s who','#crew-root'],['Drivers','~Who drives'],['Packing','#packing-root'],['Moments','#board-root']],
money:[['Quick add','#quickpay'],['Day log','#daylog'],['Estimate','#trip-estimate'],['Car & fuel','#trip-tracker'],['Balances','#money-insights'],['Full form','#money-expenses'],['Budget','#budget']],
info:[...document.querySelectorAll('#info-root summary')].map(s=>[s.textContent.trim().split(/ & | and | for |:/)[0],'~'+s.textContent.trim()]),
more:[['Summary','~Trip summary'],['Backup','~Backup'],['Import','~Import'],['Deleted','~Recently'],['History','~History']]};
function find(view,t){if(t[0]!=='~')return view.querySelector(t);const x=t.slice(1),el=[...view.querySelectorAll('small,h3,summary')].find(n=>n.textContent.trim().startsWith(x));return el&&(el.closest('details')||el.closest('section')||el)}
const bar=()=>document.documentElement.style.setProperty('--topbar',$$('.topbar').offsetHeight+'px');bar();addEventListener('resize',bar);
// A friend's copy has no checklist, balance, wrap-up or moments to jump to.
if(window.WEB?.friend)for(const v in JUMP)JUMP[v]=JUMP[v].filter(([l])=>!['Ready check','Balance','Numbers','Moments'].includes(l));
for(const [v,L] of Object.entries(JUMP)){const view=document.getElementById('view-'+v);if(!L.length)continue;
  view.querySelector('.dhero').insertAdjacentHTML('afterend',`<nav class="jump" aria-label="On this screen">${L.map(([l],i)=>`<button type="button" data-jump="${i}">${esc2(l)}</button>`).join('')}</nav>`);
  view.querySelector('.jump').addEventListener('click',e=>{const b=e.target.closest('[data-jump]');if(!b)return;const t=find(view,L[b.dataset.jump][1]);if(!t)return;if(t.tagName==='DETAILS')t.open=true;
    t.style.scrollMarginTop='calc(var(--topbar) + 66px)';t.scrollIntoView({behavior:'smooth'});view.querySelectorAll('[data-jump]').forEach(x=>x.toggleAttribute('data-on',x===b))})}
// the highlight marks the last jump, so drop it once the reader scrolls by hand
for(const ev of ['wheel','touchmove'])addEventListener(ev,e=>{if(!e.target.closest('.jump'))document.querySelectorAll('[data-jump][data-on]').forEach(x=>x.removeAttribute('data-on'))},{passive:true});
/* ---------- ready to roll ---------- */
$$('#home-root').insertAdjacentHTML('beforebegin','<div id="ready"></div>');const box=$$('#ready');
function checks(){const owner=Store.me().owner,p=Packing.progress(),C=[
  ['Everyone has joined',Store.coll('claims').size>=5,Store.coll('claims').size+' of 5','crew','#crew-root'],
  ['Drivers set for all three days',[0,1,2].every(i=>(state['drv'+i]??'')!==''),'','crew','#crew-root'],
  ['Packing done',p.total>0&&p.done===p.total,p.done+' of '+p.total,'crew','#packing-root']];
  if(owner)C.push(['Real names entered',Ledger.db.names.every(n=>!/^Traveller \d$/.test(n)),'','money','#money-expenses'],
    ['Rental car picked',!!(Array.isArray(state.cars)&&state.cars[state.carSel]),'','money','#trip-tracker'],
    ['Budget filled in',$$('#stattotal').textContent!=='Incomplete','','money','#budget']);
  const asks=Store.coll('requests').size;if(owner&&asks)C.push(['Place requests answered',false,asks+' waiting','places','#spots-root']);
  return C}
function ready(){if(box.contains(document.activeElement))return;const C=checks(),done=C.filter(c=>c[1]).length;
  box.innerHTML=`<section class="card ready"><small>Before Friday</small><div class="readyhead"><div class="ring" style="--p:${done/C.length*100}" role="img" aria-label="${done} of ${C.length} ready"><b>${done}/${C.length}</b></div><h2>${done===C.length?'Ready to roll.':'Ready to roll?'}</h2></div><ul>${C.map(([l,ok,n,v,t])=>`<li><button type="button" class="${ok?'ok':''}" data-v="${v}" data-t="${t}"><i aria-hidden="true">${ok?'✓':''}</i><span>${l}<span class="sr">${ok?', done':', to do'}</span></span><em>${n||(ok?'done':'fix →')}</em></button></li>`).join('')}</ul></section>`}
box.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;b.blur();show(b.dataset.v);const t=$$(b.dataset.t);t.style.scrollMarginTop='calc(var(--topbar) + 66px)';t.scrollIntoView()});
Ledger.hooks.push(ready);for(const ev of ['claims','plan','names','packing','requests'])Store.on(ev,ready);ready();
/* ---------- quick add ---------- */
wrap.insertAdjacentHTML('beforeend','<button type="button" class="fab" aria-label="Add an expense"><b aria-hidden="true">+</b><span>Expense</span></button><div id="toast" role="status"></div>');
$$('.fab').addEventListener('click',()=>{show('money');const i=$$('#qx-amount');i.style.scrollMarginTop='40vh';i.scrollIntoView();i.focus({preventScroll:true})});
})();
