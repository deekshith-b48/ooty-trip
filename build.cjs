// Assembles one self-contained HTML page, for the claude.ai artifact (CLI) or for the web server (web:true).
const fs=require('fs'),p=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
function assemble({web=false}={}){
let html=p('dist/index.html');
const css=['design','app','theme'].map(f=>p('dist/'+f+'.css')).join('\n');
html=html.replace(/<link rel="stylesheet" href="design.css">\n<link rel="stylesheet" href="app.css">\n<link rel="stylesheet" href="theme.css">\n/,'<style>'+css+'</style>');
const credits=JSON.parse(p('assets/photos/credits.json')),PH={};
for(const k of Object.keys(credits))PH[k]={...credits[k],src:'data:image/jpeg;base64,'+fs.readFileSync(__dirname+'/assets/photos/'+k+'.jpg').toString('base64')};
const hc=credits.hero,mon=d=>new Date(d+'T00:00:00Z').toLocaleString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'});
html=html.replace(/<img src="https:\/\/upload[^"]*" alt="[^"]*"/,'<img src="'+PH.hero.src+'" alt="Mist over Ooty town on a winter morning"');
html=html.replace(/<figcaption>.*?<\/figcaption>/,'<figcaption>Ooty town, winter morning, '+mon(hc.date)+' · <a href="'+hc.page+'" target="_blank" rel="noreferrer">'+hc.author+'</a> · <a href="'+hc.licurl+'" target="_blank" rel="noreferrer">'+hc.license+'</a> · cropped</figcaption>');
const boot=['app.js','crewcore.js','art.js','votes.js','design.js','expense-core.js','expenses.js','crew.js','packing.js','board.js','insights.js','trip.js','estimate.js','pics.js','spots.js','home.js','itinerary.js','journey.js','mapdata.js','nav.js','map.js','dots.js','cmd.js','info.js','settings.js','pdf.js','quick.js','ux.js','friend.js','weather-data.js','weather.js'].map(f=>p('dist/'+f)).join('\n;\n');
const js='const PHOTOS='+JSON.stringify(PH)+';\n'+['catalog.js','sync.js','shell.js'].map(f=>p('dist/'+f)).join('\n')+'\nfunction boot(){\n'+boot+'\n}\n';
const tag=code=>'<script>'+code.replace(/<\/script/gi,'<\\/script')+'</script>';
html=html.replace('<!--SCRIPTS-->',()=>(web?'<!--WEB-->'+tag(p('web/runtime.js')):'')+tag(js));
return html}
module.exports=assemble;
if(require.main===module){
  // The stay's street address is kept out of the source; .stay is local only.
  const stay=fs.existsSync(__dirname+'/.stay')?p('.stay').trim():'Livora, Mettupalayam';
  const html=assemble().replaceAll('{{STAY}}',()=>stay);
  fs.mkdirSync(__dirname+'/out',{recursive:true});fs.writeFileSync(__dirname+'/out/roadbook.html',html);
  console.log('built',html.length,'bytes');
}
