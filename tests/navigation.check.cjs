const assert=require('node:assert/strict');
module.exports=async function checkNavigation(page,context){
 const cdp=await context.newCDPSession(page),camera=()=>page.evaluate(()=>Nimbo.snapshot().camera),items=()=>page.evaluate(()=>Nimbo.snapshot().items);
 const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
 await page.evaluate(()=>Nimbo.qa.newSpace());
 const id=await page.evaluate(()=>Nimbo.qa.add('card',120,100,{text:'Conservar mi idea'}));
 const original=await items(),r=await page.locator('#viewport').boundingBox(),start={x:r.x+470,y:r.y+350};
 async function input(type,p,buttons=1,button='left',pointerType='pen'){
  await cdp.send('Input.dispatchMouseEvent',{type,x:p.x,y:p.y,button,buttons,pointerType,force:buttons?.55:0,clickCount:type==='mousePressed'?1:0});
 }
 async function drag(from,dx,dy){await input('mousePressed',from);for(let i=1;i<=10;i++)await input('mouseMoved',{x:from.x+dx*i/10,y:from.y+dy*i/10});await input('mouseReleased',{x:from.x+dx,y:from.y+dy},0);}
 for(const tool of ['select','pen','eraser','card','text','arrow','hand']){
  await page.evaluate(({tool,id})=>{Nimbo.qa.setTool(tool);Nimbo.qa.select([id]);},{tool,id});
  const before=await camera(),anchor={x:(470-before.x)/before.z,y:(350-before.y)/before.z};
  await page.keyboard.down('z');await drag(start,75,75);
  const after=await camera();assert.ok(after.z<before.z,'Diagonal abajo debe alejar con '+tool);
  near((470-after.x)/after.z,anchor.x);near((350-after.y)/after.z,anchor.y);
  assert.deepEqual(await items(),original,'Navegar debe preservar los objetos con '+tool);
  assert.deepEqual(await page.evaluate(()=>Nimbo.qa.get().selected),[id]);
  // Reverse movement returns to the scale that preceded this gesture.
  await drag(start,-75,-75);near((await camera()).z,before.z);
  await page.keyboard.up('z');assert.equal(await page.locator(`[data-tool="${tool}"]`).getAttribute('aria-pressed'),'true');
 }
 await page.evaluate(()=>Nimbo.qa.setTool('pen'));
 let before=await camera();await page.keyboard.down('z');await drag(start,100,0);
 let after=await camera();assert.deepEqual(after,before,'Z + horizontal no debe mover ni ampliar el tablero');
 await input('mousePressed',start);await input('mouseMoved',{x:start.x+80,y:start.y+1});assert.ok((await camera()).z<before.z,'Un movimiento mayormente horizontal con bajada también debe hacer zoom');
 await input('mouseMoved',{x:start.x+150,y:start.y});assert.deepEqual(await camera(),before,'Volver a la altura inicial debe recuperar el zoom inicial');await input('mouseReleased',{x:start.x+150,y:start.y},0);await page.keyboard.up('z');
 // Releasing Z while the tip remains pressed must stop navigation without drawing.
 before=await camera();await page.keyboard.down('z');await input('mousePressed',start);await input('mouseMoved',{x:start.x+30,y:start.y+40});await page.keyboard.up('z');after=await camera();
 await input('mouseMoved',{x:start.x+90,y:start.y+90});assert.deepEqual(await camera(),after);await input('mouseReleased',{x:start.x+90,y:start.y+90},0);assert.deepEqual(await items(),original);
 // Pointer cancellation restores the prior camera and releases the gesture.
 before=await camera();await page.keyboard.down('z');await input('mousePressed',start);await input('mouseMoved',{x:start.x+40,y:start.y+50});
 await page.evaluate(()=>{const g=Nimbo.qa.get().gesture;document.querySelector('#viewport').dispatchEvent(new PointerEvent('pointercancel',{pointerId:g.pid}));});
 assert.deepEqual(await camera(),before);await input('mouseReleased',{x:start.x+40,y:start.y+50},0);await page.keyboard.up('z');
 // Zoom limits and blur cleanup do not leave a temporary tool latched.
 await page.keyboard.down('z');await input('mousePressed',start);
 await page.evaluate(()=>{const g=Nimbo.qa.get().gesture;document.querySelector('#viewport').dispatchEvent(new PointerEvent('pointermove',{pointerId:g.pid,clientX:g.start.x+2000,clientY:g.start.y+2000}));});near((await camera()).z,.1);
 await page.evaluate(()=>{const g=Nimbo.qa.get().gesture;document.querySelector('#viewport').dispatchEvent(new PointerEvent('pointermove',{pointerId:g.pid,clientX:g.start.x-2000,clientY:g.start.y-2000}));});near((await camera()).z,4);
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')));after=await camera();assert.equal(await page.evaluate(()=>Nimbo.qa.get().gesture),null);await input('mouseMoved',{x:start.x+20,y:start.y+20});assert.deepEqual(await camera(),after);await input('mouseReleased',{x:start.x+20,y:start.y+20},0);await page.keyboard.up('z');
 // Space and the pen's lateral button remain useful for panning in any direction.
 before=await camera();await page.keyboard.down('Space');await drag(start,25,40);await page.keyboard.up('Space');after=await camera();near(after.x,before.x+25);near(after.y,before.y+40);near(after.z,before.z);
 await page.locator('[data-action="pen-settings"]').click();await page.locator('#pen-button').selectOption('pan');await page.locator('[data-action="close-modal"]').last().click();
 before=await camera();await input('mousePressed',start,2,'right');await input('mouseMoved',{x:start.x+30,y:start.y-20},2,'right');await input('mouseReleased',{x:start.x+30,y:start.y-20},0,'right');after=await camera();near(after.x,before.x+30);near(after.y,before.y-20);near(after.z,before.z);assert.ok(await page.locator('#context-menu').isHidden());
 // Existing undo shortcuts and text entry must still treat Z normally.
 const added=await page.evaluate(()=>Nimbo.qa.add('note',30,30,{text:'Deshacer esto'}));await page.keyboard.press('Control+z');assert.ok(!(await items()).some(o=>o.id===added));await page.keyboard.press('Control+y');assert.ok((await items()).some(o=>o.id===added));
 await page.evaluate(()=>{Nimbo.qa.setTool('select');Nimbo.qa.fit();});await page.locator(`#objects [data-id="${id}"]`).dispatchEvent('dblclick');before=await camera();await page.locator('#text-editor').fill('');await page.locator('#text-editor').pressSequentially('zoom con z');assert.equal(await page.locator('#text-editor').evaluate(e=>e.value),'zoom con z');assert.deepEqual(await camera(),before);await page.keyboard.press('Control+Enter');
 const count=(await items()).length;await page.evaluate(()=>Nimbo.qa.setTool('pen'));await drag(start,35,20);assert.equal((await items()).length,count+1);assert.equal((await items()).at(-1).type,'stroke','Soltar Z debe devolver la escritura con lápiz');
 await page.evaluate(()=>Nimbo.qa.save());const snapshot=await page.evaluate(()=>Nimbo.snapshot());await page.locator('[data-action="home"]').click();await page.locator(`[data-open="${snapshot.id}"]`).click();await page.waitForFunction(()=>Nimbo.snapshot()!=null);assert.deepEqual(await camera(),snapshot.camera);
 console.log('ZOOM Z OK: abajo aleja, arriba acerca, horizontal sin desplazamiento, ancla estable, siete herramientas sin cambios en objetos, límites, cancelación, soltar Z y perder foco, Espacio, botón lateral, Ctrl+Z, escritura y cámara guardada.');
};
