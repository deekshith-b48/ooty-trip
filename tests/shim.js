/* Test double for the claude.ai runtime: in-memory-persisted db (localStorage), user, downloads. Used only by tests/harness. */
(()=>{const K='__shim_db__',load=()=>{try{return JSON.parse(localStorage.getItem(K))||{}}catch{return{}}},save=d=>localStorage.setItem(K,JSON.stringify(d));
const qp=new URLSearchParams(location.search),mode=qp.get('as')||'owner',UID=qp.get('uid')||(mode==='owner'?'u_owner':'u_friend');const deny=p=>{if(mode!=='owner'&&p.startsWith('meta/'))throw {code:'invalid_argument',message:'rules'}};
const subs=[];const notifyAll=()=>subs.forEach(f=>f());
const snapOf=(id,v)=>({id,exists:v!==undefined,data:()=>v===undefined?undefined:JSON.parse(JSON.stringify(v)),metadata:{fromCache:false,hasPendingWrites:false}});
const colOf=p=>{const d=load();return Object.entries(d).filter(([k])=>k.startsWith(p+'/')&&!k.slice(p.length+1).includes('/')).map(([k,v])=>[k.slice(p.length+1),v])};
function query(p,o={}){const q={where:()=>q,orderBy:(f,dir)=>query(p,{f,dir}),limit:n=>query(p,{...o,n}),
 snap(){let rows=colOf(p);if(o.f)rows.sort((a,b)=>String(a[1][o.f]).localeCompare(String(b[1][o.f]))*(o.dir==='desc'?-1:1));if(o.n)rows=rows.slice(0,o.n);const docs=rows.map(([i,v])=>snapOf(i,v));return {docs,size:docs.length,empty:!docs.length,metadata:{fromCache:false}}},
 get:async()=>q.snap(),onSnapshot(n){const f=()=>n(q.snap());subs.push(f);setTimeout(f,0);return()=>{}}};return q}
const db={doc:p=>({id:p.split('/').pop(),path:p,get:async()=>snapOf(p.split('/').pop(),load()[p]),set:async v=>{deny(p);const d=load();d[p]=JSON.parse(JSON.stringify(v));save(d);notifyAll()},update:async v=>{deny(p);const d=load();if(!d[p])throw {code:'invalid_argument'};const m=(a,b)=>{for(const k in b)a[k]=b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])?m(a[k]||{},b[k]):b[k];return a};d[p]=m(d[p],JSON.parse(JSON.stringify(v)));save(d);notifyAll()},delete:async()=>{deny(p);const d=load();delete d[p];save(d);notifyAll()},onSnapshot(n){const f=()=>n(snapOf(p.split('/').pop(),load()[p]));subs.push(f);setTimeout(f,0);return()=>{}}}),
 collection:p=>Object.assign(query(p),{doc:id=>db.doc(p+'/'+id)})};
window.__saved=[];
window.claude={use:async n=>n==='db'?(mode==='signedout'?null:db):n==='user'?{isOwner:async()=>mode==='owner',id:async()=>UID,can:async()=>mode==='owner'||mode==='friend'}:n==='sample'?Object.assign(async(p,o)=>{window.__asked={p,o};return{text:'Here: {"summary":"<img src=x onerror=alert(1)> Wet afternoon","places":[{"name":"Ooty","now":"14 C, cloud","trip":"showers Friday"}],"warnings":["Fog on the ghat road"]}',sources:[{url:'https://example.org/wx',title:'Example forecast'},{url:'javascript:alert(1)',title:'bad'}]}},{limits:async()=>({webSearch:true})}):n==='downloads'?{save:async r=>{window.__saved.push(r);return{status:'saved'}}}:null};
window.__shim={dump:load,reset:()=>localStorage.removeItem(K),db,notifyAll};
})();
