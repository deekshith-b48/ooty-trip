// The storage adapter must overwrite with storage's own version tag, not the one sent with a download.
const assert=require('assert'),Module=require('module');
class NotFound extends Error{};class Refused extends Error{};
let file=null,n=0;
const fake={BlobNotFoundError:NotFound,BlobPreconditionFailedError:Refused,
  async head(){if(!file)throw new NotFound();return {etag:file.etag}},
  async get(){return file&&{stream:new Response(file.buf).body,blob:{etag:'W/'+file.etag}}},
  async put(name,buf,o){if(file&&!o.allowOverwrite)throw Error('already exists');if(o.ifMatch&&o.ifMatch!==file.etag)throw new Refused();file={buf,etag:'"v'+(++n)+'"'}}};
const load=Module._load;Module._load=function(r,...a){return r==='@vercel/blob'?fake:load.call(this,r,...a)};
const {store}=require('../api/index.js');
(async()=>{
  assert.equal(await store.read('a'),null);
  assert.equal(await store.write('a',Buffer.from('one'),null),true);
  assert.equal(await store.write('a',Buffer.from('two'),null),false,'create must not overwrite');
  const cur=await store.read('a');assert.equal(cur.buf.toString(),'one');
  assert.equal(await store.write('a',Buffer.from('two'),cur.etag),true,'overwrite after a download');
  assert.equal(await store.write('a',Buffer.from('three'),cur.etag),false,'stale tag is refused');
  console.log('PASS storage adapter');
})().catch(e=>{console.error(e);process.exit(1)});
