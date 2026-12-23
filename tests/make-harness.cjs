const fs=require('fs');let h=fs.readFileSync(__dirname+'/../out/roadbook.html','utf8');
fs.writeFileSync(__dirname+'/../out/harness.html',h.replace('<!--x-->','').replace('<script>','<script>'+fs.readFileSync(__dirname+'/shim.js','utf8')+'</script><script>'));
