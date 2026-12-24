/* The whole web backend as one pure function, so tests and the local server use the same code as Vercel.
   Everything stored is AES-256-GCM encrypted before it reaches the blob store. */
const crypto=require('crypto'),fs=require('fs'),path=require('path'),assemble=require('../build.cjs'),view=require('./view.js');
const DAYS=14,FRIEND_DAYS=30,MAX=300000;
const page=f=>fs.readFileSync(path.join(__dirname,'..','web',f),'utf8');
let appHtml=null;

const eq=(a,b)=>{const x=Buffer.from(String(a)),y=Buffer.from(String(b));return x.length===y.length&&crypto.timingSafeEqual(x,y)};
function seal(obj,key,name){const iv=crypto.randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',key,iv);c.setAAD(Buffer.from(name));const body=Buffer.concat([c.update(JSON.stringify(obj),'utf8'),c.final()]);return Buffer.concat([iv,c.getAuthTag(),body])}
function open(buf,key,name){const d=crypto.createDecipheriv('aes-256-gcm',key,buf.subarray(0,12));d.setAAD(Buffer.from(name));d.setAuthTag(buf.subarray(12,28));return JSON.parse(Buffer.concat([d.update(buf.subarray(28)),d.final()]).toString('utf8'))}
const hashPass=(pass,salt=crypto.randomBytes(16))=>salt.toString('hex')+':'+crypto.scryptSync(String(pass),salt,32).toString('hex');
const passOk=(pass,stored)=>{const [salt]=stored.split(':');return eq(hashPass(pass,Buffer.from(salt,'hex')),stored)};
// The passphrase hash is part of the signature, so changing the passphrase signs every device out.
const sign=(exp,env)=>crypto.createHmac('sha256',env.SESSION_SECRET).update(exp+'|'+env.PASS_HASH).digest('base64url');
function authed(headers,env){const m=/(?:^|;\s*)__Host-s=(\d+)\.([\w-]+)/.exec(headers.cookie||'');return !!m&&+m[1]>Date.now()&&eq(m[2],sign(m[1],env))}

// A friend's session is tied to their card and to the invite link: freeing the seat or changing the link ends it.
const signFriend=(exp,id,env)=>crypto.createHmac('sha256',env.SESSION_SECRET).update('friend|'+exp+'|'+id+'|'+env.JOIN_TOKEN).digest('base64url');
function friendId(headers,env){const m=/(?:^|;\s*)__Host-f=(\d+)\.([\w-]+)\.([\w-]+)/.exec(headers.cookie||'');return m&&+m[1]>Date.now()&&eq(m[3],signFriend(m[1],m[2],env))?m[2]:null}
function friendCookie(id,env){const exp=String(Date.now()+FRIEND_DAYS*864e5);return {'set-cookie':`__Host-f=${exp}.${id}.${signFriend(exp,id,env)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${FRIEND_DAYS*86400}`}}
const stayOf=env=>String(env.STAY_ADDRESS||'Livora, Mettupalayam').replace(/[^\w ,.\-\/]/g,'').trim();
function appPage(env,cfg){
  appHtml=appHtml||assemble({web:true});
  const tag='<script>window.WEB='+JSON.stringify(cfg).replace(/</g,'\\u003c')+'</script>';
  return appHtml.replaceAll('{{STAY}}',()=>stayOf(env)).replace('<!--WEB-->',()=>tag);
}
// Who may open the friends' copy: a friend whose card still exists, or the planner previewing it.
async function viewer(headers,env,store){
  const owner=authed(headers,env),id=owner?'owner':friendId(headers,env);if(!id)return null;
  const {docs}=(await trip(store,env)).obj,card=docs['claims/'+id];
  return owner||card?{id,seat:owner?0:card.t,docs}:null;
}

async function update(store,env,name,init,fn){
  const key=Buffer.from(env.DATA_KEY,'base64');
  for(let i=0;i<6;i++){
    const cur=await store.read(name),obj=cur?open(cur.buf,key,name):init(),out=fn(obj);
    if(out===false&&cur)return {obj,out};
    if(await store.write(name,seal(obj,key,name),cur&&cur.etag))return {obj,out};
  }
  throw Error('Busy. Try again.');
}
const fresh=()=>({docs:JSON.parse(fs.readFileSync(path.join(__dirname,'..','seeds','web-start.json'),'utf8'))});
const trip=(store,env,fn=()=>false)=>update(store,env,'trip.enc',fresh,fn);

const PATH=/^(entries|history|board|packing|spots|votes|claims|meta|requests)\/[\w-]{1,80}$/,BAD=['__proto__','constructor','prototype'];
const plain=v=>v&&typeof v==='object'&&!Array.isArray(v);
const merge=(a,b)=>{for(const k of Object.keys(b))if(!BAD.includes(k))a[k]=plain(b[k])?merge(plain(a[k])?a[k]:{},b[k]):b[k];return a};
function apply(db,op){
  if(!PATH.test(op.path))throw Error('Bad path');
  if(op.type==='delete'){delete db.docs[op.path];return}
  if(!plain(op.value))throw Error('Bad value');
  if(op.type==='update'){if(!db.docs[op.path])throw Error('Missing record');merge(db.docs[op.path],op.value)}
  else if(op.type==='set')db.docs[op.path]=op.value;
  else throw Error('Bad type');
  const hist=Object.keys(db.docs).filter(k=>k.startsWith('history/')).sort((a,b)=>String(db.docs[a].at).localeCompare(String(db.docs[b].at)));
  for(const k of hist.slice(0,-200))delete db.docs[k];
}

// +91 is assumed for a bare 10-digit Indian mobile number; anything else needs its country code.
function whatsapp(raw){const s=String(raw||'').replace(/[\s()-]/g,'');if(/^[6-9]\d{9}$/.test(s))return '+91'+s;return /^\+[1-9]\d{7,14}$/.test(s)?s:null}
function friend(db,body){
  const name=String(body.name||'').trim().slice(0,24),phone=whatsapp(body.phone),photo=String(body.photo||'');
  if(!name)return 'Add your first name.';
  if(!phone)return 'Enter your WhatsApp number with country code, for example +91 98765 43210.';
  if(photo.length>16000||!/^data:image\/jpeg;base64,[A-Za-z0-9+\/]+=*$/.test(photo))return 'Add your photo.';
  const claims=Object.entries(db.docs).filter(([k])=>k.startsWith('claims/')),mine=claims.find(([,c])=>c.phone===phone);
  const others=claims.filter(c=>c!==mine).map(([,c])=>c);
  if(others.some(c=>String(c.name).trim().toLowerCase()===name.toLowerCase()))return 'Someone already uses that name. Add an initial.';
  const t=mine?mine[1].t:[1,2,3,4].find(n=>!others.some(c=>c.t===n));
  if(t===undefined)return 'All four friend seats are taken. Ask the planner.';
  const key=mine?mine[0]:'claims/friend-'+crypto.randomBytes(6).toString('hex');
  db.docs[key]={emoji:'',role:'',note:'',...(mine?mine[1]:{}),t,name,phone,photo,at:mine?mine[1].at:Date.now()};
  return {id:key.slice('claims/'.length)};
}

// The only thing a friend can write: a request for a place. It becomes a stop when the planner adds it.
function suggest(db,id,body){
  const card=db.docs['claims/'+id];if(!card)return 'signed_out';
  const text=(v,n)=>String(v||'').trim().slice(0,n),name=text(body.name,80);
  const asked=Object.entries(db.docs).filter(([k])=>k.startsWith('requests/')).map(([,r])=>r);
  if(!name)return 'Name the place.';
  if(asked.some(r=>String(r.name).toLowerCase()===name.toLowerCase()))return 'That place has already been asked for.';
  if(asked.filter(r=>r.by===id).length>=5)return 'You have five places waiting. Let the planner answer those first.';
  db.docs['requests/'+crypto.randomBytes(6).toString('hex')]={name,area:text(body.area,80),note:text(body.note,300),day:[0,1,2].includes(body.day)?body.day:null,by:id,t:card.t,at:Date.now()};
  return null;
}

const CSP="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src data: blob:; connect-src 'self' https://api.open-meteo.com; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
const reply=(status,body,extra={})=>({status,body,headers:{'content-type':typeof body==='string'&&body.startsWith('<')?'text/html; charset=utf-8':'application/json; charset=utf-8','cache-control':'no-store','content-security-policy':CSP,'x-content-type-options':'nosniff','referrer-policy':'no-referrer','x-robots-tag':'noindex, nofollow',...extra}});
const json=(status,obj,extra)=>reply(status,JSON.stringify(obj),extra);

async function handle({method,path:p,headers,body},env,store){
  if(!env.DATA_KEY||!env.SESSION_SECRET||!env.PASS_HASH||!env.JOIN_TOKEN)return reply(503,'<!doctype html><meta charset="utf-8"><title>Setup needed</title><p>This planner is not set up yet. Run <code>node tools/setup.cjs</code>.</p>');
  if(method==='GET'){
    if(p==='/join')return reply(200,page('join.html'));
    // The friends' copy is the same app. It holds no trip data until /api/shared accepts their session.
    if(p==='/trip'){const who=await viewer(headers,env,store);return reply(200,who?appPage(env,{friend:who.id}):page('trip.html'))}
    if(p==='/api/shared'){const who=await viewer(headers,env,store);return who?json(200,{docs:view.shared(who.docs,who.id),money:view.money(who.docs,who.seat)}):json(401,{error:'signed_out'})}
    if(p==='/api/db'){if(!authed(headers,env))return json(401,{error:'signed_out'});return json(200,{docs:(await trip(store,env)).obj.docs})}
    if(p!=='/')return json(404,{error:'not_found'});
    if(!authed(headers,env))return reply(200,page('login.html'));
    return reply(200,appPage(env,{join:env.JOIN_TOKEN}));
  }
  if(method!=='POST')return json(405,{error:'method'});
  // Same-origin JSON only: a form on another site cannot send this.
  let host='';try{host=new URL(headers.origin).host}catch{}
  if(host!==headers.host||!/^application\/json/.test(headers['content-type']||''))return json(403,{error:'origin'});
  if(body.length>MAX)return json(413,{error:'too_large'});
  let b;try{b=JSON.parse(body||'{}')}catch{return json(400,{error:'json'})}
  if(!plain(b))return json(400,{error:'json'});

  if(p==='/api/login'){
    // Count the attempt before checking it, so parallel guesses cannot slip past the limit.
    const {out}=await update(store,env,'auth.enc',()=>({fails:0,until:0}),a=>{const now=Date.now();if(a.until>now)return false;a.fails++;a.until=a.fails>=5?now+Math.min(2**(a.fails-5),15)*60000:0;return true});
    if(!out)return json(429,{error:'Too many tries. Wait a few minutes.'});
    if(!passOk(b.pass,env.PASS_HASH))return json(401,{error:'Wrong passphrase.'});
    await update(store,env,'auth.enc',()=>({fails:0,until:0}),a=>{a.fails=0;a.until=0});
    const exp=String(Date.now()+DAYS*864e5);
    return json(200,{ok:true},{'set-cookie':`__Host-s=${exp}.${sign(exp,env)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${DAYS*86400}`});
  }
  if(p==='/api/logout')return json(200,{ok:true},{'set-cookie':'__Host-s=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0'});
  if(p==='/api/join'){
    if(!eq(b.k||'',env.JOIN_TOKEN))return json(403,{error:'This invite link is not valid. Ask the planner for a new one.'});
    let result=null;await trip(store,env,db=>{result=friend(db,b);return typeof result!=='string'});
    if(typeof result==='string')return json(400,{error:result});
    return json(200,{ok:true},friendCookie(result.id,env));
  }
  // A friend who already joined gets back in with their number alone, on any phone or browser.
  if(p==='/api/enter'){
    // Its own counter, so a friend's typos never lock the planner out.
    const {out}=await update(store,env,'enter.enc',()=>({fails:0,until:0}),a=>{const now=Date.now();if(a.until>now)return false;a.fails++;a.until=a.fails>=10?now+Math.min(2**(a.fails-10),15)*60000:0;return true});
    if(!out)return json(429,{error:'Too many tries. Wait a few minutes.'});
    const phone=whatsapp(b.phone),card=phone&&Object.entries((await trip(store,env)).obj.docs).find(([k,c])=>k.startsWith('claims/friend-')&&c.phone===phone);
    if(!card)return json(401,{error:'That number has not joined. Use the number you joined with, or open your invite link.'});
    await update(store,env,'enter.enc',()=>({fails:0,until:0}),a=>{a.fails=0;a.until=0});
    return json(200,{ok:true},friendCookie(card[0].slice('claims/'.length),env));
  }
  if(p==='/api/suggest'){
    const id=friendId(headers,env);if(!id)return json(401,{error:'signed_out'});
    let error=null;await trip(store,env,db=>{error=suggest(db,id,b);return !error});
    return error?json(error==='signed_out'?401:400,{error}):json(200,{ok:true});
  }
  if(p==='/api/db'){
    if(!authed(headers,env))return json(401,{error:'signed_out'});
    try{return json(200,{docs:(await trip(store,env,db=>{apply(db,b);return true})).obj.docs})}
    catch(e){return json(400,{error:e.message})}
  }
  return json(404,{error:'not_found'});
}
module.exports={handle,hashPass,whatsapp};
