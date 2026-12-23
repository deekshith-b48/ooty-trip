/* Vercel entry: adapts the request to server/app.js and keeps encrypted files in a private Blob store. */
const {get,head,put,BlobNotFoundError,BlobPreconditionFailedError}=require('@vercel/blob');
const {handle}=require('../server/app.js');

const store={
  // Take the version tag from storage (head): the one sent with a download may differ, and storage then refuses
  // every overwrite. head runs first, so a change in between only causes a retry.
  async read(name){
    let etag;try{etag=(await head(name)).etag}catch(e){if(e instanceof BlobNotFoundError)return null;throw e}
    const r=await get(name,{access:'private',useCache:false});if(!r||!r.stream)return null;
    return {buf:Buffer.from(await new Response(r.stream).arrayBuffer()),etag}
  },
  async write(name,buf,etag){
    try{await put(name,buf,{access:'private',addRandomSuffix:false,contentType:'application/octet-stream',...(etag?{allowOverwrite:true,ifMatch:etag}:{})});return true}
    catch(e){if(e instanceof BlobPreconditionFailedError||/already exists/i.test(e.message)){console.warn('write refused',name);return false}throw e}
  }
};

module.exports=async(req,res)=>{
  try{
    const chunks=[];let size=0;
    for await(const c of req){size+=c.length;if(size>400000){res.statusCode=413;return res.end()}chunks.push(c)}
    const url=new URL(req.url,'http://x'),p=url.searchParams.get('__path')||url.pathname;
    const r=await handle({method:req.method,path:p,headers:req.headers,body:Buffer.concat(chunks).toString('utf8')},process.env,store);
    res.writeHead(r.status,r.headers);res.end(r.body);
  }catch(e){console.error(e);res.writeHead(500,{'content-type':'application/json'});res.end('{"error":"server"}')}
};
module.exports.store=store;
