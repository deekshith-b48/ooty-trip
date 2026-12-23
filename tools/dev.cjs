/* Local run of the web app: node tools/dev.cjs, then http://localhost:8770. Test secrets only, data in a temp folder. */
const http=require('http'),fs=require('fs'),os=require('os'),path=require('path'),crypto=require('crypto');
const {handle,hashPass}=require('../server/app.js');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ooty-dev-'));
const env={DATA_KEY:crypto.randomBytes(32).toString('base64'),SESSION_SECRET:'dev-session',JOIN_TOKEN:'dev-invite',PASS_HASH:hashPass('local-test-passphrase'),STAY_ADDRESS:'Test Stay, Mettupalayam'};
const store={async read(n){try{const buf=fs.readFileSync(path.join(dir,n));return {buf,etag:'x'}}catch{return null}},async write(n,buf){fs.writeFileSync(path.join(dir,n),buf);return true}};
http.createServer(async(req,res)=>{let body='';for await(const c of req)body+=c;
  const r=await handle({method:req.method,path:new URL(req.url,'http://x').pathname,headers:req.headers,body},env,store);res.writeHead(r.status,r.headers);res.end(r.body)
}).listen(8770,()=>console.log('http://localhost:8770  passphrase: local-test-passphrase  friends: http://localhost:8770/join#k=dev-invite'));
