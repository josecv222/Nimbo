// Medidor de rendimiento de Nimbo (modo navegador, Edge headless). Uso: node scripts/medir-rendimiento.cjs web [300,1500,4000]
// Crea tableros sintéticos y mide abrir, ver todo, desplazar, zoom, arrastrar, escribir, dibujar, guardar, exportar y volver al inicio.
const {chromium}=require('C:/Users/josel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const web=path.resolve(process.argv[2]),sizes=(process.argv[3]||'300,1500,4000').split(',').map(Number);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const server=http.createServer((req,res)=>{const f=path.resolve(web,'.'+new URL(req.url,'http://l').pathname);if(!f.startsWith(web)||!fs.existsSync(f)){res.writeHead(404).end();return;}res.setHeader('Content-Type',{'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.ttf':'font/ttf'}[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-gpu-vsync','--disable-frame-rate-limit']});
 const results={};
 for(const n of sizes){
  const page=await browser.newPage({viewport:{width:1440,height:900}});const cdp=await page.context().newCDPSession(page);await cdp.send('Performance.enable');
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);await page.waitForFunction(()=>window.Nimbo);
  const metrics=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
  // Mide una operación: tiempo total, desglose de CPU del renderer e intervalos entre fotogramas.
  const measure=async(name,fn)=>{await page.evaluate(()=>{window.__frames=[];let last=performance.now();const tick=t=>{window.__frames.push(t-last);last=t;if(window.__sampling)requestAnimationFrame(tick);};window.__sampling=true;requestAnimationFrame(tick);});
   const a=await metrics(),t0=Date.now();await fn();await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));const wall=Date.now()-t0,b=await metrics();
   const frames=await page.evaluate(()=>{window.__sampling=false;return window.__frames.slice(1);});frames.sort((x,y)=>x-y);
   const d=k=>Math.round((b[k]-a[k])*1000);
   (results[n]??={})[name]={ms:wall,script:d('ScriptDuration'),estilos:d('RecalcStyleDuration'),maquetacion:d('LayoutDuration'),tarea:d('TaskDuration'),fotogramas:frames.length,p50:+(frames[Math.floor(frames.length*.5)]||0).toFixed(1),p95:+(frames[Math.floor(frames.length*.95)]||0).toFixed(1),largos:frames.filter(f=>f>50).length};};
  // Tablero sintético: casillas/notas con texto, listas, conexiones y trazos de lápiz de 400 puntos.
  const info=await page.evaluate(async n=>{await Nimbo.qa.newSpace();const b=Nimbo.snapshot();b.items=[];const u=()=>crypto.randomUUID(),base={font:'Nunito',size:20,color:'auto',fill:'auto',stroke:'auto',width:2,bold:false,align:'left',locked:false};const nodes=[];
   for(let i=0;i<n;i++){const id=u(),note=i%3===0;nodes.push(id);b.items.push({...base,id,type:note?'note':'card',x:(i%60)*300,y:Math.floor(i/60)*220,w:240,h:140,text:'Idea número '+i+'\nCon una segunda línea de texto',fill:note?'#fff0b5':'auto'});}
   for(let i=0;i<Math.ceil(n/50);i++){const id=u();nodes.push(id);b.items.push({...base,id,type:'list',x:(i%10)*600,y:-900-Math.floor(i/10)*400,w:520,h:46+34+5*36+34,text:'Lista '+i,cols:['Tarea','Estado','Notas'],rows:Array.from({length:5},(_,r)=>({cells:['Paso '+r,'Pendiente','Algo'],done:r%2===0})),check:true});}
   for(let i=1;i<Math.ceil(n/2);i++)b.items.push({...base,id:u(),type:'connector',x:0,y:0,w:1,h:1,text:'',from:nodes[i-1],to:nodes[i],fromSide:'auto',toSide:'auto',fromOffset:.5,toOffset:.5,curve:true,routing:'curve',dash:'solid',startArrow:false,arrow:true});
   for(let i=0;i<Math.ceil(n/10);i++){const pts=Array.from({length:400},(_,k)=>[k*1.5,Math.sin(k/15)*40+40,.3+.5*Math.abs(Math.sin(k/30))]);b.items.push({...base,id:u(),type:'stroke',x:(i%30)*620,y:4000+Math.floor(i/30)*200,w:600,h:80,baseW:600,baseH:80,points:pts,pressure:true,width:4});}
   window.__board=b;return {items:b.items.length,jsonMB:+(JSON.stringify(b).length/1e6).toFixed(2)};},n);
  results[n]={tablero:info};
  await measure('abrir',()=>page.evaluate(()=>Nimbo.qa.openBoard(window.__board)));
  results[n].nodosSVG=await page.evaluate(()=>document.querySelectorAll('#objects *').length);
  await measure('ver todo',()=>page.evaluate(()=>Nimbo.qa.fit()));
  await page.evaluate(()=>{const c=Nimbo.snapshot().camera;Nimbo.qa.zoom?.(1);});
  // Desplazar con la mano (60 movimientos)
  await page.evaluate(()=>Nimbo.qa.setTool('hand'));
  await measure('desplazar',async()=>{await page.mouse.move(700,500);await page.mouse.down();for(let i=0;i<60;i++)await page.mouse.move(700-i*6,500-i*3);await page.mouse.up();});
  // Zoom con Ctrl+rueda (20 pasos)
  await measure('zoom rueda',async()=>{await page.mouse.move(700,450);await page.keyboard.down('Control');for(let i=0;i<20;i++)await page.mouse.wheel(0,i<10?-60:60);await page.keyboard.up('Control');});
  // Arrastrar una casilla (60 movimientos) a zoom 100 %
  await page.evaluate(()=>{Nimbo.qa.setTool('select');const b=Nimbo.snapshot();const o=b.items.find(i=>i.type==='card');const c=b.camera;window.__card=o.id;});
  await page.evaluate(()=>Nimbo.qa.fit());
  const target=await page.evaluate(()=>{const o=Nimbo.snapshot().items.find(i=>i.id===window.__card),c=Nimbo.snapshot().camera;Nimbo.snapshot();return {x:c.x+(o.x+120)*c.z,y:84+c.y+(o.y+70)*c.z,vis:true};});
  await page.evaluate(id=>{const o=Nimbo.snapshot().items.find(i=>i.id===id);},'x');
  // Centrar la casilla en pantalla
  await page.evaluate(()=>{const o=Nimbo.snapshot().items.find(i=>i.id===window.__card);const b=Nimbo.snapshot();});
  await page.evaluate(()=>{const id=window.__card;Nimbo.qa.select([id]);});
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));const pos=await page.evaluate(()=>{const pick=Nimbo.snapshot().items.filter(i=>i.type==='card').map(i=>[i.id,document.querySelector(`#objects [data-id="${i.id}"]`)?.getBoundingClientRect()]).find(([id,r])=>r&&r.x+r.width/2>250&&r.x+r.width/2<1150&&r.y+r.height/2>200&&r.y+r.height/2<800);if(pick){window.__card=pick[0];Nimbo.qa.select([pick[0]]);}const n=document.querySelector(`#objects [data-id="${window.__card}"]`).getBoundingClientRect();return {x:n.x+n.width/2,y:n.y+n.height/2,ok:n.width>0&&n.x>0&&n.x<1400&&n.y>84&&n.y<880};});
  if(pos.ok)await measure('arrastrar casilla',async()=>{await page.mouse.move(pos.x,pos.y);await page.mouse.down();for(let i=0;i<60;i++)await page.mouse.move(pos.x+i*3,pos.y+i*2);await page.mouse.up();});
  // Arrastrar 50 objetos seleccionados
  await page.evaluate(()=>{const ids=Nimbo.snapshot().items.filter(i=>i.type==='card').slice(0,50).map(i=>i.id);Nimbo.qa.select(ids);});
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));const pos2=await page.evaluate(()=>{const n=document.querySelector(`#objects [data-id="${window.__card}"]`).getBoundingClientRect();return {x:n.x+n.width/2,y:n.y+n.height/2,ok:n.width>0&&n.x>0&&n.x<1400&&n.y>84&&n.y<880};});
  if(pos2.ok)await measure('arrastrar 50',async()=>{await page.mouse.move(pos2.x,pos2.y);await page.mouse.down();for(let i=0;i<60;i++)await page.mouse.move(pos2.x-i*3,pos2.y-i*2);await page.mouse.up();});
  // Escribir 40 caracteres en una casilla
  await page.evaluate(()=>{Nimbo.qa.select([]);});await page.locator(`#objects [data-id="${await page.evaluate(()=>window.__card)}"]`).dispatchEvent('dblclick');
  await measure('escribir 40 letras',async()=>{for(let i=0;i<40;i++)await page.keyboard.type('a');});await page.keyboard.press('Escape');
  // Dibujar un trazo de 300 puntos con el ratón
  await page.evaluate(()=>{Nimbo.qa.setTool('pen');});
  await measure('dibujar trazo',async()=>{await page.mouse.move(400,300);await page.mouse.down();for(let i=0;i<300;i++)await page.mouse.move(400+i*2,300+Math.sin(i/10)*60);await page.mouse.up();});
  await page.evaluate(()=>Nimbo.qa.setTool('select'));
  // Guardar (IndexedDB) y tamaño serializado
  await measure('guardar',()=>page.evaluate(()=>Nimbo.qa.save()));
  results[n].stringifyMs=await page.evaluate(()=>{const t=performance.now();JSON.stringify(Nimbo.snapshot());return Math.round(performance.now()-t);});
  // Exportar PNG
  if(n<=1500){const dl=page.waitForEvent('download').catch(()=>null);await measure('exportar PNG',()=>page.evaluate(()=>Nimbo.qa.exportFile('png')));await dl;}
  // Volver al inicio con la biblioteca
  await measure('volver al inicio',async()=>{await page.locator('[data-action="home"]').click();await page.waitForSelector('#home:not([hidden])');});
  results[n].errores=errors;
  await page.close();
 }
 console.log(JSON.stringify(results,null,1));await browser.close();server.close();
})().catch(e=>{console.error(e);process.exit(1);});
