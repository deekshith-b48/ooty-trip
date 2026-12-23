// Day totals add up to the trip totals, and the PDF's cross-reference table points at real objects.
const assert=require('assert'),C=require('../dist/expense-core.js'),Pdf=require('../dist/pdf.js');
const e=(id,date,kind,amount,extra)=>({id,date,kind,amount,payer:0,description:id,...extra});
const db={version:1,names:['A','B','C','D','E'],entries:[
  e('a','2026-12-25','expense',1000,{category:'Food',shares:{0:500,1:500}}),
  e('b','2026-12-26','expense',300,{category:'Fuel',shares:{2:300},payer:2}),
  e('r','2026-12-26','refund',100,{category:'Food',original:'a',shares:{0:50,1:50}}),
  e('x','2026-12-26','expected',999,{category:'Other',shares:{0:999}}),
  e('s','2026-12-26','settlement',200,{payer:1,to:0})]};
const all=C.report(db,null),d1=C.report(db,'2026-12-25'),d2=C.report(db,'2026-12-26'),t=C.totals(db);
assert.equal(all.spent,t.spent);assert.equal(d1.spent+d2.spent,t.spent);assert.equal(d2.spent,200);assert.equal(d2.expected,999);
assert.equal(d2.items.length,2);assert.equal(d2.other.length,2);assert.deepEqual(all.shares,t.shares);assert.deepEqual(all.paid,t.paid);
const jpeg=new Uint8Array([255,216,255,217]),bytes=Pdf.build([{jpeg,w:2,h:2},{jpeg,w:2,h:2}]),s=Buffer.from(bytes).toString('latin1');
assert(s.startsWith('%PDF-1.4'));assert(s.endsWith('%%EOF\n'));assert(s.includes('/Count 2'));
const xref=+s.match(/startxref\n(\d+)/)[1];assert.equal(s.slice(xref,xref+4),'xref');
[...s.slice(xref).matchAll(/^(\d{10}) 00000 n $/gm)].forEach((m,i)=>assert.equal(s.slice(+m[1],+m[1]+String(i+1).length+6),(i+1)+' 0 obj','object '+(i+1)));
console.log('PASS day report and PDF structure');
