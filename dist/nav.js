/* Navigation links and ordering for the Map screen. Google Maps supplies the live location: the page's host does not allow it here. */
(function(root){
const enc=encodeURIComponent;
const go=dest=>'https://www.google.com/maps/dir/?api=1&travelmode=driving&dir_action=navigate&destination='+enc(dest);
const near=what=>'https://www.google.com/maps/search/?api=1&query='+enc(what+' near me');
// Google Maps links take at most three waypoints on phones, so a long day is split into legs of four stops.
const legs=dests=>{const out=[];for(let i=0;i<dests.length;i+=4){const g=dests.slice(i,i+4),last=g.pop();out.push({from:i+1,to:i+g.length+1,url:go(last)+(g.length?'&waypoints='+enc(g.join('|')):'')})}return out};
const when=(dates,p)=>+new Date(dates[p.day]+'T'+(p.time||'23:59')+':00+05:30');
// The first planned stop not yet visited; it stays "next" for 45 minutes after its planned time.
const next=(list,dates,now)=>list.filter(p=>Number.isInteger(p.day)&&p.status!=='done'&&when(dates,p)+27e5>now).sort((a,b)=>when(dates,a)-when(dates,b))[0]||null;
const km=(a,b)=>{const r=x=>x*Math.PI/180,h=Math.sin(r(b[0]-a[0])/2)**2+Math.cos(r(a[0]))*Math.cos(r(b[0]))*Math.sin(r(b[1]-a[1])/2)**2;return 12742*Math.asin(Math.sqrt(h))};
const byPlan=(a,b)=>(a.day??9)-(b.day??9)||(a.time||'99').localeCompare(b.time||'99');
function sort(list,how,from){const d=p=>p.at&&from?km(from,p.at):Infinity;
  return [...list].sort(how==='near'?(a,b)=>d(a)-d(b)||byPlan(a,b):how==='must'?(a,b)=>b.tags.includes('must')-a.tags.includes('must')||byPlan(a,b):how==='az'?(a,b)=>a.name.localeCompare(b.name):byPlan)}
const api={go,near,legs,next,km,sort};
if(typeof module!=='undefined')module.exports=api;else root.Nav=api;
})(typeof globalThis!=='undefined'?globalThis:this);
