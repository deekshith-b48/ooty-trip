const assert=require('node:assert/strict'),fs=require('fs');
const TAGS=['must','hidden','view','scenic','photo','food','quick','rest','wild','heritage','shop','tea'],ids=new Set(),load=n=>JSON.parse(fs.readFileSync(__dirname+'/../seeds/'+n+'.json','utf8')).spots;
const places=load('ooty-places'),food=load('food-tea-stops'),backup=load('weather-backup');
for(const [name,list] of [['places',places],['food',food],['backup',backup]])for(const s of list){
 assert(/^[A-Za-z0-9_-]{1,100}$/.test(s.id),'id '+s.id);assert(!ids.has(s.id),'dup '+s.id);ids.add(s.id);
 assert(s.name&&s.name.length<=80,'name '+s.id);assert((s.area||'').length<=80);assert((s.note||'').length<=300,'note too long '+s.id);
 assert(Array.isArray(s.tags)&&s.tags.length&&s.tags.every(t=>TAGS.includes(t)),'tags '+s.id);
 assert(s.day===null||[0,1,2].includes(s.day),'day '+s.id+' (trip has days 0-2)');assert(s.time===null||/^([01]\d|2[0-3]):[0-5]\d$/.test(s.time),'time '+s.id);assert((s.day===null)===(s.time===null),'day and time go together '+s.id);
 assert((name==='backup')===(s.plan==='B'),'plan B only on backup items '+s.id)}
for(const l of ['garden','charing','sims','lambs','dolphin','bedford'])assert(ids.has(l),'library place seeded under its catalogue id: '+l);
const timed=(list,d)=>list.filter(s=>s.day===d&&!s.tags.some(t=>t==='food'||t==='tea')||s.day===d&&s.tags.includes('heritage'));
const sights=d=>places.filter(s=>s.day===d);assert(sights(0).length<=5&&sights(1).length<=5,'balanced: at most 5 sights a day');
for(const d of [0,1,2]){assert(food.some(s=>s.day===d),'food stop on day '+d);assert(backup.some(s=>s.day===d),'weather backup on day '+d)}
assert(food.every(s=>s.time===null||s.day!==0||s.time>='05:00'),'nothing before the 03:00 departure is planned as a stop except after 05:00');
console.log('PASS: seeds valid ('+places.length+' places, '+food.length+' food/tea, '+backup.length+' backup)');
const c=JSON.parse(fs.readFileSync(__dirname+'/../seeds/cold-night-packing.json','utf8'));assert(c.group.length<=40);assert(new Set(c.items).size===c.items.length);for(const t of c.items)assert(t.length>0&&t.length<=120,t);console.log('PASS: cold-night packing seeds valid ('+c.items.length+' items)');

// every seeded place needs a map pin
{const fs=require('fs'),geo=fs.readFileSync(__dirname+'/../dist/map.js','utf8').split('const GEO=')[1].split('const xy=')[0];
for(const f of ['ooty-places','food-tea-stops']){const d=require('../seeds/'+f+'.json'),L=Array.isArray(d)?d:Object.values(d).find(Array.isArray);for(const s of L)if(!["seed-saint-monica","seed-nilgiri-road"].includes(s.id)&&!new RegExp("(^|[{,\\s])'?"+s.id+"'?:").test(geo))throw new Error('no map pin for '+s.id)}
console.log('PASS: every place and food stop has a map pin')}
