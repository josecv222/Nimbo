const {chromium}=require('C:/Users/josel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const web=path.resolve(__dirname,'../web');
// Lista (tabla) y estilos de conexión: crear, escribir con Enter/Tab, casillas, deshacer, conectar nota/lista/casilla/texto,
// barra flotante (codo, discontinua, puntas, grosor, color), seguir al mover, reabrir y exportar PNG.
async function main(){
 const server=http.createServer((req,res)=>{const file=path.resolve(web,'.'+new URL(req.url,'http://local').pathname);if(!file.startsWith(web+path.sep)||!fs.existsSync(file)){res.writeHead(404).end();return;}res.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.ttf':'font/ttf'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({channel:'msedge',headless:true}),page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{
await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);await page.waitForFunction(()=>window.Nimbo);
await page.evaluate(()=>Nimbo.qa.newSpace());
// Crear lista con la herramienta (tecla B) y clic en el lienzo
await page.keyboard.press('b');assert.equal(await page.locator('[data-tool="list"]').getAttribute('aria-pressed'),'true');
await page.mouse.click(520,300);await page.waitForTimeout(150);await page.waitForFunction(()=>document.querySelector('#objects [data-id]'));/* espera a que el lienzo dibuje la lista (Edge headless puede retrasar el primer fotograma) */
let list=await page.evaluate(()=>Nimbo.snapshot().items.find(o=>o.type==='list'));assert.ok(list,'se creó la lista');assert.equal(list.rows.length,3);
// Se abre editando el título: escribir, Enter pasa al encabezado
await page.keyboard.type('Plan de la semana');await page.keyboard.press('Enter');await page.keyboard.type('Tarea');await page.keyboard.press('Tab');await page.keyboard.type('Detalle');await page.keyboard.press('Enter');
await page.keyboard.type('Diseñar');await page.keyboard.press('Enter');await page.keyboard.type('Programar');await page.keyboard.press('Enter');await page.keyboard.type('Probar');await page.keyboard.press('Enter');await page.keyboard.type('Publicar');await page.keyboard.press('Escape');
list=await page.evaluate(()=>Nimbo.snapshot().items.find(o=>o.type==='list'));
assert.equal(list.text,'Plan de la semana');assert.deepEqual(list.cols.slice(0,2),['Tarea','Detalle']);assert.deepEqual(list.rows.map(r=>r.cells[1]),['Diseñar','Programar','Probar','Publicar']);assert.equal(list.rows.length,4,'Enter en la última fila crea otra');assert.equal(list.h,46+34+4*36+34);
// Marcar casilla de la fila 1 con un clic
await page.evaluate(()=>Nimbo.qa.setTool('select'));await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));const box=await page.evaluate(id=>{const o=Nimbo.snapshot().items.find(i=>i.id===id),c=Nimbo.snapshot().camera;return {x:c.x+(o.x+19)*c.z,y:84+c.y+(o.y+46+34+18)*c.z};},list.id);
await page.mouse.click(box.x,box.y);list=await page.evaluate(()=>Nimbo.snapshot().items.find(o=>o.type==='list'));assert.equal(list.rows[0].done,true);
await page.keyboard.press('Control+z');list=await page.evaluate(()=>Nimbo.snapshot().items.find(o=>o.type==='list'));assert.equal(list.rows[0].done,false,'deshacer la casilla');await page.keyboard.press('Control+y');
// Conectar nota → lista, lista → casilla (codo), texto → lista (punteado)
const ids=await page.evaluate(lid=>{const note=Nimbo.qa.add('note',60,120,{w:220,h:150,text:'Idea suelta'}),card=Nimbo.qa.add('card',1200,180,{w:240,h:150,text:'Entrega final'}),text=Nimbo.qa.add('text',560,620,{w:260,h:60,text:'Notas de apoyo'});
 const link=(from,fs,to,ts,extra)=>Nimbo.qa.add('connector',0,0,{w:1,h:1,from,fromSide:fs,to,toSide:ts,fromOffset:.5,toOffset:.5,arrow:true,curve:false,routing:'straight',dash:'solid',width:2,...extra});
 return {note,card,text,a:link(note,'right',lid,'left',{routing:'curve',curve:true}),b:link(lid,'right',card,'left',{}),c:link(text,'top',lid,'bottom',{dash:'dotted'})};},list.id);
await page.evaluate(()=>Nimbo.qa.fit());await page.waitForTimeout(200);
// Seleccionar la conexión lista→casilla y usar la barra flotante
await page.evaluate(id=>Nimbo.qa.select([id]),ids.b);await page.waitForTimeout(150);assert.ok(await page.locator('#edge-bar').isVisible(),'barra flotante visible');
await page.locator('#edge-bar [data-edge-prop="routing"][data-value="elbow"]').click();await page.locator('#edge-bar [data-edge-prop="dash"][data-value="dashed"]').click();await page.locator('#edge-bar [data-edge-prop="startArrow"]').click();await page.locator('#edge-bar [data-edge-prop="width"]').last().click();await page.locator('#edge-bar [data-edge-prop="color"][data-value="#628ec4"]').click();
let edge=await page.evaluate(id=>Nimbo.snapshot().items.find(o=>o.id===id),ids.b);assert.deepEqual([edge.routing,edge.dash,edge.startArrow,edge.width,edge.color,edge.curve],['elbow','dashed',true,3,'#628ec4',false]);
await page.waitForTimeout(250);
// Mover la lista: las conexiones siguen a sus lados
const before=await page.evaluate(id=>document.querySelector(`#objects [data-id="${id}"] .connector-visible`).getAttribute('d'),ids.b);
await page.evaluate(id=>{Nimbo.qa.select([id]);},list.id);const lb=await page.locator(`#objects [data-id="${list.id}"]`).boundingBox();await page.mouse.move(lb.x+lb.width/2,lb.y+12);await page.mouse.down();await page.mouse.move(lb.x+lb.width/2+40,lb.y+70,{steps:5});await page.mouse.up();
const after=await page.evaluate(id=>document.querySelector(`#objects [data-id="${id}"] .connector-visible`).getAttribute('d'),ids.b);assert.notEqual(before,after,'la conexión siguió a la lista');

// Guardar, volver a abrir y validar
await page.evaluate(()=>Nimbo.qa.save());const id=await page.evaluate(()=>Nimbo.snapshot().id);await page.locator('[data-action="home"]').click();await page.locator(`[data-open="${id}"]`).click();await page.waitForFunction(()=>Nimbo.snapshot());
const reopened=await page.evaluate(()=>Nimbo.snapshot());const l2=reopened.items.find(o=>o.type==='list'),e2=reopened.items.find(o=>o.id===ids.b);assert.equal(l2.rows[0].done,true);assert.equal(e2.routing,'elbow');assert.equal(reopened.items.find(o=>o.id===ids.c).dash,'dotted');
// Exportar PNG
const [download]=await Promise.all([page.waitForEvent('download'),page.evaluate(()=>Nimbo.qa.exportFile('png'))]);assert.ok((await download.path())&&fs.statSync(await download.path()).size>5000,'PNG exportado');
// Uso sencillo: clic para escribir en una lista seleccionada, botones + y ×, y panel de nombres.
 await page.locator('[data-action="home"]').click();await page.evaluate(()=>Nimbo.qa.newSpace());const L=await page.evaluate(()=>{const id=Nimbo.qa.add('list',200,150,{});Nimbo.qa.setTool('select');return id;});
 const at=(dx,dy)=>page.evaluate(([id,dx,dy])=>{const o=Nimbo.snapshot().items.find(i=>i.id===id),c=Nimbo.snapshot().camera,r=document.querySelector('#viewport').getBoundingClientRect();return {x:r.left+c.x+(o.x+(dx<0?o.w+dx:dx))*c.z,y:r.top+c.y+(o.y+(dy<0?o.h+dy:dy))*c.z};},[L,dx,dy]);
 const get=()=>page.evaluate(id=>Nimbo.snapshot().items.find(i=>i.id===id),L);await page.waitForSelector(`#objects [data-id="${L}"]`);
 let pt=await at(60,20);await page.mouse.click(pt.x,pt.y);assert.ok(await page.locator('#cell-editor').isHidden(),'el primer clic solo selecciona');
 await page.mouse.click(pt.x,pt.y);assert.ok(await page.locator('#cell-editor').isVisible(),'el segundo clic escribe el título');await page.keyboard.press('Control+a');await page.keyboard.type('Compras');await page.keyboard.press('Escape');assert.equal((await get()).text,'Compras');
 pt=await at(80,46+17);await page.mouse.click(pt.x,pt.y);await page.keyboard.press('Control+a');await page.keyboard.type('Producto');await page.keyboard.press('Escape');assert.equal((await get()).cols[0],'Producto');
 pt=await at(60,-17);await page.mouse.click(pt.x,pt.y);let l=await get();assert.equal(l.rows.length,4,'+ Añadir fila');await page.keyboard.type('Pan');await page.keyboard.press('Escape');assert.equal((await get()).rows[3].cells[0],'Pan');
 pt=await at(-15,46+17);await page.mouse.click(pt.x,pt.y);l=await get();assert.equal(l.cols.length,4,'+ columna');await page.keyboard.type('Precio');await page.keyboard.press('Escape');assert.equal((await get()).cols[3],'Precio');
 pt=await at(-15,46+34+18);await page.mouse.move(pt.x,pt.y);await page.mouse.click(pt.x,pt.y);assert.equal((await get()).rows.length,3,'× quita la fila');
 await page.locator('#list-title').fill('Compras de la semana');await page.locator('#list-title').press('Enter');await page.locator('[data-list-col="1"]').fill('Cantidad');await page.locator('[data-list-col="1"]').press('Enter');l=await get();assert.equal(l.text,'Compras de la semana');assert.equal(l.cols[1],'Cantidad');
 await page.locator('[data-list-del-col="2"]').click();l=await get();assert.deepEqual(l.cols,['Producto','Cantidad','Precio']);assert.equal(l.rows[0].cells.length,3);
 await page.locator('[data-action="list-add-row"]').click();await page.locator('[data-action="list-add-col"]').click();l=await get();assert.equal(l.rows.length,4);assert.equal(l.cols.length,4);
 await page.keyboard.press('Control+z');await page.keyboard.press('Control+z');await page.keyboard.press('Control+z');assert.deepEqual((await get()).cols,['Producto','Cantidad','Estado','Precio'],'deshacer devuelve la columna quitada');
 if(process.argv[2])await page.screenshot({path:process.argv[2]});
 assert.deepEqual(errors,[]);console.log('LISTA Y CONEXIONES OK: creación, celdas con Enter/Tab, casillas y deshacer, conexiones nota/lista/casilla/texto, barra flotante, seguimiento al mover, reapertura y PNG.');
 }finally{await browser.close();await new Promise(r=>server.close(r));}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
