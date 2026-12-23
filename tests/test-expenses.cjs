const C=require('../dist/expense-core.js'),assert=require('node:assert/strict');const names=['A','B','C','D','E'];const expense=(id,amount,shares,extra={})=>({id,kind:'expense',date:'2026-12-24',category:'Accommodation',description:id,amount,payer:0,shares,...extra});let db={version:1,names,entries:[]};assert.deepEqual(C.allocate(101,{0:1,1:1,2:1}),{0:34,1:34,2:33});assert.equal(C.paise('10.01'),1001);assert.throws(()=>C.paise('1.001'));
db.entries=[expense('deposit',10000,{0:2000,1:2000,2:2000,3:2000,4:2000}),expense('balance',20000,{0:4000,1:4000,2:4000,3:4000,4:4000},{kind:'expected'})];assert.equal(C.totals(db).spent,10000);assert.equal(C.totals(db).expected,20000);db.entries[1].kind='expense';assert.equal(C.totals(db).spent,30000);
db.entries.push({id:'refund',kind:'refund',original:'deposit',date:'2026-12-25',description:'refund',payer:1,amount:5001,category:'Accommodation',shares:C.refundShares(db,'deposit',5001)});let t=C.totals(db);assert.equal(t.spent,24999);assert.equal(t.shares.reduce((a,b)=>a+b,0),t.spent);assert.equal(t.balance.reduce((a,b)=>a+b,0),0);assert.equal(t.categories.Accommodation,24999);assert.throws(()=>C.refundShares(db,'deposit',5000));
for(const [i,s] of t.suggestions.entries())db.entries.push({id:'s'+i,kind:'settlement',description:'repayment',date:'2026-12-26',payer:s.from,to:s.to,amount:s.amount});assert.deepEqual(C.totals(db).balance,[0,0,0,0,0]);assert.equal(C.totals(db).spent,24999);
const backup=JSON.parse(JSON.stringify(db));assert.equal(C.merge(db,backup).skipped,db.entries.length);assert.equal(C.merge(db,backup).added,0);backup.entries[0].description='conflict';assert.throws(()=>C.merge(db,backup));assert.throws(()=>C.validate({...db,entries:[expense('bad',100,{0:99})]}));assert.throws(()=>C.validate({...db,entries:[expense('bad\"',100,{0:100})]}));assert(C.duplicate(expense('a',100,{0:100},{description:'Meal'}),expense('b',100,{0:100},{description:' meal '})));
let unequal={version:1,names,entries:[expense('unequal',1000,{0:100,1:900})]};assert.deepEqual(C.totals(unequal).balance,[900,-900,0,0,0]);let deleted={...unequal,entries:[]};assert.equal(C.totals(deleted).spent,0);deleted.entries.push(unequal.entries[0]);assert.equal(C.totals(deleted).spent,1000);let secondRefund=C.refundShares(db,'deposit',4999);assert.equal(Object.values(secondRefund).reduce((a,b)=>a+b,0),4999);console.log('PASS: paise rounding, custom splits, deposits/balances, partial refunds, settlement reconciliation, deletion/undo, duplicate detection, JSON round-trip, import deduplication/conflicts, malformed data');
// --- import preview / backup round trip / stable comparison ---
{const names=['A','B','C','D','E'],mk=(id,amount,extra={})=>({id,kind:'expense',date:'2026-12-24',category:'Food',description:id,amount,payer:0,shares:{0:amount},...extra});
const cur={version:1,names,entries:[mk('a',100),mk('b',200)]};
// same content, different key order => identical, not a conflict
const reordered={version:1,names,entries:[{shares:{0:100},payer:0,amount:100,description:'a',category:'Food',date:'2026-12-24',kind:'expense',id:'a'}]};
let p=C.preview(cur,reordered,false);assert.equal(p.same.length,1);assert.equal(p.conflicts.length,0);
const inc={version:1,names,entries:[mk('a',100),mk('b',250,{shares:{0:250}}),mk('c',300),mk('d',100,{description:'a'})]};
p=C.preview(cur,inc,false);assert.deepEqual([p.add.length,p.same.length,p.conflicts.length],[2,1,1]);assert.equal(p.dupes.length,1,'same type/date/amount/payer/description under a new ID is flagged');
assert.equal(p.result.entries.find(e=>e.id==='b').amount,200,'conflicts are kept unless overwrite is chosen');
p=C.preview(cur,inc,true);assert.equal(p.result.entries.find(e=>e.id==='b').amount,250);assert.equal(new Set(p.result.entries.map(e=>e.id)).size,p.result.entries.length,'no duplicate IDs');
assert.throws(()=>C.preview(cur,{version:1,names,entries:[mk('x',100),mk('x',100)]},false),/ID/);
assert.throws(()=>C.preview(cur,{version:1,names,entries:[mk('z',100,{shares:{0:99}})]},false));
// a refund and a settlement survive preview and keep reconciling
const full={version:1,names,entries:[mk('e1',1000,{shares:{0:500,1:500}}),{id:'r1',kind:'refund',original:'e1',date:'2026-12-25',description:'r',payer:0,amount:333,category:'Food',shares:C.refundShares({entries:[mk('e1',1000,{shares:{0:500,1:500}})]},'e1',333)},{id:'s1',kind:'settlement',date:'2026-12-26',description:'pay',payer:1,to:0,amount:100}]};
const r=C.preview({version:1,names,entries:[]},full,false).result,t=C.totals(r);assert.equal(t.spent,667);assert.equal(t.balance.reduce((a,b)=>a+b,0),0);
console.log('PASS: import preview, conflict/duplicate handling, key-order stable comparison, refund/settlement round trip');}
// --- fuel details, cost types ---
{const names=['A','B','C','D','E'],fuel=(id,amt,f,extra={})=>({id,kind:'expense',date:'2026-12-24',category:'Fuel',description:id,amount:amt,payer:0,shares:{0:amt},fuel:f,...extra}),V=e=>C.validate({version:1,names,entries:[e]});
V(fuel('f1',300000,{ml:32500,odo:12450,full:true}));V(fuel('f2',100000,{ml:10000,full:false},{tag:'other'}));
assert.throws(()=>V(fuel('f3',100,{ml:0,full:true})),/fuel/i);assert.throws(()=>V(fuel('f4',100,{ml:500001,full:true})));assert.throws(()=>V(fuel('f5',100,{ml:1000,odo:-1,full:true})));assert.throws(()=>V(fuel('f6',100,{ml:1000,full:'yes'})));
assert.throws(()=>V(fuel('f7',100,{ml:1000,full:true},{category:'Food'})),/fuel/i,'fuel details only on Fuel');assert.throws(()=>V(fuel('f8',100,{ml:1000,full:true},{kind:'expected'})));
assert.throws(()=>V({id:'t1',kind:'expense',date:'2026-12-24',category:'Other',description:'x',amount:100,payer:0,shares:{0:100},tag:'bogus'}),/cost type/i);
V({id:'t2',kind:'expense',date:'2026-12-24',category:'Other',description:'park',amount:100,payer:0,shares:{0:100},tag:'parking',place:'some-spot-id'});
console.log('PASS: fuel details and cost-type validation');}
