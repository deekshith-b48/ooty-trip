// Fog and rain warnings come from the forecast points, and a live reply can only add plain text and https links.
const assert=require('assert'),fs=require('fs'),W=require('../dist/weather.js');
const P=[{d:0,t:'17:00',place:'Coonoor',temp:16,rain:45,code:81,vis:520},{d:0,t:'06:30',place:'Mysuru',temp:13,rain:0,code:1,vis:9000},{d:1,t:'12:00',place:'Coonoor',temp:20,rain:10,code:95,vis:9000}];
assert.deepEqual(W.flags(P[0]),['fog','rain']);assert.deepEqual(W.flags(P[1]),['cold']);assert.deepEqual(W.flags(P[2]),['storm']);
assert.deepEqual(W.watch(P,['Fri','Sat','Sun']),['Fri: fog and rain at Coonoor around 17:00','Sat: storm at Coonoor around 12:00']);
const r=W.readLive('ok {"summary":"Wet","places":[{"name":"Ooty"}],"warnings":"none"} end',[{url:'javascript:alert(1)'},{url:'https://a.b',title:'A'}]);
assert.equal(r.summary,'Wet');assert.equal(r.places[0].now,'');assert.deepEqual(r.warnings,[]);assert.deepEqual(r.sources,[{url:'https://a.b',title:'A'}]);
assert.throws(()=>W.readLive('no json here'));
const D=new Function(fs.readFileSync(__dirname+'/../dist/weather-data.js','utf8')+'return WEATHER')();
assert.equal(D.points.length,15);assert.equal(D.daily.length,9);assert(D.points.every(p=>[0,1,2].includes(p.d)&&Number.isFinite(p.temp)&&Number.isFinite(p.rain)&&Number.isFinite(p.code)&&Number.isFinite(p.vis)));
// A live reply is read into the same shape as the saved copy, and a missing number is refused.
const hours=W.WXDATES.flatMap(d=>Array.from({length:24},(_,h)=>d+'T'+String(h).padStart(2,'0')+':00'));
const reply=()=>Object.keys(W.TOWNS).map(()=>({hourly:{time:hours,temperature_2m:hours.map((_,i)=>i%24+.4),precipitation_probability:hours.map(()=>null),weather_code:hours.map(()=>3),visibility:hours.map(()=>800)},daily:{time:W.WXDATES,weather_code:[1,2,3],temperature_2m_min:[10,11,12],temperature_2m_max:[20,21,22],precipitation_probability_max:[5,6,7]}}));
const L=W.forecast(reply(),new Date('2026-12-24T20:00:00Z'));
assert.equal(L.asOf,'2026-12-25T01:30+05:30');assert.equal(L.points.length,15);assert.equal(L.daily.length,9);
assert.deepEqual(L.points[0],{d:0,t:'05:00',place:'Bengaluru',what:'Leave Peenya',temp:5,rain:0,code:3,vis:800});
const broken=reply();broken[0].hourly.temperature_2m[5]=null;assert.throws(()=>W.forecast(broken),/incomplete/);
assert(W.wxUrl().startsWith('https://api.open-meteo.com/v1/forecast?latitude=13.033,'));
console.log('PASS weather warnings, live forecast and live-reply reading');
