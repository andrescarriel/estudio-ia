// Uso: node construir.js <carpeta-fotos> <carpeta-fuentes(node_modules/@fontsource)> <carpeta-audio> <carpeta-trabajo> <salida.mp4> [t0 t1]
// Renderiza plantilla.html cuadro a cuadro (1080x1920, 30 fps) y mezcla las voces. Sin música.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{spawn,execFileSync}=require('child_process');
const [fotos,fonts,audio,work,out,T0,T1]=process.argv.slice(2);
(async()=>{
  const cfg=JSON.parse(fs.readFileSync(path.join(__dirname,'escenas.json'),'utf8'));
  fs.mkdirSync(path.join(work,'blur'),{recursive:true});
  for(let n=1;n<=13;n++){const f=`f${String(n).padStart(2,'0')}.jpg`,o=path.join(work,'blur',f);
    if(!fs.existsSync(o))execFileSync('ffmpeg',['-nostdin','-v','error','-y','-i',path.join(fotos,f),'-vf','scale=-2:516,crop=290:516,gblur=sigma=9,eq=brightness=-0.08:saturation=1.25,scale=1160:2064',o])}
  let t=0;const pistas=[];
  for(const s of cfg.escenas){s._t0=t;
    for(const k of ['audio','voz']){ if(!s[k])continue; const mp3=path.join(audio,`navidad-${s[k]}.mp3`); if(fs.existsSync(mp3)){pistas.push({f:mp3,at:t+0.35});
      const al=path.join(audio,`navidad-${s[k]}.alineacion.json`); if(fs.existsSync(al)&&!s.ty)s.al=JSON.parse(fs.readFileSync(al,'utf8'))}}
    t+=s.d}
  const total=t,fps=cfg.fps;
  const html=fs.readFileSync(path.join(__dirname,'plantilla.html'),'utf8').replace('__CFG__',JSON.stringify(cfg))
    .replace(/FONTS\//g,'file://'+path.resolve(fonts)+'/').replace(/FOTOS\//g,'file://'+path.resolve(fotos)+'/').replace(/BLUR\//g,'file://'+path.resolve(work,'blur')+'/');
  const page=path.join(work,'pagina.html');fs.writeFileSync(page,html);
  const b=await chromium.launch(),p=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
  await p.goto('file://'+page);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(800);
  for(let i=0;i<3;i++){await p.evaluate(x=>window.render(x),i*7);await p.waitForTimeout(150)} // calienta fuentes e imágenes
  const a=T0?+T0:0,z=T1?+T1:total;
  const silent=path.join(work,'mudo.mp4');
  const ff=spawn('ffmpeg',['-nostdin','-v','error','-y','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','-','-c:v','libx264','-pix_fmt','yuv420p','-crf','18','-preset','medium','-r',String(fps),silent],{stdio:['pipe','inherit','inherit']});
  const n0=Math.round(a*fps),n1=Math.round(z*fps);
  for(let i=n0;i<n1;i++){await p.evaluate(x=>window.render(x),i/fps);const buf=await p.screenshot({type:'jpeg',quality:92});
    if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));
    if(i%150===0)console.log('cuadro',i,'/',n1)}
  ff.stdin.end();await new Promise(r=>ff.on('close',r));await b.close();
  if(T0){fs.copyFileSync(silent,out);return}
  const args=['-nostdin','-v','error','-y','-i',silent,'-f','lavfi','-t',String(total),'-i','anullsrc=r=44100:cl=stereo'];
  pistas.forEach(x=>args.push('-i',x.f));
  const fl=pistas.map((x,i)=>`[${i+2}:a]adelay=${Math.round(x.at*1000)}:all=1,loudnorm=I=-15:TP=-1.5:LRA=11,aresample=44100[a${i}]`).join(';');
  const mix=`${fl}${fl?';':''}[1:a]${pistas.map((_,i)=>`[a${i}]`).join('')}amix=inputs=${pistas.length+1}:normalize=0:duration=first[m]`;
  args.push('-filter_complex',mix,'-map','0:v','-map','[m]','-c:v','copy','-c:a','aac','-b:a','192k','-t',String(total),out);
  execFileSync('ffmpeg',args);console.log('listo',out,total,'s');
})();
