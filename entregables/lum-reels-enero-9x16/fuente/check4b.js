// Plano 4B animado por código (sin Wan): el check verde aparece con rebote sobre la pantalla en blanco.
// Uso: node check4b.js  ->  ../4B.mp4 (480x832, 16 fps, 33 fotogramas) y ../4B.png (fotograma final a 1080x1920)
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');const {execFileSync}=require('child_process');
(async()=>{
const b64=fs.readFileSync(path.resolve(__dirname,'base/4B.jpg')).toString('base64');
const html=`<html><body style="margin:0;background:#000"><svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="6 0 756 1344">
<image href="data:image/jpeg;base64,${b64}" width="768" height="1344"/>
<g id="c" transform="translate(394,610) scale(0)"><circle r="128" fill="#3DBE6C" stroke="#161616" stroke-width="9"/>
<path d="M-62 4 L-18 52 L66 -48" fill="none" stroke="#161616" stroke-width="44" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M-62 4 L-18 52 L66 -48" fill="none" stroke="#fff" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/></g></svg></body></html>`;
const tmp=fs.mkdtempSync('/tmp/claude-0/s/970523033261/scratchpad/lr/c4b-');
const b=await chromium.launch();
const esc=t=>{ if(t<0.35) return 0; const u=Math.min(1,(t-0.35)/0.75); return 1-Math.exp(-6.5*u)*Math.cos(11*u); };
let p=await b.newPage({viewport:{width:480,height:832},deviceScaleFactor:1}); await p.setContent(html);
for(let i=0;i<33;i++){const s=esc(i/16); await p.evaluate(s=>document.getElementById('c').setAttribute('transform',`translate(394,610) scale(${s})`),s); await p.screenshot({path:path.join(tmp,`f${String(i).padStart(3,'0')}.png`)});}
p=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1}); await p.setContent(html);
await p.evaluate(()=>document.getElementById('c').setAttribute('transform','translate(394,610) scale(1)')); await p.screenshot({path:path.resolve(__dirname,'../4B.png')});
await b.close();
execFileSync('ffmpeg',['-v','error','-y','-framerate','16','-i',path.join(tmp,'f%03d.png'),'-c:v','libx264','-crf','16','-pix_fmt','yuv420p',path.resolve(__dirname,'../4B.mp4')]);
})();
