// Shared crew records are untrusted: only a small base64 JPEG may become a photo, and the earliest claim keeps a seat's name.
const fs=require('fs'),assert=require('assert'),src=f=>fs.readFileSync(__dirname+'/../dist/'+f,'utf8');
const safe=Function(src('crewcore.js').match(/const safePhoto=[^\n]*/)[0]+';return safePhoto')();
assert.equal(safe('data:image/jpeg;base64,AAAA'),'data:image/jpeg;base64,AAAA');
for(const bad of ['x" onerror="alert(1)','data:image/svg+xml;base64,AAAA','data:image/jpeg;base64,AA"A','https://e.example/a.jpg','data:image/jpeg;base64,'+'A'.repeat(17000),null])assert.equal(safe(bad),'',String(bad).slice(0,30));
const s=src('sync.js'),body=s.match(/const DEF=[^\n]*/)[0]+'\n'+s.match(/function seatNames\(\)\{[^\n]*/)[0];
const names=claims=>Function('colls','names',body+';return seatNames()')({claims:new Map(claims.map((c,i)=>[i,c]))},null);
assert.equal(names([]),null);
assert.deepEqual(names([{t:1,name:'Late',at:2},{t:1,name:' Asha ',at:1},{t:9,name:'No seat'},{t:2}]).slice(0,3),['Traveller 1','Asha','Traveller 3']);
console.log('PASS join: photo filter and seat names');
