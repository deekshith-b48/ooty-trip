/* Shared packing and to-do list: packing/{id} = {text, assignee, done, by, at}. */
const Packing=(()=>{
const root=document.getElementById('packing-root'),IDEAS=['Warm jackets','Power bank','Medicines','Car documents + FASTag','Snacks','Rain jackets','Charging cables','Water bottles'];
const items=()=>[...Store.coll('packing')].map(([id,d])=>({id,...d})).sort((a,b)=>(a.at||0)-(b.at||0));
function seed(){if(!Store.me().owner||state.packSeeded)return;if(Store.coll('packing').size){state.packSeeded=true;save();return}
  checks.forEach((t,i)=>Store.put('packing','seed-c'+i,{text:t,assignee:null,done:!!state['c'+i],by:Store.me().uid,at:Date.now()+i}));state.packSeeded=true;save()}
const groups=L=>{const g=[...new Set(L.map(x=>x.group||'General'))];return [...g.filter(x=>x!=='General'),...g.filter(x=>x==='General')]};
// What is still to pack, ready to send. WhatsApp opens with it filled in; you choose who gets it.
function message(L,names){const left=L.filter(x=>!x.done);
  return 'Winter Escape to Ooty · still to pack'+(left.length?groups(left).map(g=>'\n\n'+g+'\n'+left.filter(x=>(x.group||'General')===g).map(x=>'▫️ '+x.text+(Number.isInteger(x.assignee)?' ('+names[x.assignee]+')':'')).join('\n')).join(''):'\n\nEverything is packed ✅')+(window.WEB?'\n\nLive list: '+location.origin+'/trip':'')}
// One button per friend: opens their own WhatsApp chat with the link filled in. Needs the numbers friends gave when joining.
function friends(L){if(!window.WEB||!Store.me().owner)return '';
  const F=[1,2,3,4].map(t=>Crew.byT(t)).filter(c=>c&&c.phone);if(!F.length)return '';
  return `<p class="muted">Send the packing list to each friend:</p><div class="links">${F.map(c=>{const mine=L.filter(x=>!x.done&&x.assignee===c.t).map(x=>x.text);
    const text='Hi '+c.name+'! Our Ooty packing list: '+location.origin+'/trip#packing'+(mine.length?'\n\nYours to bring: '+mine.join(', '):'')+'\n\nIf it asks for your invite link, join here with this same WhatsApp number: '+location.origin+'/join#k='+window.WEB.join;
    return `<a class="shortlist linkbtn" target="_blank" rel="noreferrer" href="https://wa.me/${String(c.phone).replace(/\D/g,'')}?text=${encodeURIComponent(text)}">💬&nbsp;Send to ${esc2(c.name)}</a>`}).join('')}</div>`}
function draw(){const L=items(),done=L.filter(x=>x.done).length,names=Crew.names();
  root.innerHTML=`<small>BEFORE THE KEYS TURN</small><h2>Pack and prep, together.</h2><div class="row"><div class="grow bar" role="progressbar" aria-valuemin="0" aria-valuemax="${L.length}" aria-valuenow="${done}" aria-label="Checklist progress"><i style="width:${L.length?done/L.length*100:0}%"></i></div><b>${done}/${L.length}</b></div>
  <div class="links"><a class="shortlist linkbtn" target="_blank" rel="noreferrer" href="https://wa.me/?text=${encodeURIComponent(message(L,names))}">💬&nbsp;Send list on WhatsApp</a></div>${friends(L)}
  <div class="quick" role="group" aria-label="Suggestions">${IDEAS.map(i=>`<button type="button" data-idea="${esc2(i)}">+ ${esc2(i)}</button>`).join('')}</div>
  <form id="pack-form" class="row"><label class="grow">New item<input id="pack-text" maxlength="120" required placeholder="e.g. Torch"></label><label>List<select id="pack-group">${[...new Set([...groups(L),'General'])].map(g=>`<option>${esc2(g)}</option>`).join('')}</select></label><label>Who<select id="pack-who"><option value="">Anyone</option>${names.map((n,t)=>`<option value="${t}">${esc2(n)}</option>`).join('')}</select></label><button type="submit">Add</button></form>
  <div id="pack-list">${groups(L).map(g=>`<h3 style="margin:18px 0 4px">${esc2(g)} <small>${L.filter(x=>(x.group||'General')===g&&x.done).length}/${L.filter(x=>(x.group||'General')===g).length}</small></h3>${L.filter(x=>(x.group||'General')===g).map(x=>`<div class="pack ${x.done?'done':''}"><input type="checkbox" id="pk-${esc2(x.id)}" data-pack="${esc2(x.id)}" ${x.done?'checked':''}><label for="pk-${esc2(x.id)}" class="grow t" style="color:inherit"><span class="t">${esc2(x.text)}</span></label>${Number.isInteger(x.assignee)?Crew.av(x.assignee)+'<small>'+esc2(names[x.assignee]||'')+'</small>':''}${(x.by===Store.me().uid||Store.me().owner)?`<button type="button" class="shortlist" data-packdel="${esc2(x.id)}" aria-label="Remove ${esc2(x.text)}">✕</button>`:''}</div>`).join('')}`).join('')||'<p>Nothing here yet.</p>'}</div>`}
async function add(text,who,group){await Store.put('packing',crypto.randomUUID(),{group:group&&group!=='General'?group.slice(0,40):null,text:text.trim().slice(0,120),assignee:who===''||who==null?null:+who,done:false,by:Store.me().uid,at:Date.now()})}
root.addEventListener('submit',async e=>{e.preventDefault();const t=document.getElementById('pack-text').value;if(!t.trim())return;try{await add(t,document.getElementById('pack-who').value,document.getElementById('pack-group').value)}catch(err){alert2(err)}});
root.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;try{if(b.dataset.idea)await add(b.dataset.idea,'');if(b.dataset.packdel)await Store.del('packing',b.dataset.packdel)}catch(err){alert2(err)}});
root.addEventListener('change',async e=>{const c=e.target.closest('[data-pack]');if(!c)return;try{await Store.merge('packing',c.dataset.pack,{done:c.checked})}catch(err){c.checked=!c.checked;alert2(err)}});
const alert2=err=>root.insertAdjacentHTML('afterbegin','<p role="alert" class="chip warn">'+esc2(err.message||err)+'</p>');
Store.on('packing',()=>{if(!root.contains(document.activeElement)||document.activeElement.type==='checkbox')draw();seed()});Store.on('names',draw);draw();seed();
return {draw,progress:()=>({done:items().filter(x=>x.done).length,total:items().length})}
})();
