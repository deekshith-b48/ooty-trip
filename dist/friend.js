/* A friend's copy of the app (/trip): the same screens with nothing to edit. The server sends only what they may see
   and refuses their writes; this takes the controls away and adds their two own things, their money and a place request. */
(()=>{
const me=window.WEB?.friend;if(!me)return;
document.body.dataset.friend='1';
const $$=s=>document.querySelector(s),rs=p=>(p<0?'−':'')+Ledger.fmt(Math.abs(p));
$$('#home-root').insertAdjacentHTML('afterend','<section class="card" id="my-money"></section>');
function money(){const m=window.WEB.money,i=Crew.meIdx()??0,n=t=>esc2(Crew.names()[t])+(t===i?' (you)':''),row=(a,b)=>`<div class="row"><span class="grow">${a}</span><b>${b}</b></div>`;
  const open=$$('#my-money details')?.open;
  $$('#my-money').innerHTML='<small>YOUR MONEY</small>'+(!m?'<p>The planner needs to check the expense records before totals can be shown.</p>':
    `<h2>${m.balance<0?'You owe '+rs(-m.balance):m.balance>0?'You get back '+rs(m.balance):'All square'}</h2>${row('You paid',rs(m.paid))}${row('Your share',rs(m.share))}
    <h3>Who pays whom</h3>${m.settle.map(s=>row(n(s.from)+' → '+n(s.to),rs(s.amount))).join('')||'<p class="muted">Everyone is settled.</p>'}
    <details ${open?'open':''}><summary>Expenses you share (${m.lines.length})</summary>${m.lines.map(l=>row(esc2(l.what)+'<br><small>'+esc2(l.date)+' · paid by '+n(l.by)+' · total '+rs(l.total)+'</small>',rs(l.part))).join('')||'<p class="muted">None yet.</p>'}</details>`)}
addEventListener('web-data',money);Store.on('names',money);money();
// The planner previewing this copy has no friend session, so no request form.
if(me!=='owner'){
  $$('#spots-root').insertAdjacentHTML('beforebegin',`<section class="card" id="ask"><small>ONLY THE PLANNER CHANGES THE PLAN</small><h2>Ask to add a place.</h2><form id="ask-form"><div class="fields"><label>Place<input name="place" maxlength="80" required></label><label>Area (optional)<input name="area" maxlength="80"></label><label>Day<select name="day"><option value="">Any day</option>${DAYSHORT.map((d,i)=>`<option value="${i}">${d}</option>`).join('')}</select></label><label>Why (optional)<input name="note" maxlength="300"></label></div><button type="submit">Send request</button></form><p role="status" id="ask-msg"></p><p class="muted" id="asked"></p></section>`);
  const asked=()=>{const L=[...Store.coll('requests').values()];$$('#asked').textContent=L.length?'Waiting for the planner: '+L.map(r=>r.name).join(', '):''};
  Store.on('requests',asked);asked();
  $$('#ask-form').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,v=f.elements,msg=$$('#ask-msg'),b=f.querySelector('button');b.disabled=true;msg.textContent='Sending…';
    try{const r=await fetch('/api/suggest',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:v.place.value,area:v.area.value,day:v.day.value===''?null:+v.day.value,note:v.note.value})});
      const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(r.status===401?'This phone is no longer joined. Open your invite link again.':j.error||'Not sent.');
      f.reset();msg.textContent='Sent to the planner.';await window.WEB.reload()}
    catch(err){msg.textContent=err instanceof TypeError?'Not sent. Check your signal and try again.':err.message}finally{b.disabled=false}});
}
// Links already sent out, such as /trip#packing, still land in the right place.
const go={'#packing':['crew','#packing-root'],'#money':['home','#my-money'],'#ask':['places','#ask']}[location.hash];
if(go)setTimeout(()=>{show(go[0]);$$(go[1])?.scrollIntoView({behavior:'instant'})});
})();
