// Refresh the saved forecast copy (dist/weather-data.js). The web app also loads it live; this is the fallback.
const fs=require('fs'),path=require('path'),W=require('../dist/weather.js');
(async()=>{
  const r=await fetch(W.wxUrl(),{signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('Open-Meteo '+r.status);
  const data=W.forecast(await r.json());
  fs.writeFileSync(path.join(__dirname,'..','dist','weather-data.js'),'/* Written by tools/get-weather.cjs from Open-Meteo (CC BY 4.0). */\nconst WEATHER='+JSON.stringify(data)+';\n');
  console.log('saved',data.points.length,'points as of',data.asOf);
  console.log(W.watch(data.points,['Fri','Sat','Sun']).join('\n')||'no fog or heavy rain at stop times');
})().catch(e=>{console.error(e.message);process.exit(1)});
