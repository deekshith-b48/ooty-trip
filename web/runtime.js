/* Web version of the small runtime the app was written for: database, user and downloads, backed by /api. */
(()=>{
const friend=window.WEB?.friend; // a read-only copy: it reads a filtered view and never writes
let docs=null,last='',loading=null,sent=0,applied=0;const subs=new Set();
const snap=(id,v)=>({id,exists:v!==undefined,data:()=>v===undefined?undefined:JSON.parse(JSON.stringify(v)),metadata:{fromCache:false,hasPendingWrites:false}});
async function call(url,body){
  const r=await fetch(url,body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'});
  if(r.status===401){location.reload();throw {code:'revoked',message:'Signed out.'}}
  const j=await r.json().catch(()=>({}));if(!r.ok)throw {code:'invalid_argument',message:j.error||'The server did not accept that.'};return j}
// A slow poll must not overwrite the answer to a newer write.
function take(j,n){if(n<applied)return;applied=n;const s=JSON.stringify([j.docs,j.money]);docs=j.docs;if(friend)window.WEB.money=j.money;if(s!==last){last=s;subs.forEach(f=>f());if(friend)dispatchEvent(new Event('web-data'))}}
const load=()=>{const n=++sent;return loading||(loading=call(friend?'/api/shared':'/api/db').then(j=>take(j,n)).finally(()=>loading=null))};
const write=(type,path,value)=>{if(friend)return Promise.reject({code:'invalid_argument',message:'View only. Ask the planner for a change.'});const n=++sent;return call('/api/db',{type,path,value}).then(j=>take(j,n))};
const rows=p=>Object.entries(docs).filter(([k])=>k.startsWith(p+'/')).map(([k,v])=>[k.slice(p.length+1),v]);
const watch=(read,next,fail)=>{const f=()=>next(read());subs.add(f);(docs?Promise.resolve():load()).then(f,fail||(()=>{}));return()=>subs.delete(f)};
function query(p,o={}){const read=()=>{let r=rows(p);if(o.f)r.sort((a,b)=>String(a[1][o.f]).localeCompare(String(b[1][o.f]))*(o.dir==='desc'?-1:1));if(o.n)r=r.slice(0,o.n);const d=r.map(([i,v])=>snap(i,v));return {docs:d,size:d.length,empty:!d.length,metadata:{fromCache:false}}};
  const q={where:()=>q,orderBy:(f,dir)=>query(p,{...o,f,dir}),limit:n=>query(p,{...o,n}),get:async()=>{await load();return read()},onSnapshot:(n,e)=>watch(read,n,e)};return q}
const db={
  doc:p=>({id:p.split('/').pop(),path:p,get:async()=>{await load();return snap(p.split('/').pop(),docs[p])},set:v=>write('set',p,v),update:v=>write('update',p,v),delete:()=>write('delete',p),onSnapshot:(n,e)=>watch(()=>snap(p.split('/').pop(),docs[p]),n,e)}),
  collection:p=>Object.assign(query(p),{doc:id=>db.doc(p+'/'+id)})};
const downloads={save:async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(data instanceof Blob?data:new Blob([data]));a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);return {status:'saved'}}};
window.claude={use:async n=>n==='db'?db:n==='user'?{isOwner:async()=>!friend,id:async()=>friend||'owner',can:async()=>true}:n==='downloads'?downloads:null};
if(friend)window.WEB.reload=load;
// Phone and computer stay in step on opening. The timer is slow because the free storage plan counts every read.
const sync=()=>{if(!document.hidden&&docs)load().catch(()=>{})};setInterval(sync,300000);document.addEventListener('visibilitychange',sync);
document.addEventListener('click',async e=>{if(e.target.id==='web-out'){await call('/api/logout',{});location.reload()}});
})();
