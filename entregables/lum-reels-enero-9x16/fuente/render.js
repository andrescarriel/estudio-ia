// Uso: node render.js <id> [...]  ->  ../<id>.png a 1080x1920
const {chromium}=require('playwright');const path=require('path');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
for(const n of process.argv.slice(2)){await p.goto('file://'+path.resolve(__dirname,n+'.svg'));await p.waitForTimeout(200);await p.screenshot({path:path.resolve(__dirname,'..',n+'.png')});}await b.close()})();
