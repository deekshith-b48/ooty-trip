const assert=require('node:assert/strict'),fs=require('fs');
const cfg=JSON.parse(fs.readFileSync(__dirname+'/../rules.json','utf8')),rules=cfg.db.rules,LV={view:0,interact:1,admin:2,owner:3};
// effective write level for a path: nearest rule (longest prefix) that sets write
const effWrite=p=>{let best=-1,lvl='interact';for(const r of rules){const rp=r.path.replace('/{self}','');if((rp===''||p===rp||p.startsWith(rp+'/'))&&r.write&&rp.length>best){best=rp.length;lvl=r.write}}return lvl};
for(const p of ['meta/plan','meta/names','meta/info'])assert.equal(effWrite(p),'owner',p+' stays owner-only');
for(const p of ['entries/x','board/x','packing/x','history/x','spots/x'])assert.equal(effWrite(p),'interact',p+' writable by friends');
assert.equal(effWrite('votes/someone-else'),'owner','others\' votes and claims are owner-only');for(const c of ['votes','claims']){assert.equal(rules.find(r=>r.path===c+'/{self}').write,'interact','each person writes only their own '+c+' doc')}
for(const r of rules)if(r.path.endsWith('{self}')){const prefix=rules.find(x=>x.path===r.path.replace('/{self}',''));assert(prefix&&prefix.read&&prefix.write,'prefix of a {self} rule sets read and write: '+r.path)}
assert(rules.length<=64);assert.equal(rules[0].read,'interact','viewers and outsiders cannot read trip data');
// build output has no external scripts and no hero from a remote host
const html=fs.readFileSync(__dirname+'/../out/roadbook.html','utf8');
assert(!/<script[^>]+src=/.test(html),'no external script');assert(!/upload\.wikimedia/.test(html.replace(/https:\/\/commons\.wikimedia[^"']*/g,'')),'hero is bundled');
assert(!/localStorage\.(set|get)Item\((?!'(?:roadbook-theme|ooty-coonoor-v3|roadbook-expenses-v1)')/.test(html),'trip data is not kept in localStorage');
console.log('PASS: rule matrix (owner-only plan/names; friends write own records), build hygiene');
