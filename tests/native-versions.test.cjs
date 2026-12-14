const {chromium}=require('C:/Users/josel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
// Uso: node tests/native-versions.test.cjs <carpeta con Nimbo.exe compilado>. Versiones automáticas y papelera (modo --qa).
const {spawn}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const app=path.resolve(process.argv[2]),exe=path.join(app,'Nimbo.exe'),data=path.join(app,'Datos-pruebas');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function session(fn){const proc=spawn(exe,['--qa'],{cwd:app,windowsHide:true,stdio:'ignore'});let browser,page;try{for(let i=0;i<200;i++){try{browser=await chromium.connectOverCDP('http://127.0.0.1:9234');break;}catch{await wait(250);}}
 const context=browser.contexts()[0];for(let i=0;i<100;i++){page=context.pages().find(p=>p.url().includes('nimbo.local'));if(page)break;await wait(200);}
 await page.waitForFunction(()=>window.Nimbo&&document.querySelector('#library'));await wait(500);return await fn(page);}
 finally{try{await page?.evaluate(()=>Nimbo.prepareClose());}catch{}await Promise.race([new Promise(r=>proc.once('exit',r)),wait(6000)]);if(proc.exitCode===null)proc.kill();await browser?.close().catch(()=>{});await wait(800);}}
(async()=>{
 const id=await session(async page=>{return page.evaluate(async()=>{await Nimbo.qa.newSpace();Nimbo.qa.add('card',0,0,{text:'uno'});await Nimbo.qa.save();return Nimbo.snapshot().id;});});
 const versions=path.join(data,'versiones',id);
 assert.ok(!fs.existsSync(versions)||fs.readdirSync(versions).length===0,'Un tablero nuevo no crea versiones inmediatas');
 await session(async page=>{
  await page.click(`[data-open="${id}"]`);await page.waitForFunction(()=>Nimbo.snapshot());
  const r=await page.evaluate(async()=>{Nimbo.qa.add('card',300,0,{text:'dos'});await Nimbo.qa.save();Nimbo.qa.add('card',600,0,{text:'tres'});await Nimbo.qa.save();return Nimbo.snapshot().items.length;});assert.equal(r,3);
  assert.equal(fs.readdirSync(versions).length,1,'Solo una versión por sesión/10 min');
  const listed=await page.evaluate(id=>Nimbo.qa.bridge('listVersions',{id}),id);assert.equal(listed.length,1);
  const old=await page.evaluate(([id,name])=>Nimbo.qa.bridge('loadVersion',{id,name}),[id,listed[0].name]);assert.equal(old.items.length,1,'La versión conserva el estado anterior a la sesión');
  await assert.rejects(page.evaluate(id=>Nimbo.qa.bridge('loadVersion',{id,name:'..\..\preferencias.json'}),id));
  // UI: open version as a new space
  await page.click('[data-action="home"]');await page.click(`[data-versions="${id}"]`);await page.click('[data-version]');await page.waitForFunction(()=>Nimbo.snapshot()?.title.includes('versión'));
  const copy=await page.evaluate(()=>({id:Nimbo.snapshot().id,n:Nimbo.snapshot().items.length}));assert.notEqual(copy.id,id);assert.equal(copy.n,1);
  // UI: delete original -> trash -> restore
  await page.click('[data-action="home"]');await page.click(`[data-delete="${id}"]`);await page.click('#confirm-delete');await page.waitForSelector('#trash-button:not([hidden])');
  assert.ok(fs.existsSync(path.join(data,'papelera',id+'.nimbo')));assert.ok(!fs.existsSync(path.join(data,'tableros',id+'.nimbo')));
  assert.match(await page.textContent('#trash-button'),/Papelera · 1/);
  await page.click('[data-action="trash"]');await page.click(`[data-restore="${id}"]`);await page.waitForSelector(`[data-open="${id}"]`);
  assert.ok(fs.existsSync(path.join(data,'tableros',id+'.nimbo')));const restored=JSON.parse(fs.readFileSync(path.join(data,'tableros',id+'.nimbo'),'utf8'));assert.equal(restored.items.length,3);
  // UI: delete again -> permanent delete removes file and versions
  await page.click('[data-action="close-modal"]').catch(()=>{});await page.keyboard.press('Escape');
  await page.click(`[data-delete="${id}"]`);await page.click('#confirm-delete');await page.waitForSelector('#trash-button:not([hidden])');
  await page.click('[data-action="trash"]');await page.click(`[data-forever="${id}"]`);await page.click(`[data-forever="${id}"]`);await wait(800);
  assert.ok(!fs.existsSync(path.join(data,'papelera',id+'.nimbo')));assert.ok(!fs.existsSync(versions));
  assert.ok(await page.isHidden('#trash-button'));
 });
 console.log('ERROR 3 OK: versión por sesión, carga segura, abrir como copia, papelera, restaurar y eliminar definitivamente.');
})().catch(e=>{console.error(e);process.exitCode=1;});
