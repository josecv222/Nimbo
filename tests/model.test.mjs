import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newBoard,item,validate,copy,connection,removeItems,duplicateItems,normalizedStroke,inkOutline,anchor,portPoint,sides,contentBounds,stabilize,listHeight,listHit} from '../web/model.js';
test('El tablero conserva imagen, tinta, geometría y conexiones al guardar',()=>{const b=newBoard('Mi mapa'),a=item('card',-200,100,{text:'Origen'}),c=item('diamond',300,200,{text:'Destino'}),edge=item('connector',0,0,{w:1,h:1,from:a.id,to:c.id,curve:true,arrow:true}),stroke=normalizedStroke([[5,8,.2],[10,15,.8],[25,10,.4]],4);b.items=[a,c,edge,stroke,item('image',50,80,{src:'data:image/png;base64,YWJj'})];b.background='black';const restored=validate(JSON.parse(JSON.stringify(b)));assert.equal(restored.items[4].src,b.items[4].src);assert.deepEqual(restored.items[3].points,stroke.points);assert.equal(restored.background,'black');assert.equal(restored.items[2].from,a.id);});
test('Las conexiones se anclan al borde y se actualizan al mover casillas',()=>{const b=newBoard(),a=item('card',0,0,{w:200,h:100}),c=item('card',400,0,{w:200,h:100}),e=item('connector',0,0,{w:1,h:1,from:a.id,to:c.id});b.items=[a,c,e];assert.deepEqual(connection(e,b.items).start,{x:200,y:50});assert.deepEqual(connection(e,b.items).end,{x:400,y:50});c.y=200;assert.notEqual(connection(e,b.items).path,'M200,50L400,50');assert.deepEqual(anchor(item('ellipse',0,0,{w:200,h:100}),{x:400,y:50}),{x:200,y:50});});
test('Eliminar una casilla elimina conexiones huérfanas',()=>{const b=newBoard(),a=item('card',0,0),c=item('card',400,0),edge=item('connector',0,0,{from:a.id,to:c.id});b.items=[a,c,edge];removeItems(b,[a.id]);assert.deepEqual(b.items.map(i=>i.id),[c.id]);});
test('Duplicar un mapa remapea conexiones sin alterar el original',()=>{const a=item('card',0,0),b=item('card',400,0),e=item('connector',0,0,{from:a.id,to:b.id});const duplicated=duplicateItems([a,b,e]);assert.equal(duplicated[2].from,duplicated[0].id);assert.equal(duplicated[2].to,duplicated[1].id);assert.equal(duplicated[0].x,30);assert.equal(duplicateItems([e]).length,0);assert.equal(e.from,a.id);});
test('La presión altera el contorno y los puntos sueltos producen tinta válida',()=>{const p=[[0,0,.1],[30,20,.4],[60,5,1]];assert.notEqual(inkOutline(p,8,true),inkOutline(p,8,false));assert.ok(inkOutline([[0,0,.1]],4).startsWith('M'));assert.ok(!inkOutline(p,8).includes('NaN'));});
test('La importación rechaza imágenes externas, duplicados, NaN y enlaces huérfanos',()=>{const b=newBoard();b.items=[item('image',0,0,{src:'https://evil.invalid/a.svg'})];assert.throws(()=>validate(b),/imagen/);b.items=[item('card',0,0)];b.items.push(copy(b.items[0]));assert.throws(()=>validate(b),/inválido/);b.items=[item('card',NaN,0)];assert.throws(()=>validate(b),/dimensiones/);b.items=[item('connector',0,0,{from:'missing',to:'gone'})];assert.throws(()=>validate(b),/conexión/);});
test('Los cuatro lados conservan su anclaje al mover y redimensionar casillas e imágenes',()=>{for(const type of ['card','image','ellipse','diamond'])for(const side of sides){const a=item(type,100,200,{w:200,h:100}),b=item('card',700,300),edge=item('connector',0,0,{from:a.id,to:b.id,fromSide:side,toSide:'left',fromOffset:.5,curve:true});assert.deepEqual(connection(edge,[a,b,edge]).start,portPoint(a,side));a.x=-300;a.y=50;a.w=500;a.h=250;const p=connection(edge,[a,b,edge]);assert.deepEqual(p.start,portPoint(a,side));if(side==='left')assert.ok(p.c1.x<p.start.x);if(side==='right')assert.ok(p.c1.x>p.start.x);if(side==='top')assert.ok(p.c1.y<p.start.y);if(side==='bottom')assert.ok(p.c1.y>p.start.y);}});
test('Un extremo libre y una posición lateral se guardan y duplican con el mapa',()=>{const b=newBoard(),a=item('card',100,100),edge=item('connector',0,0,{from:a.id,fromSide:'right',fromOffset:.2,to:'',start:{x:340,y:128},end:{x:1300,y:-500},curve:false,arrow:false});b.items=[a,edge];const restored=validate(JSON.parse(JSON.stringify(b)));assert.equal(restored.items[1].fromOffset,.2);assert.deepEqual(connection(restored.items[1],restored.items).end,edge.end);const duplicated=duplicateItems(restored.items,50,20);assert.equal(duplicated[1].from,duplicated[0].id);assert.deepEqual(duplicated[1].end,{x:1350,y:-480});const bounds=contentBounds(b);assert.ok(bounds.x+bounds.w>=1300);assert.ok(bounds.y<=-500);});
test('Una conexión completamente libre se importa sin referencias huérfanas',()=>{const b=newBoard();b.items=[item('connector',0,0,{from:'',to:'',start:{x:-30,y:80},end:{x:500,y:300},curve:false})];assert.equal(validate(b).items[0].from,'');const bad=copy(b);bad.items[0].fromSide='diagonal';assert.throws(()=>validate(bad),/lado/);bad.items[0].fromSide='left';bad.items[0].fromOffset=2;assert.throws(()=>validate(bad),/posición/);});

test('El suavizado conserva presión y extremos, y Natural no altera el trazo',()=>{const pts=Array.from({length:40},(_,i)=>[i*3,(i%2?2:-2),.1+i/50]);assert.equal(stabilize(pts,'natural'),pts);assert.equal(stabilize(pts,'desconocido'),pts);const jitter=p=>p.slice(1,-1).reduce((s,q,i)=>s+Math.abs(q[1]-p[i][1]),0);let prev=jitter(pts);for(const level of ['suave','muy-suave']){const out=stabilize(pts,level);assert.equal(out.length,pts.length);assert.deepEqual(out[0],pts[0]);assert.deepEqual(out.at(-1),pts.at(-1));assert.deepEqual(out.map(p=>p[2]),pts.map(p=>p[2]));const j=jitter(out);assert.ok(j<prev,level+' debe reducir el temblor');prev=j;}assert.deepEqual(pts[5],[15,2,.2]);});
test('El fondo del lienzo se valida y conserva compatibilidad',()=>{const b=newBoard('Fondo');assert.equal(b.pattern,'dots');assert.equal(b.gridSize,24);const old=copy(b);delete old.pattern;delete old.gridSize;assert.equal(validate(old).pattern,'dots');assert.equal(validate(old).gridSize,24);assert.deepEqual([validate({...b,pattern:'grid',gridSize:40}).pattern,validate({...b,pattern:'grid',gridSize:40}).gridSize],['grid',40]);assert.equal(validate({...b,pattern:'<x>',gridSize:7}).pattern,'dots');assert.equal(validate({...b,gridSize:7}).gridSize,24);});

test('La lista se valida, calcula su alto y se conecta por sus cuatro lados',()=>{const b=newBoard('Lista'),l=item('list',100,100),n=item('note',-300,100);assert.equal(l.h,listHeight(l));assert.equal(l.rows.length,3);b.items=[l,n,item('connector',0,0,{w:1,h:1,from:n.id,fromSide:'right',to:l.id,toSide:'left',routing:'elbow',dash:'dashed',startArrow:true})];
 const v=validate(JSON.parse(JSON.stringify(b)));const vl=v.items[0];assert.deepEqual(vl.cols,l.cols);assert.equal(vl.h,listHeight(vl));const e=v.items[2];assert.deepEqual([e.routing,e.dash,e.startArrow,e.curve],['elbow','dashed',true,false]);
 const p=connection(e,v.items);assert.equal(p.end.x,vl.x);assert.match(p.path,/^M[^C]*L.*L/);
 assert.equal(listHit(vl,{x:vl.x+10,y:vl.y+10}).kind,'title');assert.equal(listHit(vl,{x:vl.x+10,y:vl.y+46+34+5}).kind,'check');assert.deepEqual(listHit(vl,{x:vl.x+60,y:vl.y+46+34+36+5}),{kind:'cell',row:1,col:0});assert.equal(listHit(vl,{x:vl.x+20,y:vl.y+vl.h-5}).kind,'addRow');
 const bad=copy(b);bad.items[0].rows=[{cells:'x'}];assert.throws(()=>validate(bad),/lista/);const old=copy(b);delete old.items[2].routing;old.items[2].curve=true;assert.equal(validate(old).items[2].routing,'curve');const weird=copy(b);weird.items[2].routing='zigzag';weird.items[2].dash='x';assert.equal(validate(weird).items[2].dash,'solid');});

import {taskBlock,taskTop,noteHit,RULER,rulerSnap,rulerEdge,alongRuler,lassoPick,guideSnap,insidePolygon} from '../web/model.js';
test('Las tareas de una nota se guardan, validan y responden al clic',()=>{const b=newBoard(),n=item('note',0,0,{w:240,h:200,text:'Compras',tasks:[{text:'Pan',done:true},{text:'Leche',done:false}]});b.items=[n];const v=validate(JSON.parse(JSON.stringify(b))).items[0];assert.deepEqual(v.tasks,[{text:'Pan',done:true},{text:'Leche',done:false}]);assert.ok(v.h>=taskBlock(v)+50);
 const top=taskTop(v);assert.equal(noteHit(v,{x:20,y:top+15}).kind,'taskCheck');assert.deepEqual(noteHit(v,{x:100,y:top+45}),{kind:'task',row:1});assert.equal(noteHit(v,{x:v.w-10,y:top+15}).kind,'taskDel');assert.equal(noteHit(v,{x:40,y:top+65}).kind,'taskAdd');assert.equal(noteHit(v,{x:40,y:10}).kind,'text');
 const plain=item('note',0,0);assert.equal(validate({...newBoard(),items:[plain]}).items[0].tasks,undefined);const bad=copy(b);bad.items[0].tasks=['x'];assert.throws(()=>validate(bad),/tareas/);});
test('Las reglas se guardan con el tablero y las inválidas se descartan sin romperlo',()=>{const b=newBoard();b.rulers=[{id:'r1',x:10,y:20,angle:-450,length:50},{x:'malo'},{id:'r2',x:0,y:0,angle:30,length:99999}];const v=validate(JSON.parse(JSON.stringify(b)));assert.equal(v.rulers.length,2);assert.deepEqual([v.rulers[0].angle,v.rulers[0].length],[-90,RULER.min]);assert.equal(v.rulers[1].length,RULER.max);const old=copy(b);delete old.rulers;assert.deepEqual(validate(old).rulers,[]);});
test('Los objetos se apoyan en la regla y el lápiz sigue su borde',()=>{const r={id:'r',x:0,y:100,angle:0,length:800};const above=rulerSnap({x:50,y:-4,w:100,h:96},[r],10);assert.equal(above.dy,8);assert.equal(above.edge,0);const below=rulerSnap({x:50,y:100+RULER.thickness+6,w:100,h:50},[r],10);assert.equal(below.dy,-6);assert.equal(below.edge,1);assert.equal(rulerSnap({x:2000,y:95,w:10,h:4},[r],10),null);
 const v={id:'v',x:300,y:0,angle:90,length:500},s=rulerSnap({x:303,y:100,w:40,h:40},[v],10);assert.ok(Math.abs(s.dx+3)<1e-9&&Math.abs(s.dy)<1e-9);
 const e=rulerEdge({x:400,y:97},[r],16);assert.equal(e.edge,0);const q=alongRuler({x:420,y:80},r,0,2);assert.deepEqual([Math.round(q.x),Math.round(q.y)],[420,98]);});
test('El lazo elige por centro o por la mayoría de los puntos del trazo',()=>{const a=item('card',0,0,{w:100,h:100}),c=item('card',300,0,{w:100,h:100}),st=normalizedStroke([[10,200,1],[40,210,1],[80,205,1]],3),poly=[[-20,-20],[160,-20],[160,260],[-20,260]];const ids=lassoPick([a,c,st,item('connector',0,0,{from:a.id,to:c.id})],poly);assert.deepEqual(ids.sort(),[a.id,st.id].sort());assert.ok(insidePolygon({x:5,y:5},poly));assert.ok(!insidePolygon({x:500,y:5},poly));});
test('Las guías inteligentes encajan bordes y centros y devuelven las líneas',()=>{const t=[{x:0,y:0,w:200,h:100}];const s=guideSnap({x:203,y:300,w:100,h:50},t,6);assert.equal(s.dx,-3);assert.equal(s.dy,0);assert.ok(s.lines.some(l=>l.x1===200&&l.x2===200));const c=guideSnap({x:52,y:240,w:100,h:40},t,6);assert.equal(c.dx,-2);assert.ok(c.lines.some(l=>l.center));assert.deepEqual(guideSnap({x:500,y:500,w:10,h:10},t,6).lines,[]);});
import {guideIndex} from '../web/model.js';
test('guías con índice ordenado: mismo imán que comparar con todos y con varios miles de objetos', () => {
  const direct=(box,ts,thr)=>{const ax=o=>[o.x,o.x+o.w/2,o.x+o.w],ay=o=>[o.y,o.y+o.h/2,o.y+o.h];let sx=null,sy=null;for(const t of ts)for(let i=0;i<3;i++)for(let j=0;j<3;j++){const dx=ax(t)[j]-ax(box)[i],dy=ay(t)[j]-ay(box)[i];if(Math.abs(dx)<=thr&&(sx===null||Math.abs(dx)<Math.abs(sx)))sx=dx;if(Math.abs(dy)<=thr&&(sy===null||Math.abs(dy)<Math.abs(sy)))sy=dy;}return [Math.abs(sx??0),Math.abs(sy??0)];};
  let seed=3;const r=n=>{seed=(seed*16807)%2147483647;return Math.floor(seed/2147483647*n);};
  for(let c=0;c<300;c++){const ts=Array.from({length:r(60)},()=>({x:r(900),y:r(900),w:10+r(200),h:10+r(200)})),box={x:r(900),y:r(900),w:10+r(200),h:10+r(200)},idx=guideIndex(ts),s=guideSnap(box,idx,6);assert.deepEqual([Math.abs(s.dx),Math.abs(s.dy)],direct(box,ts,6));}
  const many=Array.from({length:6000},(_,i)=>({x:(i%80)*130,y:Math.floor(i/80)*130,w:100,h:80})),idx=guideIndex(many),t0=performance.now();
  for(let i=0;i<200;i++)guideSnap({x:503+i,y:261,w:100,h:80},idx,6);
  assert.ok(performance.now()-t0<50,'200 búsquedas entre 6000 objetos en menos de 50 ms');
  const s=guideSnap({x:262,y:261,w:100,h:80},idx,6);assert.deepEqual([s.dx,s.dy],[-2,-1]);assert.ok(s.lines.length>=2,'dibuja las guías de los objetos alineados');
});

import {elbowRoute,facingSide} from '../web/model.js';
test('conexiones en codo: rodean las casillas en los casos difíciles y la etiqueta va en el punto medio de la ruta', () => {
  const a={x:0,y:0,w:200,h:100},b={x:-40,y:220,w:200,h:100},N={left:{x:-1,y:0},right:{x:1,y:0},top:{x:0,y:-1},bottom:{x:0,y:1}};
  const inside=(p,r)=>p.x>r.x+1&&p.x<r.x+r.w-1&&p.y>r.y+1&&p.y<r.y+r.h-1;
  const port=(r,s)=>({left:{x:r.x,y:r.y+r.h/2},right:{x:r.x+r.w,y:r.y+r.h/2},top:{x:r.x+r.w/2,y:r.y},bottom:{x:r.x+r.w/2,y:r.y+r.h}})[s];
  for(const s1 of Object.keys(N))for(const s2 of Object.keys(N)){const pts=elbowRoute(port(a,s1),port(b,s2),N[s1],N[s2],a,b);
    for(let k=1;k<pts.length;k++){const p=pts[k-1],q=pts[k];assert.ok(p.x===q.x||p.y===q.y,'solo tramos horizontales o verticales');for(let f=.05;f<1;f+=.05){const m={x:p.x+(q.x-p.x)*f,y:p.y+(q.y-p.y)*f};assert.ok(!inside(m,a)&&!inside(m,b),`${s1}→${s2} no atraviesa`);}}}
  assert.equal(facingSide(a,{x:500,y:60}),'right');assert.equal(facingSide(a,{x:90,y:-300}),'top');
  const board=newBoard('t');const x=item('card',0,0,{w:200,h:100}),y=item('card',500,0,{w:200,h:100});board.items.push(x,y);
  const c=item('connector',0,0,{from:x.id,to:y.id,fromSide:'auto',toSide:'auto',routing:'curve'});const p=connection(c,board.items);
  assert.deepEqual([p.start.x,p.end.x],[200,500],'curva automática sale y entra por los lados que se miran');assert.ok(Math.abs(p.mid.x-350)<1&&p.length>=300);
});

import {TEXT_ROLES,roleStyle} from '../web/model.js';
test('jerarquía de texto: estilos por tablero validados y campos opcionales que respetan el formato 1', () => {
  const b=newBoard('t');const o=item('text',0,0,{text:'Hola',role:'title',autoW:true,size:40,bold:true});b.items.push(o);b.textStyles={title:{size:52,bold:true},body:{size:999},bogus:{size:20}};
  const v=validate(JSON.parse(JSON.stringify(b)));assert.equal(v.version,1);assert.deepEqual(v.textStyles,{title:{size:52,bold:true}});assert.equal(v.items[0].role,'title');assert.equal(v.items[0].autoW,true);
  const bad=JSON.parse(JSON.stringify(b));bad.items[0].role='<x>';bad.items[0].autoW='si';const w=validate(bad);assert.equal(w.items[0].role,undefined);assert.equal(w.items[0].autoW,undefined);
  assert.deepEqual(roleStyle(v,'title'),{size:52,bold:true});assert.deepEqual(roleStyle(v,'body'),{size:TEXT_ROLES.body.size,bold:false});assert.equal(roleStyle(v,'x'),null);
  const plain=newBoard('p');assert.equal(validate(JSON.parse(JSON.stringify(plain))).textStyles,undefined,'sin estilos propios no se añade nada');
});

import {paragraphs,cleanParas,hasParas} from '../web/model.js';
test('párrafos con estilo: se alinean con las líneas, se limpian y se validan', () => {
  const b=newBoard('p');b.textStyles={title:{size:50,bold:true}};const o=item('text',0,0,{text:'Uno\nDos\nTres',paras:['title','','caption']});
  assert.deepEqual(paragraphs(o,b).map(p=>[p.text,p.size,p.bold]),[['Uno',50,true],['Dos',20,false],['Tres',15,false]]);
  const x={text:'a\nb',paras:['title','x','body']};cleanParas(x);assert.deepEqual(x.paras,['title','']);const y={text:'a',paras:['','']};cleanParas(y);assert.equal(y.paras,undefined);
  b.items.push(o);const v=validate(JSON.parse(JSON.stringify(b)));assert.deepEqual(v.items[0].paras,['title','','caption']);assert.ok(hasParas(v.items[0]));
  const bad=JSON.parse(JSON.stringify(b));bad.items[0].paras=[{evil:1},'<b>','subtitle'];assert.deepEqual(validate(bad).items[0].paras,['','','subtitle']);
});

test('el límite del texto que crece (maxW) se valida y solo vale para textos y casillas', () => {
  const b=newBoard('w');b.items.push(item('text',0,0,{text:'a',autoW:true,maxW:317}),item('card',0,0,{text:'b',autoW:true,maxW:99999}),item('note',0,0,{text:'c',autoW:true,maxW:300}));
  const v=validate(JSON.parse(JSON.stringify(b)));
  assert.deepEqual(v.items.map(o=>[o.autoW,o.maxW]),[[true,317],[true,undefined],[undefined,undefined]]);
});
