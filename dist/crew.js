/* Crew view: invited friends take one of five seats with a first name and optional photo; seat 1 is the planner's. */
const CrewView=(()=>{
const root=document.getElementById('crew-root'),LINK=window.WEB?location.origin+'/join#k='+window.WEB.join:'https://claude.ai/artifact/NZdrtG3EQuNzvCSMTFkGKn';
const INVITE='Join our Winter Escape to Ooty (Fri 25 – Sun 27 Dec). Open '+LINK+(window.WEB?' and add your photo and WhatsApp number to see the plan.':' , sign in to Claude, then tap Join.');
let edit=false,draft=null,error='';
// Seats friends may take are 1–4; seat 0 is kept for the planner (the owner).
const seatFor=()=>(Store.me().owner?[0,1,2,3,4]:[1,2,3,4]).find(t=>!Crew.byT(t));
const fresh=c=>({name:c?.name||'',photo:c?.photo||'',role:c?.role||'',note:c?.note||'',emoji:c?.emoji||''});
// Square 128px JPEG, a few KB: small enough to live in the traveller's own record.
function shrink(file){return new Promise((res,rej)=>{if(!file.type.startsWith('image/'))return rej(Error('Choose a photo file.'));const r=new FileReader();r.onerror=()=>rej(Error('Could not read that photo.'));r.onload=()=>{const im=new Image();im.onerror=()=>rej(Error('That file is not a photo this browser can open. Try a JPG or PNG.'));im.onload=()=>{const s=Math.min(im.width,im.height),c=document.createElement('canvas');c.width=c.height=128;c.getContext('2d').drawImage(im,(im.width-s)/2,(im.height-s)/2,s,s,0,0,128,128);let u=c.toDataURL('image/jpeg',.75);if(u.length>16000)u=c.toDataURL('image/jpeg',.5);res(u)};im.src=r.result};r.readAsDataURL(file)})}
const photoPick=()=>`<div class="photopick">${Crew.safePhoto(draft.photo)?`<img src="${draft.photo}" alt="Your chosen photo">`:'<span aria-hidden="true">＋</span>'}<label>${draft.photo?'Change photo':'Add your photo (optional)'}<input type="file" id="me-photo" accept="image/*"></label>${draft.photo?'<button type="button" class="shortlist" id="me-nophoto">Remove</button>':''}</div>`;
const nameField=()=>`<label>First name<input id="me-name" maxlength="24" autocomplete="given-name" value="${esc2(draft.name)}" placeholder="What friends call you"></label>`;
const err=()=>error?`<p role="alert" class="chip warn">${esc2(error)}</p>`:'';
function joinCard(t){const own=Store.me().owner;
  if(t===undefined)return '<section class="card join"><h2>All five seats are taken.</h2><p class="muted">You can still follow the plan. Ask the planner if a seat should be freed.</p></section>';
  draft=draft||fresh();
  return `<section class="card join"><small>${own?'PLANNER':'YOU’RE INVITED'}</small><h2>${own?'Set up your planner card':'Join the trip'}</h2><p class="muted">First name and a photo only. No phone, email or address.</p>${photoPick()}${nameField()}${err()}<button type="button" id="me-join">${own?'Save my planner card':'Take seat '+(t+1)+' of 5'}</button></section>`}
function editCard(me){draft=draft||fresh(me);
  return `<section class="card join"><h3>My card</h3>${photoPick()}<div class="fields">${nameField()}<label>Role<select id="me-role"><option value="">No role</option>${Crew.ROLES.map(r=>`<option ${r===draft.role?'selected':''}>${r}</option>`).join('')}</select></label></div><label>Note for the group (food preference, what you can bring)<input id="me-note" maxlength="200" value="${esc2(draft.note)}"></label>${err()}<div class="links"><button type="button" id="me-save">Save</button>${me.name?'<button type="button" class="shortlist" id="me-cancel">Cancel</button>':''}</div><p class="muted">Seen by everyone invited to this planner. No ID numbers, phone numbers or addresses.</p></section>`}
function seat(t){const names=Crew.names(),c=Crew.byT(t),mine=Crew.meIdx()===t,planner=t===0||Crew.isPlanner(t),owner=Store.me().owner;
  if(!c)return `<article class="seat open"><span class="seatno">${t+1}</span>${Crew.av(t,'xl')}<h3>${t===0?'Planner':'Open seat'}</h3><p class="muted">${t===0?'Kept for the organiser':'Waiting for a friend'}</p></article>`;
  return `<article class="seat${mine?' mine':''}"><span class="seatno">${t+1}</span>${Crew.av(t,'xl')}<h3>${esc2(names[t])}</h3><div>${planner?'<span class="chip warn">Trip planner</span>':''}${c.role?`<span class="chip">${esc2(c.role)}</span>`:''}${mine?'<span class="chip good">You</span>':''}</div>${c.note?`<p class="muted">${esc2(c.note)}</p>`:''}${owner&&/^\+[1-9]\d{7,14}$/.test(c.phone)?`<a class="shortlist linkbtn" target="_blank" rel="noreferrer" href="https://wa.me/${c.phone.slice(1)}" aria-label="WhatsApp ${esc2(names[t])}">WhatsApp ↗</a><p class="muted"><small>${c.phone}</small></p>`:''}${mine?'<button type="button" class="shortlist" id="me-edit">Edit my card</button>':owner?`<button type="button" class="shortlist" data-free="${t}">Free this seat</button>`:''}</article>`}
const BRIEF=[['cal','When','Fri 25 – Sun 27 Dec'],['car','Start','Friday, about 03:00'],['bed','Stay','Livora, Mettupalayam · Fri and Sat'],['bag','Bring','Warm layers, rain jacket, your medicines'],['coin','Money','Log what you pay; the app splits it'],['call','Safety','Swap drivers often · 112 and 108']];
const ICON={cal:'<path d="M4 6h16v14H4zM4 10h16M8 3v5M16 3v5"/>',car:'<path d="M3 16v-4l2-5h14l2 5v4H3zM6 16v3M18 16v3M7 12h.01M17 12h.01"/>',bed:'<path d="M3 19V6M3 15h18v4M3 11h13a5 5 0 0 1 5 4"/>',bag:'<path d="M5 9h14l-1 12H6zM9 9V7a3 3 0 0 1 6 0v2"/>',coin:'<path d="M7 5h10M7 9h10M15 5c0 6-4 7-8 7l7 8"/>',call:'<path d="M5 4h4l2 5-3 2a12 12 0 0 0 5 5l2-3 5 2v4C11 20 4 13 5 4z"/>'};
function draw(force){
  if(!force&&root.contains(document.activeElement)&&/INPUT|SELECT/.test(document.activeElement.tagName))return;
  const me=Crew.mine(),mi=Crew.meIdx(),owner=Store.me().owner,names=Crew.names(),joined=[0,1,2,3,4].filter(t=>Crew.byT(t)).length;
  if(me&&!me.name)edit=true;
  const top=mi===null?joinCard(seatFor()):edit?editCard(me):'';
  const invite=owner?`<section class="card invite"><small>PLANNER ONLY</small><h3>Invite your four friends</h3>${window.WEB?'<ol class="steps"><li><b>Send</b> the one link below to your four friends.</li><li><b>They</b> add a first name, photo and WhatsApp number.</li><li><b>You</b> see their cards here. They get a read-only copy of this app, where they can ask you to add a place: they cannot open or change the planner.</li></ol><p><a href="/trip" target="_blank" rel="noreferrer">See what your friends see ↗</a></p>':'<ol class="steps"><li><b>Share menu</b> on this page: add each friend’s email and choose <b>Editor</b>. Without it they can’t save anything.</li><li><b>Send</b> them the one link below.</li><li><b>They</b> sign in to Claude, open it and tap Join.</li></ol>'}<code class="linkbox">${LINK}</code><button type="button" id="copy-invite">Copy invite message</button><p class="muted">${window.WEB?'Anyone with this link can take a free seat, so send it only to the four.':'Editors can also change the page itself, so invite only the four you trust.'}</p></section>`:'';
  const drivers=days.map((d,i)=>{const v=state['drv'+i];return `<div class="leg"><small>${DAYSHORT[i]}</small><p>${d[1]}</p>${owner?`<select data-drv="${i}" aria-label="Driver for ${esc2(DAYSHORT[i])}"><option value="">Driver not set</option>${names.map((n,t)=>`<option value="${t}" ${String(v)===String(t)?'selected':''}>${esc2(n)}</option>`).join('')}</select>`:(v!==undefined&&v!==''?Crew.who(+v):'<span class="muted">Driver not set</span>')}</div>`}).join('');
  root.innerHTML=`${top}<section class="card"><div class="row"><div class="grow"><small>THE CREW</small><h2>Five people, one car.</h2></div><strong class="count5">${joined}<span>/5 joined</span></strong></div><div class="seatbar" role="img" aria-label="${joined} of 5 seats taken">${[0,1,2,3,4].map(t=>`<i class="${Crew.byT(t)?'on':''}"></i>`).join('')}</div><div class="seats">${[0,1,2,3,4].map(seat).join('')}</div></section>${invite}
  <section class="card"><h3>Trip in brief</h3><div class="brief">${BRIEF.map(([i,k,v])=>`<div><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[i]}</svg><small>${k}</small><p>${v}</p></div>`).join('')}</div></section>
  <section class="card"><h3>Who drives each leg</h3><p class="muted">${owner?'You set this; everyone sees it.':'Set by the planner.'}</p><div class="legs">${drivers}</div></section>`;
}
async function saveCard(t){
  const name=draft.name.trim().slice(0,24);
  if(!name)throw Error('Add your first name.');
  if(Crew.names().some((n,i)=>i!==t&&n.trim().toLowerCase()===name.toLowerCase()))throw Error('Someone already uses that name. Add an initial.');
  const me=Crew.mine();
  await Store.put('claims',Store.me().uid,{t,name,photo:Crew.safePhoto(draft.photo),emoji:draft.emoji,role:draft.role,note:draft.note.trim().slice(0,200),at:me?.at||Date.now()});
  await Store.setPlanner();
  edit=false;draft=null;
}
root.addEventListener('input',e=>{const k={'me-name':'name','me-note':'note','me-role':'role'}[e.target.id];if(k&&draft)draft[k]=e.target.value});
root.addEventListener('change',async e=>{
  if(e.target.id==='me-photo'&&e.target.files[0]){try{draft.photo=await shrink(e.target.files[0]);error=''}catch(x){error=x.message}draw(true);return}
  const s=e.target.closest('[data-drv]');if(s){state['drv'+s.dataset.drv]=s.value;save();draw(true)}});
root.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;error='';try{
  if(b.id==='me-join'){const t=seatFor();if(t===undefined)throw Error('All five seats are taken.');await saveCard(t)}
  else if(b.id==='me-save')await saveCard(Crew.meIdx());
  else if(b.id==='me-edit'){edit=true;draft=null}
  else if(b.id==='me-cancel'){edit=false;draft=null}
  else if(b.id==='me-nophoto')draft.photo='';
  else if(b.id==='copy-invite'){try{await navigator.clipboard.writeText(INVITE);b.textContent='Copied'}catch{b.insertAdjacentHTML('afterend',`<textarea readonly rows="3" aria-label="Invite message">${esc2(INVITE)}</textarea>`);b.nextElementSibling.select()}return}
  else if(b.dataset.free!==undefined){const c=Crew.byT(+b.dataset.free);if(!c||!await ask('Free this seat? Their card is removed. Expenses stay with seat '+(c.t+1)+'.','Free seat'))return;await Store.del('claims',c.uid)}
  else return;
  draw(true);document.querySelector('#crew-root .join input')?.focus()
}catch(x){error=x.message;draw(true)}});
for(const ev of ['claims','names','plan'])Store.on(ev,()=>draw());draw(true);
// A friend who has not joined yet lands straight on the join card.
if(!Store.me().owner&&!Crew.mine())setTimeout(()=>show('crew'));
return {draw}
})();
(()=>{const p=document.getElementById('entry-payer');if(!p)return;p.addEventListener('change',()=>p.dataset.touched='1');const sync=()=>{const i=Crew.meIdx();if(i!==null&&!p.dataset.touched&&document.getElementById('entry-heading').textContent==='Add a record')p.value=String(i)};Store.on('claims',sync);Ledger.hooks.push(sync);sync()})();
