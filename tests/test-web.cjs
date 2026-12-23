// Sign-in, encryption at rest, the friend form and its four-seat limit.
const assert=require('assert'),{handle,hashPass,whatsapp}=require('../server/app.js');
const env={DATA_KEY:Buffer.alloc(32,7).toString('base64'),SESSION_SECRET:'s',JOIN_TOKEN:'invite',PASS_HASH:hashPass('a-long-test-passphrase'),STAY_ADDRESS:'1 Secret Lane, Town'};
const files=new Map(),store={async read(n){return files.get(n)||null},async write(n,buf,etag){const cur=files.get(n);if((cur?cur.etag:null)!==(etag||null))return false;files.set(n,{buf,etag:String(Math.random())});return true}};
const call=(method,path,body,cookie,extra={})=>handle({method,path,headers:{host:'x.test',origin:'https://x.test','content-type':'application/json',cookie,...extra},body:body===undefined?'':JSON.stringify(body)},env,store);
const PHOTO='data:image/jpeg;base64,AAAA',join=(name,phone,extra={})=>call('POST','/api/join',{k:'invite',name,phone,photo:PHOTO,...extra});
(async()=>{
  // signed out: no app, no data, no address
  const out=await call('GET','/');assert(out.body.includes('Sign in')&&!out.body.includes('Secret Lane'));
  assert.equal((await call('GET','/api/db')).status,401);
  assert.equal((await call('POST','/api/db',{type:'delete',path:'spots/a'})).status,401);
  assert.equal((await call('POST','/api/login',{pass:'wrong'})).status,401);
  const ok=await call('POST','/api/login',{pass:'a-long-test-passphrase'}),cookie=ok.headers['set-cookie'].split(';')[0];
  assert(/HttpOnly; Secure; SameSite=Lax/.test(ok.headers['set-cookie']));
  const app=await call('GET','/',undefined,cookie);assert(app.body.includes('1 Secret Lane, Town')&&!app.body.includes('{{STAY}}')&&app.body.includes('window.WEB='));
  assert.equal((await call('GET','/api/db',undefined,cookie.slice(0,-2)+'zz')).status,401);
  // cross-site posts are refused
  assert.equal((await call('POST','/api/db',{type:'delete',path:'spots/a'},cookie,{origin:'https://evil.test'})).status,403);
  // data round trip, stored encrypted, prototype keys ignored
  await call('POST','/api/db',{type:'set',path:'board/m1',value:{text:'private-note'}},cookie);
  await call('POST','/api/db',{type:'update',path:'board/m1',value:JSON.parse('{"__proto__":{"polluted":1},"by":"owner"}')},cookie);
  const docs=JSON.parse((await call('GET','/api/db',undefined,cookie)).body).docs;
  assert.equal(docs['board/m1'].by,'owner');assert.equal({}.polluted,undefined);assert(Object.keys(docs).some(k=>k.startsWith('spots/')),'starter plan is loaded');
  assert(!files.get('trip.enc').buf.includes('private-note'));
  assert.equal((await call('POST','/api/db',{type:'set',path:'nope/x',value:{}},cookie)).status,400);
  // friends
  assert.equal(whatsapp('98765 43210'),'+919876543210');assert.equal(whatsapp('12345'),null);
  assert.equal((await join('A','9876543210',{k:'guess'})).status,403);
  assert.equal((await join('A','123')).status,400);
  assert.equal((await join('A','9876543210',{photo:'data:text/html;base64,AAAA'})).status,400);
  for(const [n,p] of [['Asha','9876543210'],['Bala','9876543211'],['Chitra','9876543212'],['Dev','9876543213']])assert.equal((await join(n,p)).status,200);
  assert.equal((await join('Esh','9876543214')).status,400,'only four seats');
  assert.equal((await join('Asha R','9876543210')).status,200,'same number updates its own card');
  assert.equal((await join('Bala','9876543210')).status,400,'name already taken');
  const after=JSON.parse((await call('GET','/api/db',undefined,cookie)).body).docs,claims=Object.entries(after).filter(([k])=>k.startsWith('claims/')).map(([,v])=>v);
  assert.equal(claims.length,4);assert.deepEqual(claims.map(c=>c.t).sort(),[1,2,3,4]);assert(!files.get('trip.enc').buf.includes('9876543210'));
  // a friend's phone gets a view-only trip page and nothing else
  const joined=await join('Asha','9876543210'),friendCookie=joined.headers['set-cookie'].split(';')[0];
  assert(/^__Host-f=/.test(friendCookie)&&/HttpOnly; Secure; SameSite=Lax/.test(joined.headers['set-cookie']));
  const mine=Object.entries(after).find(([k,v])=>k.startsWith('claims/')&&v.name==='Asha R')[1].t;
  await call('POST','/api/db',{type:'set',path:'entries/e1',value:{rev:1,deleted:false,e:{id:'e1',kind:'expense',date:'2026-12-25',category:'Food',description:'Lunch',amount:50000,payer:0,shares:{0:25000,[mine]:25000}}}},cookie);
  await call('POST','/api/db',{type:'set',path:'meta/plan',value:{fields:{budgetNote:'secret-budget'}}},cookie);
  const trip=await call('GET','/api/trip',undefined,friendCookie);assert.equal(trip.status,200);
  for(const hidden of ['9876543210','9876543211','"phone"','secret-budget','private-note','history'])assert(!trip.body.includes(hidden),'friend view leaks '+hidden);
  const seen=JSON.parse(trip.body);
  assert.deepEqual(Object.keys(seen).sort(),['crew','days','money','names','packing','seat','stay','stops']);
  assert.equal(seen.seat,mine);assert.equal(seen.stay,'1 Secret Lane, Town');assert.equal(seen.days.length,3);assert(seen.stops.length>20&&seen.packing.length>10);
  assert.deepEqual([seen.money.share,seen.money.balance,seen.money.lines.length],[25000,-25000,1]);assert.deepEqual(seen.money.settle,[{from:mine,to:0,amount:25000}]);
  assert.equal((await call('GET','/api/db',undefined,friendCookie)).status,401);
  assert.equal((await call('POST','/api/db',{type:'delete',path:'entries/e1'},friendCookie)).status,401);
  const home=await call('GET','/',undefined,friendCookie);assert(home.body.includes('Sign in')&&!home.body.includes('Secret Lane'));
  // no session, a forged one, or a removed card sees nothing
  assert.equal((await call('GET','/api/trip')).status,401);
  assert.equal((await call('GET','/api/trip',undefined,friendCookie.slice(0,-2)+'zz')).status,401);
  const page=await call('GET','/trip');assert(page.body.includes('/api/trip')&&page.body.includes('const WEATHER=')&&!page.body.includes('Secret Lane'));
  assert.equal((await call('GET','/api/trip',undefined,cookie)).status,200,'planner can preview');
  const card=Object.keys(after).find(k=>k.startsWith('claims/')&&after[k].name==='Asha R');
  await call('POST','/api/db',{type:'delete',path:card},cookie);
  assert.equal((await call('GET','/api/trip',undefined,friendCookie)).status,401,'freeing the seat ends access');
  // guessing is slowed down
  let last;for(let i=0;i<7;i++)last=await call('POST','/api/login',{pass:'no'});assert.equal(last.status,429);
  console.log('PASS web sign-in, encryption, friend form and view-only trip page');
})().catch(e=>{console.error(e);process.exit(1)});
