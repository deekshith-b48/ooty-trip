// Every seeded stop maps to a photo file with a credit, except those no open photo was found for.
const fs=require('fs'),assert=require('assert'),root=__dirname+'/../';
const art=fs.readFileSync(root+'dist/art.js','utf8'),credits=JSON.parse(fs.readFileSync(root+'assets/photos/credits.json'));
const PP=Function('return '+art.match(/const PP=(\{[^}]*\})/)[1])();
for(const [id,v] of Object.entries(PP)){const k=v.replace('*','');assert(credits[k]&&credits[k].author&&credits[k].license&&credits[k].page,id+': no credit for '+k);assert(fs.existsSync(root+'assets/photos/'+k+'.jpg'),id+': no file '+k)}
const NONE=['seed-9th-mile','seed-rose-garden','seed-karnataka-garden','seed-saint-monica'];
const ids=['ooty-places','food-tea-stops','weather-backup'].flatMap(f=>JSON.parse(fs.readFileSync(root+'seeds/'+f+'.json')).spots.map(s=>s.id));
for(const id of ids)assert(PP[id]||NONE.includes(id),'no photo for '+id);
console.log('PASS photos ('+ids.filter(i=>PP[i]).length+' of '+ids.length+' stops, '+Object.keys(credits).length+' credited files)');
