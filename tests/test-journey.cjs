// The Plan story reads its timeline from the day text; this catches a wording change that would merge or lose moments.
const fs=require('fs'),assert=require('assert'),d=f=>fs.readFileSync(__dirname+'/../dist/'+f,'utf8');
const app=d('app.js'),days=eval(app.slice(app.indexOf('const days=[')+11,app.indexOf('\nlet state')).replace(/;\s*(const DAYSHORT[\s\S]*)?$/,''));
const moments=eval('('+d('journey.js').match(/const moments=(text=>[^\n]*);/)[1]+')');
for(const [i,day] of days.entries()){const m=moments(day[3]);assert(m.length>=4,'day '+i+' has '+m.length+' moments');assert(m.every(([t,s])=>t&&s),'day '+i+' has an untimed moment: '+JSON.stringify(m.find(([t])=>!t)))}
console.log('PASS journey moments',days.map(x=>moments(x[3]).length).join('/'));
const moments_=moments;{const upcoming=eval('(()=>{const moments=moments_;return '+d('journey.js').match(/const upcoming=(\(days,dates,now\)=>[^\n]*);/)[1]+'})()');
const D=['2026-12-25','2026-12-26','2026-12-27'],at=s=>+new Date(s+'+05:30');
assert.equal(upcoming(days,D,at('2026-12-23T12:00:00'))[0].time,'05:00');
const n=upcoming(days,D,at('2026-12-26T08:00:00'))[0];assert.equal(n.day,1);assert.equal(n.time,'09:15');
assert.equal(upcoming(days,D,at('2026-12-28T00:00:00')).length,0);console.log('PASS up next')}
