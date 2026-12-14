const {chromium}=require('C:/Users/josel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
// Uso: node tests/native-damaged.test.cjs <carpeta con Nimbo.exe compilado>. Espacios dañados visibles y recuperables (modo --qa; reinicia Datos-pruebas de esa carpeta).
const {spawn}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const app=path.resolve(process.argv[2]),exe=path.join(app,'Nimbo.exe'),data=path.join(app,'Datos-pruebas'),boards=path.join(data,'tableros');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const board=(id,title,extra={})=>({format:'nimbo',version:1,id,title,modifiedAt:new Date().toISOString(),background:'white',grid:true,camera:{x:0,y:0,z:1},items:[{id:crypto.randomUUID(),type:'card',x:0,y:0,w:240,h:140,text:'hola',font:'Nunito',size:20,color:'auto',fill:'auto',stroke:'auto',width:2,bold:false,align:'left',locked:false}],...extra});
fs.rmSync(data,{recursive:true,force:true});fs.mkdirSync(boards,{recursive:true});
const ids={ok:crypto.randomUUID(),broken:crypto.randomUUID(),numeric:crypto.randomUUID(),moved:crypto.randomUUID(),garbage:crypto.randomUUID()};
const put=(id,value,suffix='')=>fs.writeFileSync(path.join(boards,id+'.nimbo'+suffix),typeof value==='string'?value:JSON.stringify(value));
put(ids.ok,board(ids.ok,'Sano'));
put(ids.broken,JSON.stringify(board(ids.broken,'Plan "roto"')).slice(0,180));put(ids.broken,board(ids.broken,'Plan "roto"'),'.bak');
put(ids.numeric,board(ids.numeric,12345));
put(ids.moved,board(crypto.randomUUID(),'Copiado a mano'));
put(ids.garbage,'\u0000\u0001 basura');
fs.writeFileSync(path.join(boards,'notas.nimbo'),'no es mío');
(async()=>{const proc=spawn(exe,['--qa'],{cwd:app,windowsHide:true,stdio:'ignore'});let browser,page;try{
 for(let i=0;i<200;i++){try{browser=await chromium.connectOverCDP('http://127.0.0.1:9234');break;}catch{await wait(250);}}
 const context=browser.contexts()[0];for(let i=0;i<100;i++){page=context.pages().find(p=>p.url().includes('nimbo.local'));if(page)break;await wait(200);}
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.waitForFunction(()=>document.querySelectorAll('#library .board-card').length>=5);
 assert.equal(await page.locator('#library .board-card').count(),5,'Los 5 tableros con nombre GUID aparecen; los ajenos no');
 assert.equal(await page.locator('.board-card.damaged').count(),2);
 const text=await page.textContent('#library');assert.match(text,/Plan "roto"/);assert.match(text,/Espacio sin nombre/);assert.match(text,/Sin título/);assert.match(text,/Copiado a mano/);
 assert.equal(await page.locator(`[data-recover="${ids.broken}"]`).count(),1);assert.equal(await page.locator(`[data-recover="${ids.garbage}"]`).count(),0);
 await page.click(`[data-open="${ids.moved}"]`);await page.waitForFunction(()=>Nimbo.snapshot());assert.equal(await page.evaluate(()=>Nimbo.snapshot().id),ids.moved,'El id se repara con el nombre del archivo');await page.click('[data-action="home"]');
 await page.click(`[data-open="${ids.numeric}"]`);await page.waitForFunction(()=>Nimbo.snapshot());await page.click('[data-action="home"]');
 await page.screenshot({path:path.join(app,'biblioteca-danada.png')});
 await page.click(`[data-recover="${ids.broken}"]`);await page.waitForFunction(()=>Nimbo.snapshot()?.title.includes('recuperado'));
 const rec=await page.evaluate(()=>Nimbo.snapshot());assert.equal(rec.title,'Plan "roto" · recuperado');assert.notEqual(rec.id,ids.broken);assert.equal(rec.items.length,1);
 assert.equal(fs.readFileSync(path.join(boards,ids.broken+'.nimbo'),'utf8').length,180,'El archivo dañado no se toca');
 await page.click('[data-action="home"]');await page.click(`[data-delete="${ids.garbage}"]`);await page.click('#confirm-delete');await page.waitForSelector('#trash-button:not([hidden])');
 assert.ok(fs.existsSync(path.join(data,'papelera',ids.garbage+'.nimbo')));assert.equal(await page.locator('.board-card.damaged').count(),1);
 assert.deepEqual(errors,[]);console.log('ERROR 4 OK: dañados visibles, título rescatado, recuperar .bak como copia, id reparado, título no textual, papelera.');
}finally{try{await page?.evaluate(()=>Nimbo.prepareClose());}catch{}await Promise.race([new Promise(r=>proc.once('exit',r)),wait(6000)]);if(proc.exitCode===null)proc.kill();await browser?.close().catch(()=>{});}})().catch(e=>{console.error(e);process.exitCode=1;});
