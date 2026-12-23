// Fog and rain warnings come from the forecast points, and a live reply can only add plain text and https links.
const assert=require('assert'),fs=require('fs'),W=require('../dist/weather.js');
const P=[{d:0,t:'17:00',place:'Coonoor',temp:16,rain:45,code:81,vis:520},{d:0,t:'06:30',place:'Mysuru',temp:13,rain:0,code:1,vis:9000},{d:1,t:'12:00',place:'Coonoor',temp:20,rain:10,code:95,vis:9000}];
assert.deepEqual(W.flags(P[0]),['fog','rain']);assert.deepEqual(W.flags(P[1]),['cold']);assert.deepEqual(W.flags(P[2]),['storm']);
assert.deepEqual(W.watch(P,['Fri','Sat','Sun']),['Fri: fog and rain at Coonoor around 17:00','Sat: storm at Coonoor around 12:00']);
const r=W.readLive('ok {"summary":"Wet","places":[{"name":"Ooty"}],"warnings":"none"} end',[{url:'javascript:alert(1)'},{url:'https://a.b',title:'A'}]);
assert.equal(r.summary,'Wet');assert.equal(r.places[0].now,'');assert.deepEqual(r.warnings,[]);assert.deepEqual(r.sources,[{url:'https://a.b',title:'A'}]);
assert.throws(()=>W.readLive('no json here'));
const D=new Function(fs.readFileSync(__dirname+'/../dist/weather-data.js','utf8')+'return WEATHER')();
assert.equal(D.points.length,17);assert.equal(D.daily.length,9);assert(D.points.every(p=>[0,1,2].includes(p.d)&&Number.isFinite(p.temp)&&Number.isFinite(p.rain)&&Number.isFinite(p.code)&&Number.isFinite(p.vis)));
console.log('PASS weather warnings and live-reply reading');
