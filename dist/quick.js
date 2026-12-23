/* Money screen: one-tap quick add, a day-by-day log, and a designed PDF of any day. Saves go through the same ledger as the full form. */
(()=>{
const C=ExpenseCore,$$=s=>document.querySelector(s),fmt=v=>(v<0?'−':'')+Ledger.fmt(Math.abs(v));
const CATS=[['Fuel','Fuel','','⛽','#e0a740'],['Toll','Tolls','','🛣','#8fb8de'],['Parking','Other','parking','🅿','#9aa6b2'],['Tickets','Sightseeing','entry','🎟','#c6a0d6'],['Permit','Other','permit','🪪','#b9b29a'],['Chai','Food','','☕','#d9a679'],['Breakfast','Food','','🍳','#e8c170'],['Lunch','Food','','🍛','#e58f65'],['Dinner','Food','','🍽','#d97757'],['Room','Accommodation','','🛏','#8cbd82'],['Other','Other','other','➕','#aaa59a']];
const CATCOL={Fuel:'#e0a740',Tolls:'#8fb8de',Accommodation:'#8cbd82',Food:'#d97757',Sightseeing:'#c6a0d6',Other:'#9aa6b2'};
const today=()=>new Date(Date.now()+19800000).toISOString().slice(0,10);
const dayName=d=>new Date(d+'T00:00:00Z').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'});
const names=()=>Ledger.db.names,all=[0,1,2,3,4];
let date=DATES.includes(today())?today():DATES[0],logDay=date,cat='Chai',payer=null,split=new Set(all),last=null,busy=false,pdfBusy=false;
$$('#trip-estimate').insertAdjacentHTML('beforebegin','<section class="card qx" id="quickpay"></section><section class="card" id="daylog"></section>');
const qx=$$('#quickpay'),log=$$('#daylog');
qx.innerHTML=`<small>QUICK ADD</small><h2>What did you just pay?</h2>
<div class="seg" id="qx-dates" role="group" aria-label="Date of the expense"></div>
<div class="amt"><span aria-hidden="true">₹</span><input id="qx-amount" inputmode="decimal" autocomplete="off" placeholder="0" aria-label="Amount in rupees"></div>
<div class="bumps" role="group" aria-label="Add to amount">${[20,50,100,500].map(n=>`<button type="button" data-bump="${n}">+${n}</button>`).join('')}<button type="button" data-bump="0">Clear</button></div>
<div class="cats" role="group" aria-label="Type">${CATS.map(([l,, ,i])=>`<button type="button" data-cat="${l}"><span aria-hidden="true">${i}</span>${l}</button>`).join('')}</div>
<div id="qx-fuel" class="fields" hidden><label>Litres (optional)<input id="qx-litres" inputmode="decimal" placeholder="e.g. 32.5"></label><label>Odometer km (optional)<input id="qx-odo" inputmode="numeric" placeholder="e.g. 12450"></label><label class="check"><input type="checkbox" id="qx-full">Full tank</label></div>
<p class="qlabel">Paid by</p><div class="who" id="qx-payer" role="group" aria-label="Paid by"></div>
<p class="qlabel">Shared by</p><div class="who" id="qx-split" role="group" aria-label="Shared by"></div>
<input id="qx-note" maxlength="200" placeholder="Note (optional), e.g. Hotel near Salem" aria-label="Note">
<button type="button" id="qx-save"></button><p id="qx-status" role="status"></p><div id="qx-repeat" class="bumps" role="group" aria-label="Repeat a recent expense"></div>`;
const amountPaise=()=>{try{return C.paise($$('#qx-amount').value.trim())}catch{return 0}};
const who=()=>payer??Crew.meIdx()??0;
// Re-rendering replaces buttons, so hand keyboard focus back to the same one.
function keep(box,fn){const a=document.activeElement,k=box.contains(a)&&[...a.attributes].find(x=>x.name.startsWith('data-'));fn();if(k)box.querySelector(`[${k.name}="${CSS.escape(k.value)}"]`)?.focus({preventScroll:true})}
function paint(){keep(qx,paintNow)}
function paintNow(){
  const t=today(),dates=(DATES.includes(t)?DATES:[t,...DATES]);
  $$('#qx-dates').innerHTML=dates.map(d=>`<button type="button" data-date="${d}" aria-pressed="${d===date}">${d===t?'Today':DAYSHORT[DATES.indexOf(d)]}</button>`).join('');
  for(const b of qx.querySelectorAll('[data-cat]'))b.setAttribute('aria-pressed',b.dataset.cat===cat);
  $$('#qx-fuel').hidden=cat!=='Fuel';
  $$('#qx-payer').innerHTML=all.map(i=>`<button type="button" data-payer="${i}" aria-pressed="${i===who()}">${Crew.av(i)}<span>${esc2(names()[i])}</span></button>`).join('');
  $$('#qx-split').innerHTML=`<button type="button" data-split="all" aria-pressed="${split.size===5}"><span class="av">5</span><span>Everyone</span></button>`+all.map(i=>`<button type="button" data-split="${i}" aria-pressed="${split.size<5&&split.has(i)}">${Crew.av(i)}<span>${esc2(names()[i])}</span></button>`).join('');
  const seen=new Set(),rec=[];for(const e of [...Ledger.db.entries].reverse()){const k=e.description+e.amount;if(e.kind==='expense'&&!seen.has(k)){seen.add(k);rec.push(e)}if(rec.length===3)break}
  $$('#qx-repeat').innerHTML=rec.map(e=>`<button type="button" data-repeat="${e.id}">↻ ${esc2(e.description)} ${fmt(e.amount)}</button>`).join('');
  label();
}
function label(){const a=amountPaise(),n=split.size;$$('#qx-save').textContent=a?`Add ${fmt(a)} · ${cat}${n>1?' · '+fmt(Math.round(a/n))+' each':''}`:'Add expense';}
async function add(){
  if(busy)return;const status=$$('#qx-status');
  try{
    const amount=C.paise($$('#qx-amount').value.trim()),c=CATS.find(x=>x[0]===cat),note=$$('#qx-note').value.trim();
    const weights={};for(const i of split)weights[i]=1;
    const e={id:crypto.randomUUID(),kind:'expense',date,amount,payer:who(),description:note||c[0],place:null,category:c[1],shares:C.allocate(amount,weights)};
    if(c[2])e.tag=c[2];
    if(cat==='Fuel'){const L=$$('#qx-litres').value.trim(),o=$$('#qx-odo').value.trim();
      if(L){if(!/^\d+(\.\d{1,3})?$/.test(L))throw Error('Litres: use up to three decimals.');if(o&&!/^\d{1,7}$/.test(o))throw Error('Odometer: whole kilometres.');e.fuel={ml:Math.round(parseFloat(L)*1000),full:$$('#qx-full').checked};if(o)e.fuel.odo=+o}
      else if(o||$$('#qx-full').checked)throw Error('Add the litres to save fuel details.')}
    if(Ledger.db.entries.some(x=>C.duplicate(e,x))&&!await ask('The same amount, payer and note is already saved for that day. Add it again?','Add again'))return;
    busy=true;$$('#qx-save').disabled=true;status.textContent='Saving…';
    await Ledger.apply({...Ledger.db,entries:[...Ledger.db.entries,e]});
    last=e.id;logDay=date;for(const id of ['qx-amount','qx-note','qx-litres','qx-odo'])$$('#'+id).value='';$$('#qx-full').checked=false;
    Ledger.refresh();
    status.innerHTML=`<span class="chip good">Saved ${fmt(amount)} · ${esc2(e.description)}</span> <button type="button" class="shortlist" data-undo>Undo</button>`;
  }catch(x){status.innerHTML=`<span class="chip warn">Not saved: ${esc2(x.message)}</span>`}
  finally{busy=false;$$('#qx-save').disabled=false}
}
async function remove(id){const e=Ledger.db.entries.find(x=>x.id===id);if(!e)return;await Ledger.apply({...Ledger.db,entries:Ledger.db.entries.filter(x=>x.id!==id)});Ledger.refresh();return e}
qx.addEventListener('click',async ev=>{const b=ev.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.date)date=d.date;
  else if(d.bump!==undefined){const i=$$('#qx-amount');i.value=+d.bump?String(Math.round(((parseFloat(i.value)||0)+ +d.bump)*100)/100):''}
  else if(d.cat)cat=d.cat;
  else if(d.payer!==undefined)payer=+d.payer;
  else if(d.split!==undefined){if(d.split==='all')split=new Set(all);else{const i=+d.split;if(split.size===5)split=new Set([i]);else if(split.has(i)){if(split.size>1)split.delete(i)}else split.add(i)}}
  else if(d.repeat){const e=Ledger.db.entries.find(x=>x.id===d.repeat);if(e){$$('#qx-amount').value=String(e.amount/100);cat=CATS.find(c=>c[0]===e.description)?.[0]||CATS.find(c=>c[1]===e.category&&c[2]===(e.tag||''))?.[0]||'Other';$$('#qx-note').value=e.description===cat?'':e.description;split=new Set(Object.keys(e.shares).map(Number))}}
  else if(d.undo!==undefined){try{await remove(last);$$('#qx-status').textContent='Removed. It is in Recently deleted if you want it back.'}catch(x){$$('#qx-status').textContent=x.message}}
  else if(b.id==='qx-save')return add();
  paint();
});
$$('#qx-amount').addEventListener('input',label);
$$('#qx-amount').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();add()}});

/* ---------- day log ---------- */
const logDates=()=>[...new Set([...DATES,...Ledger.db.entries.map(e=>e.date)])].sort();
const planned=d=>{const i=DATES.indexOf(d);try{return i<0?0:Math.round(Estimate.dayCosts(1)[i].total*100)}catch{return 0}};
const splitText=e=>{const k=Object.keys(e.shares).filter(k=>e.shares[k]>0);return k.length===5?'split 5 ways':k.length===1?'only '+names()[k[0]]:k.map(i=>names()[i]).join(', ')};
const row=e=>{const col=CATCOL[e.category]||'#9aa6b2',sign=e.kind==='refund'?'−':'';return `<li style="--c:${col}"><i aria-hidden="true"></i><div class="grow"><strong>${esc2(e.description)}</strong><small>${logDay==='all'?dayName(e.date)+' · ':''}${e.kind==='settlement'?esc2(names()[e.payer])+' repaid '+esc2(names()[e.to]):esc2(e.category)+' · '+esc2(names()[e.payer])+' paid · '+esc2(splitText(e))}${e.kind==='expected'?' · not paid yet':e.kind==='refund'?' · refund':''}</small></div><b>${sign}${fmt(e.amount)}</b><span class="rowbtns"><button type="button" class="shortlist" data-edit="${e.id}" aria-label="Edit ${esc2(e.description)}">✎</button><button type="button" class="shortlist" data-del="${e.id}" aria-label="Delete ${esc2(e.description)}">✕</button></span></li>`};
function drawLog(){keep(log,drawNow)}
function drawNow(){
  const d=logDay==='all'?null:logDay,r=C.report(Ledger.db,d),plan=d?planned(d):0,mi=Crew.meIdx(),cats=Object.entries(r.categories).filter(([,v])=>v).sort((a,b)=>b[1]-a[1]),max=Math.max(1,...cats.map(c=>Math.abs(c[1])));
  log.innerHTML=`<small>DAY BY DAY</small><h2>Expense log.</h2>
  <div class="seg scroll" role="group" aria-label="Choose a day">${[...logDates(),'all'].map(x=>`<button type="button" data-log="${x}" aria-pressed="${x===logDay}">${x==='all'?'All days':dayName(x)}<em>${fmt(C.report(Ledger.db,x==='all'?null:x).spent)}</em></button>`).join('')}</div>
  <div class="dstat"><div><small>Spent</small><strong>${fmt(r.spent)}</strong></div><div><small>Records</small><strong>${r.items.length}</strong></div><div><small>Each, on average</small><strong>${fmt(Math.round(r.spent/5))}</strong></div><div><small>${mi===null?'Join to see yours':'Your share'}</small><strong>${mi===null?'—':fmt(r.shares[mi])}</strong></div></div>
  ${plan?`<div class="budgetline"><div class="bar"><i style="width:${Math.min(100,r.spent/plan*100)}%" class="${r.spent>plan?'over':''}"></i></div><small>${fmt(r.spent)} of about ${fmt(plan)} planned for this day (likely estimate)</small></div>`:''}
  ${cats.length?`<div class="catbars">${cats.map(([c,v])=>`<div><span>${c}</span><div class="bar"><i style="width:${Math.abs(v)/max*100}%;background:${CATCOL[c]}"></i></div><b>${fmt(v)}</b></div>`).join('')}</div>`:''}
  <ul class="rows">${[...r.items,...r.other].map(row).join('')||'<li class="none">Nothing recorded yet. Add one above.</li>'}</ul>
  <div class="links"><button type="button" data-pdf="day">⬇ ${d?'PDF for '+dayName(d):'PDF for the whole trip'}</button>${d?'<button type="button" class="shortlist" data-pdf="all">Whole trip PDF</button>':''}<button type="button" class="shortlist" data-copy>Copy summary</button></div><p id="log-status" role="status"></p>`;
}
const summary=()=>{const d=logDay==='all'?null:logDay,r=C.report(Ledger.db,d);return [(d?dayName(d):'Whole trip')+' · spent '+fmt(r.spent),...r.items.map(e=>'• '+e.description+' '+(e.kind==='refund'?'−':'')+fmt(e.amount)+' ('+names()[e.payer]+')'),...all.filter(i=>r.paid[i]||r.shares[i]).map(i=>names()[i]+': paid '+fmt(r.paid[i])+', share '+fmt(r.shares[i]))].join('\n')};
log.addEventListener('click',async ev=>{const b=ev.target.closest('button');if(!b)return;const d=b.dataset,say=t=>{const s=$$('#log-status');if(s)s.textContent=t};
  try{
    if(d.log){logDay=d.log;drawLog()}
    else if(d.del){if(!await ask('Delete this record? You can restore it from Recently deleted.','Delete'))return;await remove(d.del);say('Deleted.')}
    else if(d.edit){for(const id of ['filter-day','filter-category','filter-payer','filter-share','filter-text'])$$('#'+id).value='';$$('#filter-day').onchange();$$(`#expense-list [data-edit-exp="${d.edit}"]`)?.click()}
    else if(d.copy!==undefined){const t=summary();try{await navigator.clipboard.writeText(t);say('Copied.')}catch{$$('#log-status').innerHTML=`<textarea readonly rows="6" aria-label="Summary text">${esc2(t)}</textarea>`;log.querySelector('textarea').select()}}
    else if(d.pdf)await download(d.pdf==='all'||logDay==='all'?null:logDay);
  }catch(x){say(x.message)}
});

/* ---------- PDF ---------- */
const W=1240,H=1754,INK='#1b1a18',MUTE='#6f6a60',LINE='#e4dfd3',ACC='#c4623f';
function pages(date){
  const r=C.report(Ledger.db,date),trip=C.totals(Ledger.db),out=[];let cv,g,y;
  const font=(s,w=400,f='Inter')=>{g.font=`${w} ${s}px "${f}", system-ui, sans-serif`};
  const text=(t,x,yy,max,align='left')=>{t=String(t);if(max){while(t.length>1&&g.measureText(t).width>max)t=t.slice(0,-2)+'…'}g.textAlign=align;g.fillText(t,x,yy);g.textAlign='left'};
  const box=(x,yy,w,h,fill,rad=18)=>{g.fillStyle=fill;g.beginPath();g.roundRect?g.roundRect(x,yy,w,h,rad):g.rect(x,yy,w,h);g.fill()};
  const wrap=(t,max)=>{const L=[''];for(const w of String(t).split(' ')){const i=L.length-1,n=L[i]?L[i]+' '+w:w;if(L[i]&&L.length<2&&g.measureText(n).width>max)L.push(w);else L[i]=n}return L};
  const page=()=>{cv=document.createElement('canvas');cv.width=W;cv.height=H;g=cv.getContext('2d');out.push(cv);box(0,0,W,H,'#ffffff',0);y=90};
  const need=(h,head)=>{if(y+h>H-110){page();if(head)head()}};
  const title=t=>{need(130);g.fillStyle=INK;font(34,600,'Source Serif 4');text(t,80,y+34);g.fillStyle=ACC;g.fillRect(80,y+50,56,5);y+=92};
  page();
  // cover band
  box(0,0,W,330,'#141413',0);box(0,322,W,8,ACC,0);
  g.fillStyle='#d97757';font(24,600);text('WINTER ESCAPE TO OOTY',80,88);
  g.fillStyle='#faf9f5';font(72,400,'Source Serif 4');text(date?new Date(date+'T00:00:00Z').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}):'The whole trip',80,190,W-160);
  g.fillStyle='#b9b4a8';font(28);text(date?'Day expense report':'25–27 December 2026 · expense report',80,248);
  // mountain mark
  g.strokeStyle='#d97757';g.lineWidth=5;g.beginPath();g.moveTo(W-240,110);g.lineTo(W-190,60);g.lineTo(W-160,88);g.lineTo(W-130,64);g.lineTo(W-80,110);g.stroke();
  y=374;
  const tiles=[['SPENT',fmt(r.spent)],['RECORDS',String(r.items.length)],['EACH, ON AVERAGE',fmt(Math.round(r.spent/5))],['NOT PAID YET',fmt(r.expected)]],tw=(W-160-3*20)/4;
  tiles.forEach(([k,v],i)=>{const x=80+i*(tw+20);box(x,y,tw,132,'#f4f1e8');g.fillStyle=MUTE;font(18,600);text(k,x+22,y+42,tw-40);g.fillStyle=INK;font(36,600);text(v,x+22,y+96,tw-40)});
  y+=180;
  const cats=Object.entries(r.categories).filter(([,v])=>v).sort((a,b)=>b[1]-a[1]),max=Math.max(1,...cats.map(c=>Math.abs(c[1])));
  if(cats.length){title('Where it went');for(const [c,v] of cats){need(52);g.fillStyle=INK;font(24,500);text(c,80,y+22,220);box(320,y+6,640,18,'#f0ece2',9);box(320,y+6,Math.max(10,640*Math.abs(v)/max),18,CATCOL[c],9);g.fillStyle=INK;font(24,600);text(fmt(v),W-80,y+22,0,'right');y+=50}y+=28}
  const head=()=>{box(80,y,W-160,52,'#141413',10);g.fillStyle='#faf9f5';font(19,600);text('ITEM',102,y+33);text('PAID BY',540,y+33);text('SHARED BY',720,y+33);text('AMOUNT',W-102,y+33,0,'right');y+=62};
  title('Every record');need(140);head();
  if(!r.items.length&&!r.other.length){g.fillStyle=MUTE;font(24);text('Nothing recorded for this day yet.',102,y+36);y+=70}
  [...r.items,...r.other].forEach((e,n)=>{need(78,head);if(n%2)box(80,y,W-160,74,'#f8f6f0',10);box(96,y+22,8,30,CATCOL[e.category]||'#9aa6b2',4);
    g.fillStyle=INK;font(24,600);text(e.description,122,y+33,400);g.fillStyle=MUTE;font(18);text([date?'':dayName(e.date),e.category||'Repayment',e.kind==='expense'?'':e.kind].filter(Boolean).join(' · '),122,y+60,400);
    g.fillStyle=INK;font(22);text(names()[e.payer],540,y+45,165);g.fillStyle=MUTE;font(20);const L=wrap(e.kind==='settlement'?'to '+names()[e.to]:splitText(e),270);L.forEach((l,i)=>text(l,720,y+(L.length>1?33+i*27:45),270));
    g.fillStyle=e.kind==='refund'?'#3f7d52':INK;font(26,600);text((e.kind==='refund'?'−':'')+fmt(e.amount),W-102,y+46,0,'right');y+=76});
  y+=36;
  const phead=()=>{g.fillStyle=MUTE;font(19,600);text('TRAVELLER',102,y+20);text(date?'PAID THIS DAY':'PAID',560,y+20,0,'right');text(date?'SHARE THIS DAY':'SHARE',830,y+20,0,'right');text('TRIP BALANCE',W-102,y+20,0,'right');g.fillStyle=LINE;g.fillRect(80,y+34,W-160,2);y+=44};
  title('Who paid what');need(120);phead();
  all.forEach(i=>{need(60,phead);g.fillStyle=INK;font(24,600);text(names()[i],102,y+34,300);font(24);text(fmt(r.paid[i]),560,y+34,0,'right');text(fmt(r.shares[i]),830,y+34,0,'right');const b=trip.balance[i];g.fillStyle=b<0?ACC:'#3f7d52';font(24,600);text((b>0?'+':'')+fmt(b),W-102,y+34,0,'right');g.fillStyle=LINE;g.fillRect(80,y+54,W-160,1);y+=58});
  g.fillStyle=MUTE;font(18);need(40);text('Trip balance covers all days: plus gets money back, minus owes.',102,y+30);y+=66;
  if(trip.suggestions.length){title('To settle up (whole trip so far)');for(const s of trip.suggestions){need(58);box(80,y,W-160,48,'#f4f1e8',10);g.fillStyle=INK;font(24);text(names()[s.from]+'  →  '+names()[s.to],102,y+32,700);font(24,600);text(fmt(s.amount),W-102,y+32,0,'right');y+=56}}
  const made=new Date().toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'});
  out.forEach((c,i)=>{g=c.getContext('2d');g.fillStyle=LINE;g.fillRect(80,H-84,W-160,1);g.fillStyle=MUTE;font(18);text('Entered by the travellers; check against receipts. Made '+made+' IST.',80,H-48);text('Page '+(i+1)+' of '+out.length,W-80,H-48,0,'right')});
  return out;
}
async function download(date){
  if(pdfBusy)return;pdfBusy=true;const say=t=>{const s=$$('#log-status');if(s)s.textContent=t};
  try{say('Making the PDF…');
    try{await Promise.all(['400 24px Inter','600 24px Inter','400 40px "Source Serif 4"','600 34px "Source Serif 4"'].map(f=>document.fonts.load(f,'₹A')))}catch{}
    const bytes=Pdf.build(pages(date).map(c=>{const b=atob(c.toDataURL('image/jpeg',.9).split(',')[1]),j=new Uint8Array(b.length);for(let i=0;i<b.length;i++)j[i]=b.charCodeAt(i);return{jpeg:j,w:c.width,h:c.height}}));
    const d=await claude.use('downloads');if(!d)throw Error('Downloads are not available in this view.');
    await d.save({filename:'ooty-expenses-'+(date||'whole-trip')+'.pdf',data:new Blob([bytes],{type:'application/pdf'})});say('PDF saved.');
  }catch(x){say(x.code==='declined'?'Download cancelled.':'Could not save the PDF: '+x.message)}
  finally{pdfBusy=false}
}
Ledger.hooks.push(()=>{if(!qx.contains(document.activeElement)||document.activeElement.tagName!=='INPUT')paint();else label();drawLog()});
for(const ev of ['claims','names'])Store.on(ev,()=>{if(!qx.contains(document.activeElement)||document.activeElement.tagName!=='INPUT')paint();drawLog()});
paint();drawLog();
})();
