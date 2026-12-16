const {chromium}=require('C:/Users/josel/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const web=path.resolve(__dirname,'../web');
// Lazo, paleta del lápiz, reglas (apoyo de objetos, trazo recto, giro, guardado), guías inteligentes,
// alinear/repartir y tareas en notas (crear, Enter, marcar, quitar, deshacer, reabrir y PNG).
async function main(){
 const server=http.createServer((req,res)=>{const file=path.resolve(web,'.'+new URL(req.url,'http://local').pathname);if(!file.startsWith(web+path.sep)||!fs.existsSync(file)){res.writeHead(404).end();return;}res.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.ttf':'font/ttf'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({channel:'msedge',headless:true}),page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const snap=()=>page.evaluate(()=>Nimbo.snapshot()),frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 const point=(x,y)=>page.evaluate(([x,y])=>{const c=Nimbo.snapshot().camera,r=document.querySelector('#viewport').getBoundingClientRect();return {x:r.left+c.x+x*c.z,y:r.top+c.y+y*c.z};},[x,y]);
 const drag=async(from,to,steps=12)=>{const a=await point(...from),b=await point(...to);await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(b.x,b.y,{steps});await page.mouse.up();await frame();};
 const find=async id=>(await snap()).items.find(o=>o.id===id);
 try{
  await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);await page.waitForFunction(()=>window.Nimbo);await page.evaluate(()=>Nimbo.qa.newSpace());
  const ids=await page.evaluate(()=>({a:Nimbo.qa.add('card',0,0,{w:160,h:100}),b:Nimbo.qa.add('card',260,0,{w:160,h:100}),c:Nimbo.qa.add('card',600,0,{w:160,h:100})}));await frame();
  // Lazo: rodea a y b (no c); Mayús añade c
  await page.locator('#viewport').focus();await page.keyboard.press('q');assert.equal(await page.locator('[data-tool="lasso"]').getAttribute('aria-pressed'),'true');
  const loop=async(pts,shift=false)=>{const first=await point(...pts[0]);await page.mouse.move(first.x,first.y);if(shift)await page.keyboard.down('Shift');await page.mouse.down();for(const p of pts.slice(1)){const q=await point(...p);await page.mouse.move(q.x,q.y,{steps:4});}await page.mouse.up();if(shift)await page.keyboard.up('Shift');await frame();};
  await loop([[-30,-30],[460,-40],[470,150],[-40,160],[-30,-20]]);assert.deepEqual((await page.evaluate(()=>Nimbo.qa.get().selected)).sort(),[ids.a,ids.b].sort(),'el lazo elige a y b');
  await loop([[560,-30],[800,-30],[800,140],[560,140]],true);assert.equal((await page.evaluate(()=>Nimbo.qa.get().selected)).length,3,'Mayús añade al lazo');
  // Alinear y repartir con el panel
  await page.evaluate(([a,b,c])=>{Nimbo.qa.setTool('select');Nimbo.qa.select([a,b,c]);},[ids.a,ids.b,ids.c]);await frame();

  await page.locator('[data-action="align-vcenter"]').click();let s=await snap();assert.ok(new Set(s.items.filter(o=>o.type==='card').map(o=>o.y+o.h/2)).size===1,'centrados verticalmente');
  await page.locator('[data-action="dist-h"]').click();s=await snap();const cards=s.items.filter(o=>o.type==='card').sort((p,q)=>p.x-q.x);assert.ok(Math.abs((cards[1].x-cards[0].x-cards[0].w)-(cards[2].x-cards[1].x-cards[1].w))<1e-6,'huecos iguales');
  // Guías inteligentes: b queda 3 px a la derecha de la izquierda de a → se imanta; con Alt no
  const before=await find(ids.b),target=await find(ids.a);
  await page.evaluate(()=>Nimbo.qa.select([]));
  const guideSeen=page.evaluate(()=>new Promise(r=>{const ob=new MutationObserver(()=>{if(document.querySelector('.smart-guide')){ob.disconnect();r(true);}});ob.observe(document.querySelector('#selection'),{childList:true});setTimeout(()=>r(false),4000);}));
  await drag([before.x+20,before.y+20],[target.x+3+20,before.y+220+20]);let b=await find(ids.b);assert.equal(b.x,target.x,'se alinea con el borde izquierdo de a');assert.ok(await guideSeen,'se dibujó la guía magenta');
  assert.equal(await page.locator('.smart-guide').count(),0,'las guías desaparecen al soltar');
  await page.keyboard.down('Alt');await drag([b.x+20,b.y+20],[b.x+20+150+2,b.y+20]);await page.keyboard.up('Alt');b=await find(ids.b);assert.equal(b.x,target.x+152,'Alt mueve sin imán');
  // Paleta del lápiz
  await page.keyboard.press('p');await frame();assert.equal(await page.locator('#pen-bar').isVisible(),true,'barra del lápiz visible');assert.ok(await page.locator('#pen-bar [data-pen-color]').count()>=12);
  await page.locator('#pen-bar [data-pen-color="#e5484d"]').click();assert.equal((await page.evaluate(()=>Nimbo.qa.get().prefs)).penColor,'#e5484d');
  await page.locator('#viewport').focus();await page.keyboard.press('8');assert.equal((await page.evaluate(()=>Nimbo.qa.get().prefs)).penColor,'#3e63dd','tecla 8 = azul');
  await page.locator('#pen-bar [data-pen-width="8"]').click();assert.equal((await page.evaluate(()=>Nimbo.qa.get().prefs)).penWidth,8);
  await page.evaluate(()=>{const i=document.querySelector('#pen-custom');i.value='#123456';i.dispatchEvent(new Event('change',{bubbles:true}));});let prefs=await page.evaluate(()=>Nimbo.qa.get().prefs);assert.equal(prefs.penColor,'#123456');assert.equal(prefs.penRecent[0],'#123456','color propio recordado');assert.ok(await page.locator('#pen-bar [data-pen-color="#123456"]').count());
  await drag([100,400],[300,470]);s=await snap();let stroke=s.items.filter(o=>o.type==='stroke').at(-1);assert.equal(stroke.color,'#123456');assert.equal(stroke.width,8);
  // Regla: G + clic coloca una horizontal; un objeto se apoya en su borde; el lápiz traza recto
  await page.keyboard.press('g');const rp=await point(400,520);await page.mouse.click(rp.x,rp.y);await frame();s=await snap();assert.equal(s.rulers.length,1,'regla colocada');let ruler=s.rulers[0];assert.equal(ruler.angle,0);assert.ok(await page.locator('#ruler-bar').isVisible(),'barra de la regla');assert.match(await page.locator('#inspector').innerText(),/Regla/);
  const c=await find(ids.c);await page.evaluate(()=>Nimbo.qa.setTool('select'));await drag([c.x+20,c.y+20],[c.x+20,ruler.y-c.h-5+20]);let cc=await find(ids.c);assert.equal(cc.y+cc.h,ruler.y,'la casilla se apoya en el borde de la regla');
  await page.keyboard.press('p');await drag([ruler.x+40,ruler.y-6],[ruler.x+500,ruler.y-14],20);s=await snap();stroke=s.items.filter(o=>o.type==='stroke').at(-1);const ys=stroke.points.map(p=>stroke.y+p[1]*stroke.h/stroke.baseH);assert.ok(Math.max(...ys)-Math.min(...ys)<.5,'trazo recto sobre la regla');assert.ok(Math.abs(ys[0]-(ruler.y-stroke.width/2))<.5,'apoyado fuera del borde');
  // Girar a 90° desde la barra, deshacer, mover con flechas y quitar con Supr
  await page.evaluate(()=>Nimbo.qa.setTool('select'));const body=await point(ruler.x+200,ruler.y+30);await page.mouse.click(body.x,body.y);await frame();await page.locator('#ruler-bar [data-ruler-angle="90"]').click();s=await snap();assert.equal(s.rulers[0].angle,-90);await page.keyboard.press('Control+z');s=await snap();assert.equal(s.rulers[0].angle,0,'deshacer el giro');
  await drag([ruler.x+300,ruler.y+30],[ruler.x+340,ruler.y+90]);s=await snap();assert.deepEqual([s.rulers[0].x,s.rulers[0].y],[ruler.x+40,ruler.y+60],'arrastrar mueve la regla');
  // Asa del extremo: girar y estirar (imán a 45°)
  ruler=s.rulers[0];const end=await point(ruler.x+ruler.length,ruler.y+28),pivot={x:ruler.x,y:ruler.y};await page.mouse.move(end.x,end.y);await page.mouse.down();const to=await point(pivot.x+500*Math.cos(Math.PI/4)+3,pivot.y-500*Math.sin(Math.PI/4));await page.mouse.move(to.x,to.y,{steps:8});await page.mouse.up();s=await snap();assert.equal(s.rulers[0].angle,-45,'imán a 45°');assert.ok(Math.abs(s.rulers[0].length-500)<6);
  // Guardar y reabrir conserva las reglas
  await page.evaluate(async()=>{await Nimbo.qa.save();const b=Nimbo.snapshot();await Nimbo.qa.openBoard(b);});s=await snap();assert.equal(s.rulers.length,1,'regla guardada');assert.equal(await page.locator('#rulers .ruler').count(),1);
  const rb=await point(...(()=>{const r=s.rulers[0],a=r.angle*Math.PI/180;return [r.x+Math.cos(a)*100-Math.sin(a)*28,r.y+Math.sin(a)*100+Math.cos(a)*28];})());await page.mouse.click(rb.x,rb.y);await page.keyboard.press('Delete');s=await snap();assert.equal(s.rulers.length,0,'Supr quita la regla');
  // Tareas en una nota
  const nid=await page.evaluate(()=>Nimbo.qa.add('note',700,-120,{w:240,h:150,text:'Compras'}));await page.evaluate(id=>Nimbo.qa.select([id]),nid);await frame();
  await page.locator('[data-action="task-add"]').click();await page.keyboard.type('Pan');await page.keyboard.press('Enter');await page.keyboard.type('Leche');await page.keyboard.press('Enter');await page.keyboard.type('Café');await page.keyboard.press('Escape');
  let note=await find(nid);assert.deepEqual(note.tasks.map(t=>t.text),['Pan','Leche','Café']);assert.ok(note.h>=3*30+30+10+40,'la nota crece con las tareas');
  const check=await point(note.x+22,note.y+note.h-10-30-90+15);await page.mouse.click(check.x,check.y);note=await find(nid);assert.equal(note.tasks[0].done,true,'clic en la casilla marca la tarea');
  assert.match(await page.locator('#inspector').innerText(),/1 de 3/);
  const del=await point(note.x+note.w-17,note.y+note.h-10-30-90+45);await page.mouse.move(del.x,del.y);await page.mouse.click(del.x,del.y);note=await find(nid);assert.deepEqual(note.tasks.map(t=>t.text),['Pan','Café'],'× quita la tarea');
  await page.keyboard.press('Control+z');note=await find(nid);assert.equal(note.tasks.length,3,'deshacer devuelve la tarea');
  // Clic en el texto de una tarea de la nota ya seleccionada: editar; Retroceso en vacía la quita
  await page.evaluate(id=>Nimbo.qa.select([id]),nid);await frame();const t3=await point(note.x+80,note.y+note.h-10-30-90+75);await page.mouse.click(t3.x,t3.y);await frame();assert.equal(await page.locator('#cell-editor').isVisible(),true);await page.keyboard.press('Control+a');await page.keyboard.press('Backspace');await page.keyboard.press('Backspace');note=await find(nid);assert.deepEqual(note.tasks.map(t=>t.text),['Pan','Leche']);await page.keyboard.press('Escape');
  await page.evaluate(async()=>{await Nimbo.qa.save();await Nimbo.qa.openBoard(Nimbo.snapshot());});note=await find(nid);assert.deepEqual(note.tasks,[{text:'Pan',done:true},{text:'Leche',done:false}],'tareas guardadas');
  const [download]=await Promise.all([page.waitForEvent('download'),page.evaluate(()=>Nimbo.qa.exportFile('png'))]);assert.ok((await download.path())&&fs.statSync(await download.path()).size>1000,'PNG exportado');
  // Grupo del lazo: no se pierde al arrastrar desde un hueco, sobrevive al cambiar a Seleccionar y tiene menú contextual
  {const g=await page.evaluate(()=>{Nimbo.qa.select([]);return [Nimbo.qa.add('card',2000,0,{w:160,h:100}),Nimbo.qa.add('card',2300,0,{w:160,h:100}),Nimbo.qa.add('rect',2100,200,{w:120,h:80})];});
   await page.evaluate(()=>Nimbo.qa.fit());await frame();
   await page.locator('#viewport').focus();await page.keyboard.press('q');await loop([[1960,-40],[2500,-40],[2500,320],[1960,320],[1960,-30]]);
   const picked=await page.evaluate(()=>Nimbo.qa.get().selected);for(const id of g)assert.ok(picked.includes(id),'el lazo toma el grupo');const n=picked.length;
   assert.equal(await page.locator('.group-frame').count(),1,'marco del grupo visible');
   const before=await find(g[0]);await drag([2230,120],[2260,150]);assert.equal((await page.evaluate(()=>Nimbo.qa.get().selected)).length,n,'arrastrar desde un hueco no pierde la selección');{const after=await find(g[0]);assert.ok(Math.abs(after.x-before.x-30)<2&&after.y-before.y>20,'el grupo se mueve (con imán de guías)');}
   await page.keyboard.press('v');assert.equal((await page.evaluate(()=>Nimbo.qa.get().selected)).length,n,'cambiar a Seleccionar conserva la selección');
   const m=await point(2240,140);await page.mouse.click(m.x,m.y,{button:'right'});const menu=await page.locator('#context-menu').innerText();for(const label of [`${n} objetos`,'Duplicar','Traer al frente','Enviar al fondo','Bloquear','Encuadrar el grupo',`Eliminar ${n} objetos`])assert.ok(menu.includes(label),`menú del grupo: ${label}`);
   await page.locator('[data-menu="align-top"]').click();assert.equal((await find(g[2])).y,(await find(g[0])).y,'alinear desde el menú');
   await page.mouse.click(m.x,m.y,{button:'right'});await page.locator('[data-menu="delete"]').click();for(const id of g)assert.equal(await find(id),undefined,'eliminar el grupo');
   await page.keyboard.press('Control+z');for(const id of g)assert.ok(await find(id),'deshacer devuelve el grupo');await page.evaluate(()=>Nimbo.qa.select([]));}
  // Listas: doble clic en una celda sin seleccionar, texto largo con «…», menú contextual de fila/columna y deshacer
  {const id=await page.evaluate(()=>{Nimbo.qa.select([]);return Nimbo.qa.add('list',-1200,-600,{});});await page.evaluate(()=>{Nimbo.qa.setTool('select');Nimbo.qa.fit();});await frame();
   let l=await find(id);const at=(row,col)=>{const w=(l.w-68)/l.cols.length;return point(l.x+38+w*col+w/2,l.y+80+row*36+18);};
   let c=await at(1,1);await page.mouse.dblclick(c.x,c.y);await frame();assert.equal(await page.locator('#cell-editor').isVisible(),true,'doble clic en celda edita');await page.keyboard.type('Un texto muy largo que de ninguna manera cabe en esta celda');await page.keyboard.press('Escape');l=await find(id);assert.match(l.rows[1].cells[1],/^Un texto muy largo/);
   const shown=await page.evaluate(id=>[...document.querySelectorAll(`#objects [data-id="${id}"] .list-text`)].map(n=>n.firstChild?.textContent||'').find(s=>s.startsWith('Un texto')),id);assert.ok(shown.endsWith('…')&&shown.length<40,'la celda larga termina en «…»: '+shown);
   c=await at(1,1);await page.mouse.click(c.x,c.y,{button:'right'});const menu=await page.locator('#context-menu').innerText();assert.ok(menu.startsWith('Lista'),'la sección de lista va primero');for(const s of ['Insertar fila debajo','Insertar columna a la derecha','Eliminar esta fila','Eliminar esta columna'])assert.ok(menu.includes(s),'menú de lista: '+s);
   await page.locator('[data-menu="list-row-insert"]').click();await page.keyboard.type('Nueva');await page.keyboard.press('Escape');l=await find(id);assert.equal(l.rows.length,4);assert.equal(l.rows[2].cells[0],'Nueva','fila insertada debajo');
   c=await at(1,1);await page.mouse.click(c.x,c.y,{button:'right'});await page.locator('[data-menu="list-col-remove"]').click();l=await find(id);assert.equal(l.cols.length,2,'columna quitada');assert.equal(l.rows[1].cells[1],'','se quitó la columna correcta');
   await page.keyboard.press('Control+z');l=await find(id);assert.equal(l.cols.length,3,'deshacer devuelve la columna');assert.match(l.rows[1].cells[1],/^Un texto/);await page.evaluate(()=>Nimbo.qa.select([]));}
  // Exportar: solo la selección y calidad; el PNG mide lo que anuncia el diálogo
  {const id=await page.evaluate(()=>Nimbo.qa.add('card',-3000,-3000,{w:200,h:100,text:'Exportar'}));await page.evaluate(id=>Nimbo.qa.select([id]),id);await page.locator('[data-action="export"]').click();
   assert.equal(await page.locator('[data-export="nimbo"]').count(),0,'Exportar ya no duplica Guardar como');
   await page.locator('[data-export-scope="sel"]').click();await page.locator('[data-export-quality="3"]').click();const size=(await page.locator('#export-size').innerText()).replace(/\D+/g,' ').trim().split(' ').map(Number);assert.deepEqual(size,[(200+56)*3,(100+56)*3],'tamaño anunciado');
   const [dl]=await Promise.all([page.waitForEvent('download'),page.locator('[data-export="png"]').click()]);const png=fs.readFileSync(await dl.path());assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],size,'el PNG mide lo anunciado');await page.evaluate(()=>Nimbo.qa.select([]));}
  // Notas y textos: la caja se ajusta al contenido (crece y se encoge), respeta un tamaño puesto a mano y el texto vacío no queda invisible
  {await page.evaluate(()=>{Nimbo.qa.select([]);Nimbo.qa.setTool('select');});const nid=await page.evaluate(()=>Nimbo.qa.add('note',-2000,2000,{w:240,h:140}));const tid=await page.evaluate(()=>Nimbo.qa.add('text',-1600,2000,{w:260,h:80}));const mid=await page.evaluate(()=>Nimbo.qa.add('note',-1200,2000,{w:240,h:400}));await page.evaluate(()=>Nimbo.qa.fit({x:-2050,y:1950,w:1350,h:600}));await frame();
   const write=async(id,text)=>{const o=await find(id),c=await point(o.x+o.w/2,o.y+30);await page.mouse.dblclick(c.x,c.y);await page.keyboard.press('Control+a');if(text)await page.keyboard.type(text);else await page.keyboard.press('Backspace');await page.keyboard.press('Escape');await frame();return find(id);};
   const long='Una idea larga que ocupa varias líneas dentro de la nota para que tenga que crecer bastante más de lo normal.';
   let o=await write(nid,long);assert.ok(o.h>180,'la nota crece con el texto');o=await write(nid,'Corto');assert.equal(o.h,140,'la nota vuelve a su tamaño al acortar el texto');
   o=await write(tid,long);const tall=o.h;assert.ok(tall>100);o=await write(tid,'Corto');assert.ok(o.h<60&&o.h<tall,'el cuadro de texto se encoge');
   o=await write(mid,'Hola');assert.equal(o.h,400,'una nota agrandada a mano conserva su tamaño');
   await write(tid,'');assert.equal(await find(tid),undefined,'un texto vaciado no deja un objeto invisible');await page.keyboard.press('Control+z');assert.ok(await find(tid),'deshacer lo recupera');
   const before=(await snap()).items.length;await page.locator('#viewport').focus();await page.keyboard.press('t');const e=await point(-1600,2300);await page.mouse.click(e.x,e.y);await page.keyboard.press('Escape');await frame();assert.equal((await snap()).items.length,before,'crear un texto y salir sin escribir no deja nada');await page.evaluate(()=>{Nimbo.qa.setTool('select');Nimbo.qa.select([]);});}
  // Escribir en objetos existentes: doble clic (la captura del puntero no debe ocultar el objeto), clic sobre lo ya seleccionado y Enter
  for(const type of ['card','note','text','rect']){const id=await page.evaluate(t=>Nimbo.qa.add(t,-300,600,{w:180,h:110,text:'Base'}),type);await page.evaluate(()=>{Nimbo.qa.select([]);Nimbo.qa.setTool('select');Nimbo.qa.fit();});await frame();const o=await find(id),c={...await point(o.x+o.w/2,o.y+o.h/2)};
   await page.mouse.dblclick(c.x,c.y);await frame();assert.equal(await page.locator('#text-editor').isVisible(),true,`doble clic abre el editor (${type})`);await page.keyboard.type(' uno');await page.keyboard.press('Escape');assert.equal((await find(id)).text,'Base uno',`doble clic conserva el texto y escribe al final (${type})`);{const n=await find(id);Object.assign(c,await point(n.x+n.w/2,n.y+n.h/2));}
   await page.mouse.click(c.x,c.y);await page.waitForTimeout(600);await page.mouse.click(c.x,c.y);await frame();assert.equal(await page.locator('#text-editor').isVisible(),true,`clic sobre lo seleccionado edita (${type})`);await page.keyboard.press('Escape');
   await page.mouse.click(c.x,c.y);await page.keyboard.press('Enter');await page.keyboard.press('End');await page.keyboard.type(' dos');await page.keyboard.press('Escape');assert.match((await find(id)).text,/dos$/,`Enter edita (${type})`);await page.evaluate(()=>Nimbo.qa.select([]));}
  // 1.10: el texto nace pequeño y crece al escribir hasta 480; jerarquía Título/Subtítulo/Cuerpo/Pie editable por tablero
  {await page.evaluate(()=>{Nimbo.qa.newSpace();});await frame();await page.locator('#viewport').focus();await page.keyboard.press('t');await page.mouse.click(400,300);await frame();
   const lastT=()=>page.evaluate(()=>Nimbo.snapshot().items.at(-1));let t0=await lastT();assert.ok(t0.autoW&&t0.w<60,'el texto nace pequeño');
   await page.keyboard.type('Hola');const t1=await lastT();assert.ok(t1.w>t0.w&&t1.w<120,'crece con lo escrito');
   await page.keyboard.type(' y una frase bastante más larga que debe partir la línea al llegar al ancho prudente del cuadro');const t2=await lastT();const lim=await page.evaluate(()=>Math.round(Math.min(1200,Math.max(180,document.querySelector('#viewport').clientWidth/Nimbo.snapshot().camera.z*.22))));assert.equal(t2.maxW,lim,'el límite sale de lo que se ve del lienzo');assert.equal(t2.w,lim,'se detiene en el límite prudente');assert.ok(t2.h>60,'después crece hacia abajo');
   const box=await page.locator('#text-editor').evaluate(e=>({sw:e.scrollWidth,cw:e.clientWidth}));assert.ok(box.sw<=box.cw+1,'el editor no se desborda');await page.keyboard.press('Escape');
   await page.evaluate(id=>{Nimbo.qa.setTool('select');Nimbo.qa.select([id]);},t2.id);await frame();await page.locator('[data-role="title"]').click();let o=await page.evaluate(id=>Nimbo.snapshot().items.find(i=>i.id===id),t2.id);assert.deepEqual([o.role,o.size,o.bold],['title',40,true]);
   const card=await page.evaluate(()=>Nimbo.qa.add('card',0,400,{text:'Casilla'}));await page.evaluate(id=>Nimbo.qa.select([id]),card);await frame();await page.locator('[data-role="title"]').click();
   await page.evaluate(id=>Nimbo.qa.select([id]),t2.id);await frame();const f=page.locator('[data-role-size="title"]');await f.fill('52');await f.press('Enter');await frame();
   const sizes=await page.evaluate(ids=>ids.map(id=>Nimbo.snapshot().items.find(i=>i.id===id).size),[t2.id,card]);assert.deepEqual(sizes,[52,52],'el estilo cambia todos los títulos');
   await page.keyboard.press('Control+z');assert.equal(await page.evaluate(id=>Nimbo.snapshot().items.find(i=>i.id===id).size,t2.id),40,'deshacer el estilo');await page.keyboard.press('Control+y');
   const re=await page.evaluate(async()=>{const m=await import('./model.js');const b=m.validate(JSON.parse(JSON.stringify(Nimbo.snapshot())));return {s:b.textStyles?.title?.size,r:b.items.filter(i=>i.role==='title').length,a:b.items.filter(i=>i.autoW).length};});assert.deepEqual(re,{s:52,r:2,a:1},'estilos, jerarquía y ancho automático se guardan');
   await page.evaluate(id=>Nimbo.qa.select([id]),t2.id);await frame();const sz=page.locator('#inspector [data-prop="size"]');await sz.fill('31');await sz.press('Enter');assert.equal(await page.evaluate(id=>Nimbo.snapshot().items.find(i=>i.id===id).role,t2.id),undefined,'un tamaño propio quita el estilo');}
  // 1.11: estilo por párrafo: seleccionar parte del texto y pulsar Título/Subtítulo; volver a pulsar lo quita
  {await page.evaluate(()=>Nimbo.qa.newSpace());await frame();await page.locator('#viewport').focus();await page.keyboard.press('t');await page.mouse.click(300,260);await frame();
   await page.keyboard.type('Plan de viaje');await page.keyboard.press('Enter');await page.keyboard.type('Visitar el museo y el puerto');
   const cur=()=>page.evaluate(()=>{const o=Nimbo.snapshot().items.at(-1);return {lines:o.text.split('\n'),paras:o.paras||null};});
   await page.keyboard.press('Control+Home');await page.keyboard.press('Shift+End');await page.locator('[data-role="title"]').click();
   assert.equal(await page.locator('#text-editor').isVisible(),true,'el editor sigue abierto al elegir el estilo');let c=await cur();assert.deepEqual(c.paras,['title',''],'la línea seleccionada pasa a título');
   await page.evaluate(()=>{const tn=document.querySelector('#text-editor').children[1].firstChild,i=tn.data.indexOf('museo'),r=document.createRange();r.setStart(tn,i);r.setEnd(tn,i+5);getSelection().removeAllRanges();getSelection().addRange(r);});
   await page.locator('[data-role="subtitle"]').click();c=await cur();assert.deepEqual(c.lines,['Plan de viaje','Visitar el','museo','y el puerto'],'la parte elegida se separa en su propio párrafo');assert.deepEqual(c.paras,['title','','subtitle','']);
   await page.locator('[data-role="subtitle"]').click();assert.deepEqual((await cur()).paras,['title','','',''],'volver a pulsar quita el estilo');
   await page.keyboard.press('Control+z');assert.deepEqual((await cur()).paras,['title','','subtitle',''],'Ctrl+Z dentro del editor');
   await page.keyboard.press('Control+Home');await page.keyboard.press('End');await page.keyboard.press('Enter');await page.keyboard.type('Nota');assert.deepEqual((await cur()).paras.slice(0,2),['title',''],'Enter tras un título continúa en cuerpo');
   await page.keyboard.press('Escape');const h=await page.evaluate(()=>{const o=Nimbo.snapshot().items.at(-1),g=document.querySelector(`[data-id="${o.id}"] .paras`);return {rows:g?.children.length,big:parseFloat(g?.children[0].style.fontSize)};});assert.deepEqual(h,{rows:5,big:40},'se dibuja cada párrafo con su tamaño');
   assert.equal(await page.evaluate(()=>Nimbo.snapshot().items.length),1,'pegar o escribir no crea objetos sueltos');}
  // 1.12: casilla que crece al escribir; arrastrar herramientas al lienzo; toque de lápiz con temblor; botones del panel mientras se escribe
  {await page.evaluate(()=>Nimbo.qa.newSpace());await frame();await page.locator('#viewport').focus();await page.keyboard.press('c');await page.mouse.click(300,260);await frame();
   const last=()=>page.evaluate(()=>Nimbo.snapshot().items.at(-1));let c0=await last();assert.ok(c0.type==='card'&&c0.autoW&&c0.w===120,'la casilla nace pequeña');
   await page.keyboard.type('Idea');assert.equal((await last()).w,120,'mínimo de casilla');await page.keyboard.type(' que se alarga bastante para comprobar el ancho prudente de la casilla');const c1=await last();assert.equal(c1.w,c1.maxW+40,'la casilla se detiene en el límite');assert.ok(c1.h>64,'y crece hacia abajo');await page.keyboard.press('Escape');
   const cdp=await page.context().newCDPSession(page),pen=(type,x,y,b=1)=>cdp.send('Input.dispatchMouseEvent',{type,x,y,button:'left',buttons:type==='mouseReleased'?0:b,clickCount:1,pointerType:'pen',force:type==='mouseReleased'?0:.5});
   const n0=(await page.evaluate(()=>Nimbo.snapshot().items.length)),tb=await page.locator('[data-tool="note"]').boundingBox();await pen('mouseMoved',tb.x+tb.width/2,tb.y+tb.height/2,0);await pen('mousePressed',tb.x+tb.width/2,tb.y+tb.height/2);for(let i=1;i<=12;i++)await pen('mouseMoved',tb.x+tb.width/2+(760-tb.x-tb.width/2)*i/12,tb.y+tb.height/2+(520-tb.y-tb.height/2)*i/12);await pen('mouseReleased',760,520);await frame();
   const dropped=await last();assert.equal(await page.evaluate(()=>Nimbo.snapshot().items.length),n0+1,'arrastrar Nota al lienzo con el lápiz la crea');assert.equal(dropped.type,'note');assert.equal(await page.locator('#text-editor').isVisible(),true,'y queda lista para escribir');assert.equal(await page.evaluate(()=>document.querySelector('.tool.active')?.dataset.tool),'select');
   await page.keyboard.type('Soltada');await page.keyboard.press('Escape');await page.mouse.click(1000,700);await frame();
   const oc=await page.evaluate(id=>{const o=Nimbo.snapshot().items.find(i=>i.id===id),c=Nimbo.snapshot().camera,r=document.querySelector('#viewport').getBoundingClientRect();return {x:r.left+c.x+(o.x+o.w/2)*c.z,y:r.top+c.y+(o.y+o.h/2)*c.z};},dropped.id);
   await pen('mousePressed',oc.x,oc.y);await pen('mouseReleased',oc.x,oc.y);await page.waitForTimeout(450);await pen('mousePressed',oc.x,oc.y);await pen('mouseMoved',oc.x+4,oc.y+3);await pen('mouseReleased',oc.x+4,oc.y+3);await frame();
   assert.equal((await last()).x,dropped.x,'un toque con temblor no mueve la nota');assert.equal(await page.locator('#text-editor').isVisible(),true,'y abre la escritura');
   await page.evaluate(()=>{const b=[...document.querySelectorAll('#inspector .swatch[data-prop="color"]')].find(x=>!x.classList.contains('active')&&!x.classList.contains('auto'));b.id='sw-t';});const want=await page.locator('#sw-t').getAttribute('data-value');await page.locator('#sw-t').click();assert.equal((await last()).color,want,'un color del panel se aplica aunque se esté escribiendo');assert.equal((await last()).text,'Soltada');}
  assert.deepEqual(errors,[]);
  console.log('HERRAMIENTAS OK: casilla que crece, arrastrar herramientas al lienzo, toque de lápiz con temblor, estilo por párrafo dentro del texto, texto que crece al escribir, jerarquía de estilos editable, lazo (y Mayús), alinear/repartir, guías inteligentes con imán y Alt libre, paleta del lápiz (clic, teclas, color propio, grosor), regla (colocar, apoyar objetos, trazo recto, girar, deshacer, mover, asa con imán, guardar, quitar) y tareas en notas (crear, Enter, marcar, quitar, deshacer, editar, reabrir, PNG) escritura en objetos (doble clic, clic sobre lo seleccionado, Enter) grupo del lazo (arrastrar, cambiar de herramienta, menú, alinear, eliminar, deshacer) listas (doble clic, «…», menú de fila/columna, deshacer) exportar selección a 3× y notas/textos que se ajustan al contenido.');
 }finally{await browser.close();server.close();}
}
main().catch(e=>{console.error(e);process.exit(1);});
