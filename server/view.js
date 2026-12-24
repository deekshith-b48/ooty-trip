/* What a friend's copy of the app is given. Every field is copied by name, so anything new in storage stays private
   until it is added here. Never sent: WhatsApp numbers, budget and estimates, history, notes and moments. */
const C=require('../dist/expense-core.js');
const PHOTO=/^data:image\/jpeg;base64,[A-Za-z0-9+\/]+=*$/;
const KEEP={claims:'t name emoji role note at',spots:'name area note tags day time order status plan fromB lat lon by t at',packing:'text group done assignee at',votes:'v'};
const pick=(o,keys)=>Object.fromEntries(keys.split(' ').filter(k=>o&&o[k]!==undefined).map(k=>[k,o[k]]));
const rows=(docs,p)=>Object.entries(docs).filter(([k])=>k.startsWith(p+'/'));

function shared(docs,friend){
  const out={};
  for(const [c,keys] of Object.entries(KEEP))for(const [k,v] of rows(docs,c))out[k]=pick(v,keys);
  for(const [k,v] of rows(docs,'claims'))if(PHOTO.test(v.photo))out[k].photo=v.photo;
  for(const [k,v] of rows(docs,'requests'))if(v.by===friend)out[k]=pick(v,'name by at');
  if(docs['meta/names'])out['meta/names']=pick(docs['meta/names'],'names');
  out['meta/planner']={uid:'owner'};
  out['meta/plan']={fields:pick(docs['meta/plan']?.fields,'drv0 drv1 drv2 placeSaved')};
  return out;
}

// Only this seat's figures, the expenses it shares and who repays whom. null: the ledger cannot be added up.
function money(docs,seat){
  try{
    const entries=rows(docs,'entries').map(([,v])=>v).filter(v=>!v.deleted&&v.e).map(v=>v.e),t=C.totals({version:1,names:['1','2','3','4','5'],entries});
    const lines=entries.filter(e=>(e.kind==='expense'||e.kind==='refund')&&e.shares[seat]!==undefined).sort((a,b)=>a.date.localeCompare(b.date))
      .map(e=>{const sign=e.kind==='refund'?-1:1;return {date:e.date,what:String(e.description||'').slice(0,200),by:e.payer,total:sign*e.amount,part:sign*e.shares[seat]}});
    return {paid:t.paid[seat],share:t.shares[seat],balance:t.balance[seat],settle:t.suggestions.map(s=>({from:s.from,to:s.to,amount:s.amount})),lines};
  }catch{return null}
}
module.exports={shared,money};
