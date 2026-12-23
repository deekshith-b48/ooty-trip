/* One command to put the planner on your Vercel account: node tools/setup.cjs
   Your passphrase is typed here, hashed here, and only the hash is sent. Safe to run again. */
const {spawnSync}=require('child_process'),crypto=require('crypto'),fs=require('fs'),path=require('path'),readline=require('readline');
process.chdir(path.join(__dirname,'..'));
const {hashPass}=require('../server/app.js');
const vc=(args,opts={})=>spawnSync('vercel',args,{encoding:'utf8',...opts});
const must=(args,opts)=>{const r=vc(args,{stdio:'inherit',...opts});if(r.status!==0){console.error('Stopped: vercel '+args[0]+' did not finish.');process.exit(1)}};
function hidden(q){return new Promise(res=>{const rl=readline.createInterface({input:process.stdin,output:process.stdout,terminal:true});rl.question(q,a=>{rl.close();process.stdout.write('\n');res(a)});rl._writeToOutput=s=>{if(s===q)process.stdout.write(s)}})}

(async()=>{
  if(vc(['whoami']).status!==0)must(['login']);
  must(['link','--yes','--project','ooty-trip']);
  const have=vc(['env','ls','production']).stdout||'',has=n=>new RegExp('\\b'+n+'\\b').test(have);
  if(!has('BLOB_READ_WRITE_TOKEN')&&!has('BLOB_STORE_ID'))must(['blob','create-store','ooty-trip-data','--access','private','--region','bom1','--yes','--environment','production']);
  const set=(n,v)=>must(['env','add',n,'production','--force'],{stdio:['pipe','inherit','inherit'],input:v});
  // Never replace DATA_KEY: data already saved could not be read again.
  if(!has('DATA_KEY'))set('DATA_KEY',crypto.randomBytes(32).toString('base64'));
  if(!has('SESSION_SECRET'))set('SESSION_SECRET',crypto.randomBytes(32).toString('base64'));
  if(!has('JOIN_TOKEN'))set('JOIN_TOKEN',crypto.randomBytes(18).toString('base64url'));
  if(!has('STAY_ADDRESS')&&fs.existsSync('.stay'))set('STAY_ADDRESS',fs.readFileSync('.stay','utf8').trim());
  if(!has('PASS_HASH')||process.argv.includes('--passphrase')){
    let pass;for(;;){pass=await hidden('Choose your passphrase (12 characters or more): ');if(pass.length<12){console.log('Too short.');continue}if(pass!==await hidden('Type it again: ')){console.log('They do not match.');continue}break}
    set('PASS_HASH',hashPass(pass));
  }
  must(['deploy','--prod','--yes']);
  console.log('\nDone. Open the production address above and sign in. The friend invite link is on the Crew page.');
})();
