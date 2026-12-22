// Uso: node texturas.js <node_modules/@fontsource> <carpeta-salida>   → factura impresa y pantallas del app en PNG
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const [F,O]=process.argv.slice(2);
const cara=(n,d,pesos)=>pesos.map(w=>`@font-face{font-family:"${n}";font-weight:${w};src:url(file://${path.resolve(F)}/${d}/files/${d}-latin-${w}-normal.woff2)}`).join('');
(async()=>{
  fs.mkdirSync(O,{recursive:true});
  const css=cara('Poppins','poppins',[500,600,700,800])+cara('IBM Plex Mono','ibm-plex-mono',[600,700]);
  fs.writeFileSync(path.join(O,'fuentes.css'),css);
  const hoja=path.join(O,'texturas.html');
  fs.writeFileSync(hoja,fs.readFileSync(path.join(__dirname,'texturas.html'),'utf8').replace('/*FUENTES*/',css));
  const b=await chromium.launch(),p=await b.newPage({viewport:{width:900,height:2400}});
  p.on('pageerror',e=>{console.error(e);process.exit(1)});
  await p.goto('file://'+hoja);
  for(const n of await p.evaluate(()=>window.NOMBRES)){
    await p.evaluate(k=>window.ver(k),n);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(150);
    await p.locator('#'+n).screenshot({path:path.join(O,n+'.png')});
  }
  await b.close();
})();
