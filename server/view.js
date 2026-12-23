/* What a friend may see. Every field is copied by name, so anything new in storage stays private until it is added here.
   Never sent: WhatsApp numbers, budget and estimates, history, notes and moments. */
const fs=require('fs'),path=require('path'),C=require('../dist/expense-core.js');

// The day headlines live in the app's source; read them from there so there is one copy.
const DAYS=new Function('return '+/const days=(\[[\s\S]*?\]\]);/.exec(fs.readFileSync(path.join(__dirname,'..','dist','app.js'),'utf8'))[1])()
  .map(([label,route,distance,text])=>({label,route,distance,text}));
const PHOTO=/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/]+=*$/;
const str=(v,n=500)=>typeof v==='string'?v.slice(0,n):'';

function view(docs,seat,stay){
  const rows=p=>Object.entries(docs).filter(([k])=>k.startsWith(p+'/')).map(([,v])=>v);
  // Same seat naming as the app: the newest card for a seat wins over the typed traveller name.
  const given=docs['meta/names']?.names,names=[0,1,2,3,4].map(i=>str(given?.[i],60)||'Traveller '+(i+1)),crew=[];
  for(const c of rows('claims').sort((a,b)=>(b.at||0)-(a.at||0))){
    if(!Number.isInteger(c.t)||c.t<0||c.t>4||!str(c.name).trim()||crew[c.t])continue;
    names[c.t]=str(c.name,60).trim();
    crew[c.t]={name:names[c.t],photo:PHOTO.test(c.photo)?c.photo:''};
  }
  const stops=rows('spots').filter(s=>s.status!=='skip'&&str(s.name))
    .map(s=>({day:[0,1,2].includes(s.day)?s.day:null,backup:s.plan==='B',time:str(s.time,5),name:str(s.name,80),area:str(s.area,80),note:str(s.note),done:s.status==='done',order:+s.order||0}))
    .sort((a,b)=>(a.time||'99').localeCompare(b.time||'99')||a.order-b.order);
  const packing=rows('packing').filter(p=>str(p.text)).map(p=>({text:str(p.text,120),group:str(p.group,40)||'General',done:!!p.done}));
  return {seat,names,crew:[0,1,2,3,4].map(i=>crew[i]||null),days:DAYS.map(d=>({...d,text:d.text.replaceAll('{{STAY}}',stay)})),stops,packing,money:money(rows('entries'),names,seat),stay};
}

// null means the ledger could not be added up; the page says so instead of showing a wrong figure.
function money(records,names,seat){
  try{
    const entries=records.filter(r=>!r.deleted&&r.e).map(r=>r.e),t=C.totals({version:1,names,entries});
    const lines=entries.filter(e=>(e.kind==='expense'||e.kind==='refund')&&e.shares[seat]!==undefined).sort((a,b)=>a.date.localeCompare(b.date))
      .map(e=>{const sign=e.kind==='refund'?-1:1;return {date:e.date,what:str(e.description),by:names[e.payer],total:sign*e.amount,part:sign*e.shares[seat]}});
    return {spent:t.spent,paid:t.paid[seat],share:t.shares[seat],balance:t.balance[seat],settle:t.suggestions.map(s=>({from:s.from,to:s.to,amount:s.amount})),lines};
  }catch{return null}
}
module.exports=view;
