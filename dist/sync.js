/* Sync layer: owner-only claude.ai artifact database. Replaces localStorage for all trip data.
   Docs: entries/{id} {e,rev,deleted,deletedAt,updatedAt} · meta/plan {fields} · meta/names {names,rev} · history/{id} */
const Store=(()=>{
const ev={},TIMEOUT=20000;let db=null,me={uid:null,owner:false},online=navigator.onLine,failed=null,pending=0,planExists=false,flushing=false,timer=null,pend={},plan={},names=null,namesRev=0;
const docs=new Map(),history=[],clone=x=>JSON.parse(JSON.stringify(x));
let planner=null;
const DEF=['Traveller 1','Traveller 2','Traveller 3','Traveller 4','Traveller 5'];
// A joined traveller's chosen name wins for their seat (earliest claim if two raced for it).
function seatNames(){const c=[...colls.claims.values()].filter(c=>typeof c.name==='string'&&c.name.trim()&&Number.isInteger(c.t)&&c.t>=0&&c.t<5).sort((a,b)=>(b.at||0)-(a.at||0));if(!c.length)return names;const L=(names||DEF).slice();for(const x of c)L[x.t]=x.name.trim().slice(0,60);return L}
const changed=c=>{emit(c);if(c==='claims')emit('names')};
async function setPlanner(){if(!me.owner||planner===me.uid)return;await track(()=>db.doc('meta/planner').set({uid:me.uid}));planner=me.uid;emit('claims')}
const on=(n,f)=>(ev[n]=ev[n]||[]).push(f),emit=(n,a)=>(ev[n]||[]).forEach(f=>{try{f(a)}catch(e){console.error(e)}});
function status(){return !online?'offline':failed?'failed':pending||Object.keys(pend).length||flushing?'saving':'saved'}
const notify=()=>emit('status',{state:status(),error:failed});
addEventListener('online',()=>{online=true;notify();flushPlan()});addEventListener('offline',()=>{online=false;notify()});
async function track(fn){pending++;notify();let to;try{const r=await Promise.race([fn(),new Promise((_,j)=>to=setTimeout(()=>j(Error('The database did not answer. The change may not have been saved; check your connection and review it before repeating.')),TIMEOUT))]);failed=null;return r}catch(e){failed=e.message||String(e);throw e}finally{clearTimeout(to);pending--;notify()}}
function expired(e){emit('expired',e)}
function listen(q,next){return new Promise(res=>{let done=false;const fin=()=>{if(!done){done=true;res()}},t=setTimeout(fin,10000);q.onSnapshot(s=>{next(s);if(!s.metadata.fromCache){clearTimeout(t);fin()}},e=>{clearTimeout(t);if(e.code==='revoked'||e.code==='not_granted')expired(e);else{failed=e.message;notify()}fin()})})}
const active=()=>[...docs.values()].filter(d=>!d.deleted).map(d=>d.e);
async function init(){
  const [user,d]=await Promise.all([claude.use('user'),claude.use('db')]);
  if(!d)throw {code:'signed_out'};
  if(!user)throw {code:'not_owner'};
  me.owner=await user.isOwner();me.uid=await user.id();
  if(!me.owner&&await user.can('data.write')!==true)throw {code:'not_owner'};
  db=d;
  await Promise.all([
    listen(db.collection('entries'),s=>{docs.clear();s.docs.forEach(x=>docs.set(x.id,x.data()));emit('entries')}),
    listen(db.doc('meta/plan'),s=>{planExists=s.exists;const f=(s.data()||{}).fields||{},ch=[];for(const k of Object.keys(f))if(!(k in pend)&&JSON.stringify(f[k])!==JSON.stringify(plan[k])){plan[k]=clone(f[k]);ch.push(k)}if(ch.length)emit('plan',ch)}),
    listen(db.doc('meta/names'),s=>{const x=s.data();if(x){names=x.names;namesRev=x.rev||0;emit('names')}}),
    ...COLLS.map(c=>listen(db.collection(c),s=>{const m=new Map();s.docs.forEach(x=>m.set(x.id,x.data()));colls[c]=m;changed(c)})),
    listen(db.doc('meta/planner'),s=>{planner=s.data()?.uid||null;emit('claims')}),
    listen(db.collection('history').orderBy('at','desc').limit(100),s=>{history.length=0;s.docs.forEach(x=>history.push(x.data()));emit('history')})
  ]);
  notify();
}
async function log(action,summary,id){try{await db.collection('history').doc(Date.now().toString(36)+Math.random().toString(36).slice(2,6)).set({at:new Date().toISOString(),action,summary:String(summary).slice(0,300),id:id||null,by:me.uid})}catch{}}
function conflict(id){return Error('This record was changed on another device. The latest version is now shown; repeat your change if it is still needed. (record '+id+')')}
async function applyOps(ops,summary){
  if(ops.some(o=>o.type==='purge')&&!me.owner)throw Error('Only the owner can delete permanently.');
  return track(async()=>{
    for(const op of ops){
      const id=op.id||op.entry.id,ref=db.collection('entries').doc(id),cur=await ref.get(),d=cur.exists?cur.data():null,known=docs.get(id);
      if((d?d.rev||0:0)!==(op.baseRev!==undefined?op.baseRev:known?known.rev||0:0))throw conflict(id);
      const rev=(d?.rev||0)+1,now=Date.now();
      if(op.type==='put')await ref.set({e:op.entry,rev,deleted:false,deletedAt:null,updatedAt:now});
      else if(op.type==='trash'){if(!d)throw conflict(id);await ref.set({...d,rev,deleted:true,deletedAt:now,updatedAt:now})}
      else if(op.type==='restore'){if(!d)throw conflict(id);await ref.set({...d,rev,deleted:false,deletedAt:null,updatedAt:now})}
      else if(op.type==='purge'){if(!d||!d.deleted)throw Error('Only items in Recently deleted can be permanently removed.');await ref.delete()}
      if(op.type==='purge')docs.delete(id);else docs.set(id,{e:op.entry||d.e,rev,deleted:op.type==='trash',deletedAt:op.type==='trash'?now:null,updatedAt:now})
    }
    await log(ops[0].type,summary,ops.length===1?(ops[0].id||ops[0].entry.id):null);emit('entries')
  });
}
async function setNames(list){if(!me.owner)throw Error('Only the owner can change traveller names.');return track(async()=>{const ref=db.doc('meta/names'),cur=await ref.get(),rev=cur.exists?cur.data().rev||0:0;if(rev!==namesRev)throw Error('Names were changed on another device; reloaded. Repeat your change if needed.');await ref.set({names:list,rev:rev+1});names=list;namesRev=rev+1;await log('names','Traveller names updated');emit('names')})}
function setPlan(state){if(!me.owner)return;for(const k of Object.keys(state))if(JSON.stringify(state[k])!==JSON.stringify(plan[k])){plan[k]=clone(state[k]);pend[k]=clone(state[k])}clearTimeout(timer);if(Object.keys(pend).length)timer=setTimeout(flushPlan,700);notify()}
async function flushPlan(){
  if(!Object.keys(pend).length&&!flushing){failed=null;notify();return}if(flushing||!db)return;flushing=true;const batch=pend;pend={};
  try{await track(async()=>{const ref=db.doc('meta/plan');if(planExists)await ref.update({fields:batch});else{await ref.set({fields:{...plan,...batch}});planExists=true}})}
  catch{pend={...batch,...pend}}finally{flushing=false;notify()}
  if(Object.keys(pend).length&&online&&!failed)timer=setTimeout(flushPlan,700)
}
const COLLS=['claims','votes','packing','board','spots','requests'],colls=Object.fromEntries(COLLS.map(c=>[c,new Map()]));
const need=()=>{if(!db)throw Error('Not connected.')};
const put=(c,id,data)=>{need();return track(async()=>{await db.collection(c).doc(id).set(data);colls[c].set(id,data);changed(c)})};
const merge=(c,id,data)=>{need();return track(async()=>{const r=db.collection(c).doc(id);if((await r.get()).exists)await r.update(data);else await r.set(data);emit(c)})};
const del=(c,id)=>{need();return track(async()=>{await db.collection(c).doc(id).delete();colls[c].delete(id);changed(c)})};
const ready=init();
return {ready,on,put,merge,del,coll:c=>colls[c],me:()=>me,status,notify,flushPlan,applyOps,setNames,setPlan,log,
  entries:active,rev:id=>docs.get(id)?.rev||0,names:seatNames,planner:()=>planner,setPlanner,plan:()=>clone(plan),history:()=>history.slice(),
  trash:()=>[...docs.entries()].filter(([,d])=>d.deleted).map(([id,d])=>({id,entry:d.e,deletedAt:d.deletedAt})),
  isEmpty:()=>!docs.size&&!names&&!Object.keys(plan).length,
  snapshot:()=>({entries:active(),trash:[...docs.values()].filter(d=>d.deleted).map(d=>({entry:d.e,deletedAt:d.deletedAt})),names,plan:clone(plan)})};
})();
