// Uso: node render.js <pagina.html> <carpeta-salida> <total-cuadros> <fps> [cuadro,cuadro,...]
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const [pag,sal,N,fps,sueltos]=process.argv.slice(2);
(async()=>{
  fs.mkdirSync(sal,{recursive:true});
  const lista=sueltos?sueltos.split(',').map(Number):[...Array(+N).keys()];
  let k=0;
  await Promise.all([...Array(lista.length<40?1:4)].map(async()=>{
    const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}); // un navegador por página: cada uno tiene su proceso gráfico
    const p=await b.newPage({viewport:{width:1080,height:1920}});
    p.on('pageerror',e=>{console.error(String(e));process.exit(1)});
    await p.goto('file://'+pag);await p.evaluate(()=>document.fonts.ready);
    await p.evaluate(()=>Promise.all([500,600,700,800].map(w=>document.fonts.load(w+' 40px Poppins','LÜM ÷'))));
    await p.evaluate(()=>window.render(0));await p.waitForTimeout(300);
    while(k<lista.length){const i=lista[k++];await p.evaluate(x=>window.render(x),i/+fps+.001);await p.screenshot({path:path.join(sal,String(i).padStart(5,'0')+'.jpg'),type:'jpeg',quality:94})}
    await b.close();
  }));
})().catch(e=>{console.error(String(e));process.exit(1)});
