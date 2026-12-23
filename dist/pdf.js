/* Minimal PDF writer: each page is one full-page JPEG on A4, so ₹ and any name render exactly as drawn. */
(function(root){
function build(pages){
  const enc=new TextEncoder(),parts=[],off=[];let len=0;
  const push=x=>{const b=typeof x==='string'?enc.encode(x):x;parts.push(b);len+=b.length};
  const obj=(n,dict,stream)=>{off[n]=len;push(n+' 0 obj\n'+dict);if(stream!==undefined){push('\nstream\n');push(stream);push('\nendstream')}push('\nendobj\n')};
  const count=3+pages.length*3;
  push('%PDF-1.4\n');push(new Uint8Array([37,226,227,207,211,10]));
  obj(1,'<</Type/Catalog/Pages 2 0 R>>');
  obj(2,`<</Type/Pages/Kids[${pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')}]/Count ${pages.length}>>`);
  pages.forEach((p,i)=>{const n=3+i*3,draw='q 595 0 0 842 0 0 cm /I Do Q';
    obj(n,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</I ${n+2} 0 R>>>>/Contents ${n+1} 0 R>>`);
    obj(n+1,`<</Length ${draw.length}>>`,draw);
    obj(n+2,`<</Type/XObject/Subtype/Image/Width ${p.w}/Height ${p.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${p.jpeg.length}>>`,p.jpeg)});
  const xref=len;push(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for(let n=1;n<count;n++)push(String(off[n]).padStart(10,'0')+' 00000 n \n');
  push(`trailer\n<</Size ${count}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF\n`);
  const out=new Uint8Array(len);let at=0;for(const b of parts){out.set(b,at);at+=b.length}return out;
}
if(typeof module!=='undefined')module.exports={build};else root.Pdf={build};
})(typeof globalThis!=='undefined'?globalThis:this);
