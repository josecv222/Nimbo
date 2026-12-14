const {chromium}=require('C:/Users/josel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {spawn}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),info=JSON.parse(fs.readFileSync(process.env.NIMBO_PACKAGE_INFO||path.join(root,'qa/Paquete-portable-1.3.1/informacion.json'),'utf8'));
const sandbox=path.join(root,'qa/Portable verificado '+Date.now()),cache=path.join(sandbox,info.cacheFolder);
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function open(exe){
 const child=spawn(exe,['--qa'],{cwd:root,windowsHide:true,stdio:'ignore',env:{...process.env,NIMBO_PORTABLE_TEST_ROOT:sandbox,
  DOTNET_ROOT:path.join(root,'qa/NET ausente'),DOTNET_ROOT_X64:path.join(root,'qa/NET ausente'),DOTNET_MULTILEVEL_LOOKUP:'0',
  WEBVIEW2_BROWSER_EXECUTABLE_FOLDER:path.join(root,'qa/Motor ausente'),
  DOTNET_BUNDLE_EXTRACT_BASE_DIR:path.join(root,'qa/Runtime portable verificado')}});
 let browser;
 for(let i=0;i<240;i++){if(child.exitCode!==null)throw Error('El EXE cerró antes de abrir: '+fs.readFileSync(path.join(sandbox,'inicio-portable-error.txt'),'utf8'));try{browser=await chromium.connectOverCDP('http://127.0.0.1:9234');break;}catch{await delay(250);}}
 assert.ok(browser,'El EXE debe abrir por sí mismo');
 assert.ok(browser.version().startsWith(info.runtime),'Debe usar el motor empaquetado: '+browser.version());
 const context=browser.contexts()[0];let page;
 for(let i=0;i<100;i++){page=context.pages().find(p=>p.url().includes('nimbo.local'));if(page)break;await delay(100);}
 assert.ok(page);await page.waitForFunction(()=>window.Nimbo&&document.querySelector('#library').children.length>0);
 assert.equal((await page.evaluate(()=>Nimbo.qa.bridge('qaInfo'))).root,path.normalize(cache)+path.sep);
 return {child,browser,page};
}
async function close(session){
 await session.page.evaluate(()=>Nimbo.prepareClose());
 for(let i=0;i<100&&session.child.exitCode===null;i++)await delay(100);
 assert.notEqual(session.child.exitCode,null,'El EXE portátil debe terminar cuando cierra Nimbo en QA');
 await session.browser.close().catch(()=>{});
 await delay(500);
}
async function main(){
 let session;
 try{
  session=await open(info.exe);
  if(info.version?.startsWith('1.4.'))await require('./navigation.check.cjs')(session.page,session.browser.contexts()[0]);
  await session.page.evaluate(()=>Nimbo.qa.newSpace(true));await session.page.locator('#title').fill('Mi tablero trasladado');await session.page.evaluate(()=>Nimbo.qa.save());
  const original=await session.page.evaluate(()=>Nimbo.snapshot());
  const hardware=await session.page.evaluate(()=>Nimbo.qa.bridge('penDevices'));assert.equal(hardware.offlineInstaller,info.wacomInstallerIncluded!==false);
  assert.ok(fs.existsSync(path.join(cache,'Motor/msedgewebview2.exe')));
  await close(session);session=null;
  const stamp=fs.statSync(path.join(cache,'.listo')).mtimeMs;
  const sent=path.join(root,'qa/Archivo enviado a otra PC');fs.mkdirSync(sent,{recursive:true});const renamed=path.join(sent,'Abrir Nimbo.exe');fs.copyFileSync(info.exe,renamed);
  session=await open(renamed);await session.page.locator(`[data-open="${original.id}"]`).click();await session.page.waitForFunction(()=>Nimbo.snapshot()!=null);
  assert.equal((await session.page.evaluate(()=>Nimbo.snapshot())).title,original.title);assert.equal(fs.statSync(path.join(cache,'.listo')).mtimeMs,stamp,'Reabrir debe reutilizar el motor');
  await close(session);session=null;
  // A truncated extracted engine must be recovered from the one delivered EXE.
  // Windows can retain the engine briefly after its last window closes.
  for(let i=0;;i++){
   try{fs.writeFileSync(path.join(cache,'Motor/msedgewebview2.exe'),Buffer.alloc(0));break;}
   catch(e){if(!['EBUSY','EPERM'].includes(e.code)||i>=80)throw e;await delay(250);}
  }
  const saved=path.join(sandbox,'Datos');fs.mkdirSync(saved,{recursive:true});fs.writeFileSync(path.join(saved,'respaldo.nimbo'),JSON.stringify(original));
  session=await open(renamed);assert.ok(fs.statSync(path.join(cache,'Motor/msedgewebview2.exe')).size>1_000_000);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(saved,'respaldo.nimbo'),'utf8')),original,'Reparar el motor debe preservar los datos del usuario');
  const previous=fs.readdirSync(sandbox).find(n=>n.startsWith(info.cacheFolder+'.anterior-'));assert.ok(previous);
  assert.ok(fs.existsSync(path.join(sandbox,previous,'Datos-pruebas/tableros',original.id+'.nimbo')),'La extracción anterior debe permanecer recuperable');
  await close(session);session=null;
  console.log('PORTABLE OK: un EXE, apertura en frío sin runtimes externos, motor fijo '+info.runtime+', instalador Wacom '+(hardware.offlineInstaller?'incluido':'omitido')+', traslado y cambio de nombre, reapertura con tablero guardado y reparación sin borrar datos.');
 }finally{if(session){await close(session).catch(()=>session.child.kill());}}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
