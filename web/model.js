export const uid=()=>crypto.randomUUID();
export const fonts=['Nunito','Segoe UI','Arial','Georgia','Cambria','Consolas','Comic Sans MS'];
export const types=['card','note','list','text','rect','ellipse','diamond','image','stroke','line','arrow','connector'];
export const sides=['left','right','top','bottom'];
export const patterns=['dots','grid','lines'];
export const routes=['straight','curve','elbow'];
export const dashes=['solid','dashed','dotted'];
export const gridSizes=[16,24,40];
export const connectable=o=>o&&!['connector','stroke','line','arrow'].includes(o.type);
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const copy=v=>structuredClone(v);
// Jerarquía de texto: estilos con nombre; cada tablero puede cambiar su tamaño y negrita (board.textStyles, opcional).
export const TEXT_ROLES={title:{name:'Título',size:40,bold:true},subtitle:{name:'Subtítulo',size:28,bold:true},body:{name:'Cuerpo',size:20,bold:false},caption:{name:'Pie',size:15,bold:false}};
export function roleStyle(board,role){const base=TEXT_ROLES[role];if(!base)return null;const own=board?.textStyles?.[role]||{};return {size:Number.isFinite(own.size)?own.size:base.size,bold:typeof own.bold==='boolean'?own.bold:base.bold};}
// Párrafos con estilo propio dentro de un mismo texto: o.paras[i] es el estilo de la línea i ('' = el del objeto).
export function hasParas(o){return Array.isArray(o.paras)&&o.paras.some(r=>TEXT_ROLES[r]);}
export function paragraphs(o,board){const lines=String(o.text||'').split('\n');return lines.map((text,i)=>{const r=hasParas(o)&&TEXT_ROLES[o.paras[i]]?o.paras[i]:'',s=r?roleStyle(board,r):{size:o.size,bold:o.bold};return {text,role:r,size:s.size,bold:s.bold};});}
export function cleanParas(o){if(!Array.isArray(o.paras)){delete o.paras;return;}const n=String(o.text||'').split('\n').length,p=o.paras.slice(0,n).map(r=>TEXT_ROLES[r]?r:'');while(p.length<n)p.push('');if(p.some(Boolean))o.paras=p;else delete o.paras;}
export function newBoard(title='Sin título'){return {format:'nimbo',version:1,id:uid(),title,modifiedAt:new Date().toISOString(),background:'white',grid:true,pattern:'dots',gridSize:24,camera:{x:180,y:150,z:1},items:[],rulers:[]};}
export function item(type,x,y,style={}){const list=type==='list'?{w:520,text:'Lista',cols:['Título','Descripción','Estado'],rows:[0,1,2].map(()=>({cells:['','',''],done:false})),check:true}:{};const o={id:uid(),type,x,y,w:type==='text'?260:240,h:type==='text'?80:140,text:'',font:'Nunito',size:20,color:'auto',fill:type==='note'?'#fff0b5':'auto',stroke:'auto',width:2,bold:false,align:'left',locked:false,...list,...style};if(type==='list')o.h=listHeight(o);if(type==='connector'){o.routing=routes.includes(o.routing)?o.routing:o.curve===false?'straight':'curve';o.curve=o.routing==='curve';o.dash=dashes.includes(o.dash)?o.dash:'solid';o.startArrow=!!o.startArrow;}return o;}
// Lista (tabla): título, encabezados y filas con casilla opcional. El alto se deriva de las filas.
export const LIST={title:46,header:34,row:36,add:34,lead:38,pad:12,gutter:30};
export function listHeight(o){return LIST.title+LIST.header+o.rows.length*LIST.row+LIST.add;}
export function listColumns(o){const width=(o.w-LIST.lead-LIST.gutter)/o.cols.length;return o.cols.map((_,i)=>({x:LIST.lead+i*width,w:width}));}
export function listPartRect(o,part){const cols=listColumns(o);if(part.kind==='title')return {x:LIST.pad,y:6,w:o.w-2*LIST.pad,h:LIST.title-12};if(part.kind==='header')return {x:cols[part.col].x,y:LIST.title,w:cols[part.col].w,h:LIST.header};return {x:cols[part.col].x,y:LIST.title+LIST.header+part.row*LIST.row,w:cols[part.col].w,h:LIST.row};}
export function listHit(o,p){const x=p.x-o.x,y=p.y-o.y;if(y<LIST.title)return {kind:'title'};if(y<LIST.title+LIST.header){if(x>o.w-LIST.gutter)return {kind:'addCol'};const col=listColumns(o).findIndex(c=>x>=c.x&&x<c.x+c.w);return col<0?{kind:'none'}:{kind:'header',col};}
 const row=Math.floor((y-LIST.title-LIST.header)/LIST.row);if(row>=o.rows.length)return {kind:'addRow'};if(x<LIST.lead)return {kind:'check',row};if(x>o.w-LIST.gutter)return {kind:'delRow',row};const col=listColumns(o).findIndex(c=>x>=c.x&&x<c.x+c.w);return col<0?{kind:'cell',row,col:o.cols.length-1}:{kind:'cell',row,col};}
export function validate(input){
 if(!input||input.format!=='nimbo'||input.version!==1||!Array.isArray(input.items)||input.items.length>10000)throw Error('Este archivo no es un tablero Nimbo compatible.');
 if(typeof input.id!=='string'||!/^[a-f0-9-]{36}$/i.test(input.id))throw Error('Identificador de tablero inválido.');
 const finite=(v,lo,hi)=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi;
 const color=c=>c==='auto'||c==='none'||/^#[0-9a-f]{6}$/i.test(c);
 const ids=new Set();
 const out=newBoard(String(input.title||'Sin título').slice(0,180));out.id=input.id;out.background=input.background==='black'?'black':'white';out.grid=input.grid!==false;out.pattern=patterns.includes(input.pattern)?input.pattern:'dots';out.gridSize=gridSizes.includes(input.gridSize)?input.gridSize:24;out.modifiedAt=typeof input.modifiedAt==='string'?input.modifiedAt:out.modifiedAt;
 if(input.camera&&finite(input.camera.x,-1e8,1e8)&&finite(input.camera.y,-1e8,1e8)&&finite(input.camera.z,.1,4))out.camera={...input.camera};
 for(const a of input.items){
  if(!a||typeof a.id!=='string'||a.id.length>80||ids.has(a.id)||!types.includes(a.type))throw Error('Un objeto del tablero es inválido.');
  if(![a.x,a.y].every(v=>finite(v,-1e7,1e7))||![a.w,a.h].every(v=>finite(v,1,1e6)))throw Error('Las dimensiones de un objeto son inválidas.');
  ids.add(a.id);const o=item(a.type,a.x,a.y,{id:a.id,w:a.w,h:a.h});
  for(const k of ['color','fill','stroke'])if(color(a[k]))o[k]=a[k];
  o.text=String(a.text||'').slice(0,100000);o.font=fonts.includes(a.font)?a.font:'Nunito';o.size=finite(a.size,8,160)?a.size:20;o.width=finite(a.width,.5,40)?a.width:2;o.bold=!!a.bold;o.locked=!!a.locked;o.align=['left','center','right'].includes(a.align)?a.align:'left';if(TEXT_ROLES[a.role]&&['card','note','text','rect','ellipse','diamond'].includes(a.type))o.role=a.role;if(['text','card'].includes(a.type)&&a.autoW===true){o.autoW=true;if(Number.isFinite(a.maxW)&&a.maxW>=80&&a.maxW<=4000)o.maxW=Math.round(a.maxW);}if(Array.isArray(a.paras)&&a.paras.length<=100001&&['card','note','text','rect','ellipse','diamond'].includes(a.type)){o.paras=a.paras.map(r=>typeof r==='string'?r:'');cleanParas(o);}
  if(['stroke','line','arrow'].includes(a.type)){
   if(!Array.isArray(a.points)||!a.points.length||a.type!=='stroke'&&a.points.length!==2||a.points.length>100000||!a.points.every(p=>Array.isArray(p)&&p.length===3&&finite(p[0],-1e7,1e7)&&finite(p[1],-1e7,1e7)&&finite(p[2],0,1)))throw Error('El trazo contiene puntos inválidos.');
   o.points=a.points.map(p=>[...p]);o.baseW=finite(a.baseW,1,1e6)?a.baseW:a.w;o.baseH=finite(a.baseH,1,1e6)?a.baseH:a.h;o.pressure=a.pressure!==false;
  }
  if(a.type==='image'){if(typeof a.src!=='string'||!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(a.src)||a.src.length>16000000)throw Error('La imagen no es compatible o supera 12 MB.');o.src=a.src;o.text='';}
  if(a.type==='list'){
   if(!Array.isArray(a.cols)||!a.cols.length||a.cols.length>12||!Array.isArray(a.rows)||a.rows.length>500||!a.rows.every(r=>r&&Array.isArray(r.cells)))throw Error('Una lista del tablero no es válida.');
   o.cols=a.cols.map(c=>String(c??'').slice(0,100));o.rows=a.rows.map(r=>({cells:o.cols.map((_,i)=>String(r.cells[i]??'').slice(0,2000)),done:!!r.done}));o.check=a.check!==false;o.text=o.text.slice(0,180);o.w=Math.max(300,o.w);o.h=listHeight(o);
  }
  if(a.type==='note'&&Array.isArray(a.tasks)&&a.tasks.length){
   if(a.tasks.length>200||!a.tasks.every(t=>t&&typeof t==='object'))throw Error('Las tareas de una nota no son válidas.');
   o.tasks=a.tasks.map(t=>({text:String(t.text??'').slice(0,500),done:!!t.done}));o.h=Math.max(o.h,taskBlock(o)+50);
  }
  if(a.type==='connector'){
   o.from=String(a.from||'');o.to=String(a.to||'');o.routing=routes.includes(a.routing)?a.routing:a.curve!==false?'curve':'straight';o.curve=o.routing==='curve';o.arrow=a.arrow!==false;o.startArrow=!!a.startArrow;o.dash=dashes.includes(a.dash)?a.dash:'solid';
   for(const key of ['fromSide','toSide']){if(a[key]!=null&&!['auto',...sides].includes(a[key]))throw Error('El lado de una conexión es inválido.');o[key]=a[key]||'auto';}
   for(const key of ['fromOffset','toOffset']){if(a[key]!=null&&!finite(a[key],0,1))throw Error('La posición de una conexión es inválida.');o[key]=a[key]??.5;}
   for(const key of ['start','end'])if(a[key]){if(!finite(a[key].x,-1e7,1e7)||!finite(a[key].y,-1e7,1e7))throw Error('El extremo de una conexión es inválido.');o[key]={x:a[key].x,y:a[key].y};}
  }
  out.items.push(o);
 }
 out.rulers=validRulers(input.rulers);if(input.textStyles&&typeof input.textStyles==='object'){const ts={};for(const r of Object.keys(TEXT_ROLES)){const s=input.textStyles[r];if(s&&finite(s.size,8,160))ts[r]={size:s.size,bold:!!s.bold};}if(Object.keys(ts).length)out.textStyles=ts;}
 const byId=new Map(out.items.map(o=>[o.id,o]));
 for(const a of out.items.filter(o=>o.type==='connector'))if(a.from&&a.from===a.to||a.from&&!ids.has(a.from)||a.to&&!ids.has(a.to)||!a.from&&!a.start||!a.to&&!a.end||[a.from,a.to].some(id=>id&&!connectable(byId.get(id))))throw Error('Hay una conexión sin casillas válidas.');
 return out;
}
export function box(o){return {x:o.x,y:o.y,w:o.w,h:o.h};}
export function union(items){if(!items.length)return {x:0,y:0,w:1,h:1};const x=Math.min(...items.map(o=>o.x)),y=Math.min(...items.map(o=>o.y));return {x,y,w:Math.max(...items.map(o=>o.x+o.w))-x,h:Math.max(...items.map(o=>o.y+o.h))-y};}
export function anchor(o,t){const cx=o.x+o.w/2,cy=o.y+o.h/2,dx=t.x-cx,dy=t.y-cy;let k;
 if(o.type==='ellipse')k=1/Math.sqrt((dx/(o.w/2))**2+(dy/(o.h/2))**2);
 else if(o.type==='diamond')k=1/(Math.abs(dx)/(o.w/2)+Math.abs(dy)/(o.h/2));
 else k=Math.min(dx?o.w/2/Math.abs(dx):Infinity,dy?o.h/2/Math.abs(dy):Infinity);
 if(!Number.isFinite(k))k=0;return {x:cx+dx*k,y:cy+dy*k};
}
export function portPoint(o,side,offset=.5){const t=clamp(offset,0,1),cx=o.x+o.w/2,cy=o.y+o.h/2;
 if(side==='left'||side==='right'){const y=o.y+o.h*t,f=o.type==='ellipse'?Math.sqrt(Math.max(0,1-(2*t-1)**2)):o.type==='diamond'?1-Math.abs(2*t-1):1;return {x:cx+(side==='left'?-1:1)*o.w/2*f,y};}
 const x=o.x+o.w*t,f=o.type==='ellipse'?Math.sqrt(Math.max(0,1-(2*t-1)**2)):o.type==='diamond'?1-Math.abs(2*t-1):1;return {x,y:cy+(side==='top'?-1:1)*o.h/2*f};
}
export function nearestSide(o,p){return sides.map(side=>({side,point:portPoint(o,side)})).sort((a,b)=>Math.hypot(a.point.x-p.x,a.point.y-p.y)-Math.hypot(b.point.x-p.x,b.point.y-p.y))[0].side;}
export function lineEndpoints(o){const [a,b]=o.points;return {start:{x:o.x+a[0]*o.w/o.baseW,y:o.y+a[1]*o.h/o.baseH},end:{x:o.x+b[0]*o.w/o.baseW,y:o.y+b[1]*o.h/o.baseH}};}
// `items` puede ser el array del tablero o un Map id→objeto (O(1) por búsqueda en tableros grandes).
// Lado que mira hacia un punto: se usa cuando el extremo es «automático» en rutas curvas o en codo.
export function facingSide(o,t){const dx=(t.x-(o.x+o.w/2))/Math.max(1,o.w),dy=(t.y-(o.y+o.h/2))/Math.max(1,o.h);return Math.abs(dx)>=Math.abs(dy)?(dx>=0?'right':'left'):(dy>=0?'bottom':'top');}
const NORMALS={left:{x:-1,y:0},right:{x:1,y:0},top:{x:0,y:-1},bottom:{x:0,y:1}};
// ¿El segmento horizontal/vertical a-b pasa por dentro del rectángulo r (sin contar el borde)?
function crosses(a,b,r){if(!r)return false;const e=1,x1=Math.min(a.x,b.x),x2=Math.max(a.x,b.x),y1=Math.min(a.y,b.y),y2=Math.max(a.y,b.y);return x2>r.x+e&&x1<r.x+r.w-e&&y2>r.y+e&&y1<r.y+r.h-e;}
// Ruta ortogonal: sale y entra perpendicular a cada lado, elige entre varias candidatas la más corta que no atraviese las casillas.
export function elbowRoute(start,end,n1,n2,ra,rb){const g=24,s={x:start.x+n1.x*g,y:start.y+n1.y*g},t={x:end.x+n2.x*g,y:end.y+n2.y*g},mx=(s.x+t.x)/2,my=(s.y+t.y)/2;
 const xs=[mx],ys=[my],boxes=[ra,rb].filter(Boolean);for(const r of boxes){xs.push(r.x-g,r.x+r.w+g);ys.push(r.y-g,r.y+r.h+g);}
 if(boxes.length){const u={x:Math.min(...boxes.map(r=>r.x)),y:Math.min(...boxes.map(r=>r.y))};u.r=Math.max(...boxes.map(r=>r.x+r.w));u.b=Math.max(...boxes.map(r=>r.y+r.h));xs.push(u.x-g,u.r+g);ys.push(u.y-g,u.b+g);}
 const cands=[[{x:t.x,y:s.y}],[{x:s.x,y:t.y}]];for(const x of xs)cands.push([{x,y:s.y},{x,y:t.y}]);for(const y of ys)cands.push([{x:s.x,y},{x:t.x,y}]);
 let best=null;for(const mid of cands){const pts=[start,s,...mid,t,end];let len=0,bad=0,bends=0;for(let k=1;k<pts.length;k++){const a=pts[k-1],b=pts[k];len+=Math.abs(b.x-a.x)+Math.abs(b.y-a.y);if(k>1&&k<pts.length-1)for(const r of boxes)if(crosses(a,b,r))bad++;}
  // Volver sobre el tramo de salida o de llegada (dar media vuelta) también cuenta como fallo.
  const back=(a,b,n)=>(b.x-a.x)*n.x+(b.y-a.y)*n.y<-.5;if(back(s,mid[0],n1))bad++;if(back(mid.at(-1),t,{x:-n2.x,y:-n2.y}))bad++;
  for(let k=1;k<pts.length-1;k++){const a=pts[k-1],b=pts[k],c=pts[k+1];if((b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x)!==0)bends++;}
  const score=bad*1e6+len+bends*12;if(!best||score<best.score)best={score,pts};}
 const out=[];for(const q of best.pts){const a=out.at(-1),b=out.at(-2);if(a&&Math.abs(a.x-q.x)<.01&&Math.abs(a.y-q.y)<.01)continue;if(a&&b&&(Math.abs(a.x-b.x)<.01&&Math.abs(a.x-q.x)<.01||Math.abs(a.y-b.y)<.01&&Math.abs(a.y-q.y)<.01))out[out.length-1]=q;else out.push(q);}
 return out;}
const polyLength=pts=>{let s=0;for(let k=1;k<pts.length;k++)s+=Math.hypot(pts[k].x-pts[k-1].x,pts[k].y-pts[k-1].y);return s;};
function polylineMid(pts){let total=0;for(let k=1;k<pts.length;k++)total+=Math.hypot(pts[k].x-pts[k-1].x,pts[k].y-pts[k-1].y);let left=total/2;for(let k=1;k<pts.length;k++){const a=pts[k-1],b=pts[k],d=Math.hypot(b.x-a.x,b.y-a.y);if(d>=left&&d>0)return {x:a.x+(b.x-a.x)*left/d,y:a.y+(b.y-a.y)*left/d};left-=d;}return pts[0];}
// `items` puede ser el array del tablero o un Map id→objeto (O(1) por búsqueda en tableros grandes).
export function connection(o,items){
 const find=id=>items instanceof Map?items.get(id):items.find(i=>i.id===id),a=find(o.from),b=find(o.to);if(!a&&!o.start||!b&&!o.end)return null;
 const route=routes.includes(o.routing)?o.routing:o.curve===false?'straight':'curve';
 const ca=a?{x:a.x+a.w/2,y:a.y+a.h/2}:o.start,cb=b?{x:b.x+b.w/2,y:b.y+b.h/2}:o.end;
 // Extremo automático: recto = punto del borde en la línea entre centros; curva/codo = centro del lado que mira al otro extremo.
 const fromSide=sides.includes(o.fromSide)?o.fromSide:a&&route!=='straight'?facingSide(a,b?cb:o.end):null,toSide=sides.includes(o.toSide)?o.toSide:b&&route!=='straight'?facingSide(b,a?ca:o.start):null;
 const start=a?fromSide?portPoint(a,fromSide,sides.includes(o.fromSide)?o.fromOffset:.5):anchor(a,cb):o.start,end=b?toSide?portPoint(b,toSide,sides.includes(o.toSide)?o.toOffset:.5):anchor(b,ca):o.end;
 const dx=end.x-start.x,dy=end.y-start.y,horizontal=Math.abs(dx)>=Math.abs(dy),d=Math.max(40,Math.min(500,Math.hypot(dx,dy)*.45));
 const n1=NORMALS[fromSide]||(horizontal?{x:Math.sign(dx)||1,y:0}:{x:0,y:Math.sign(dy)||1}),n2=NORMALS[toSide]||(horizontal?{x:-Math.sign(dx)||-1,y:0}:{x:0,y:-Math.sign(dy)||-1});
 if(route==='elbow'){const pts=elbowRoute(start,end,n1,n2,a&&box(a),b&&box(b));return {start,end,c1:pts[1]||end,c2:pts.at(-2)||start,route,points:pts,mid:polylineMid(pts),length:polyLength(pts),path:'M'+pts.map(q=>`${q.x},${q.y}`).join('L')};}
 const c1={x:start.x+n1.x*d,y:start.y+n1.y*d},c2={x:end.x+n2.x*d,y:end.y+n2.y*d};
 if(route==='straight')return {start,end,c1,c2,route,points:[start,end],length:Math.hypot(dx,dy),mid:{x:(start.x+end.x)/2,y:(start.y+end.y)/2},path:`M${start.x},${start.y}L${end.x},${end.y}`};
 const bez=k=>{const u=1-k;return {x:u*u*u*start.x+3*u*u*k*c1.x+3*u*k*k*c2.x+k*k*k*end.x,y:u*u*u*start.y+3*u*u*k*c1.y+3*u*k*k*c2.y+k*k*k*end.y};};
 return {start,end,c1,c2,route,points:[start,c1,c2,end],length:polyLength(Array.from({length:13},(_,k)=>bez(k/12))),mid:{x:(start.x+3*c1.x+3*c2.x+end.x)/8,y:(start.y+3*c1.y+3*c2.y+end.y)/8},path:`M${start.x},${start.y}C${c1.x},${c1.y} ${c2.x},${c2.y} ${end.x},${end.y}`};
}
export function contentBounds(board){const index=new Map(board.items.map(o=>[o.id,o]));return union(board.items.map(o=>{if(o.type!=='connector')return o;const p=connection(o,index);if(!p)return null;const pts=p.points,x=Math.min(...pts.map(p=>p.x)),y=Math.min(...pts.map(p=>p.y));return {x,y,w:Math.max(1,Math.max(...pts.map(p=>p.x))-x),h:Math.max(1,Math.max(...pts.map(p=>p.y))-y)};}).filter(Boolean));}
export function removeItems(board,ids){const gone=new Set(ids);board.items=board.items.filter(o=>!gone.has(o.id)&&!(o.type==='connector'&&(gone.has(o.from)||gone.has(o.to))));}
export function duplicateItems(items,dx=30,dy=30){const map=new Map(items.map(o=>[o.id,uid()]));return items.filter(o=>o.type!=='connector'||(!o.from||map.has(o.from))&&(!o.to||map.has(o.to))).map(o=>({...copy(o),id:map.get(o.id),x:o.x+dx,y:o.y+dy,locked:false,...(o.type==='connector'?{from:map.get(o.from)||'',to:map.get(o.to)||'',...(o.start?{start:{x:o.start.x+dx,y:o.start.y+dy}}:{}),...(o.end?{end:{x:o.end.x+dx,y:o.end.y+dy}}:{})}:{})}));}
export function normalizedStroke(points,width=3){const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(1,Math.max(...xs)-x),h=Math.max(1,Math.max(...ys)-y);return item('stroke',x,y,{w,h,baseW:w,baseH:h,width,points:points.map(p=>[p[0]-x,p[1]-y,p[2]])});}
export function smoothPath(points){if(!points.length)return '';if(points.length===1)return `M${points[0][0]},${points[0][1]}l.01,0`;let d=`M${points[0][0]},${points[0][1]}`;for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];d+=`Q${a[0]},${a[1]} ${(a[0]+b[0])/2},${(a[1]+b[1])/2}`;}const p=points.at(-1);return d+`L${p[0]},${p[1]}`;}
export function inkOutline(points,width,pressure=true){
 if(!points.length)return '';const filtered=[points[0]];for(let i=1;i<points.length;i++)if(Math.hypot(points[i][0]-filtered.at(-1)[0],points[i][1]-filtered.at(-1)[1])>.25)filtered.push(points[i]);
 const pts=filtered.map((p,i)=>i===0||i===filtered.length-1?p:[(filtered[i-1][0]+2*p[0]+filtered[i+1][0])/4,(filtered[i-1][1]+2*p[1]+filtered[i+1][1])/4,p[2]]);
 if(pts.length===1){const [x,y,p]=pts[0],r=width*(pressure?.2+.8*p:1)/2;return `M${x-r},${y}a${r},${r} 0 1,0 ${r*2},0a${r},${r} 0 1,0 ${-r*2},0`;}
 const left=[],right=[];for(let i=0;i<pts.length;i++){const prev=pts[Math.max(0,i-1)],next=pts[Math.min(pts.length-1,i+1)],dx=next[0]-prev[0],dy=next[1]-prev[1],len=Math.hypot(dx,dy)||1,p=pts[i],r=width*(pressure?.2+.8*p[2]:1)/2;left.push([p[0]-dy/len*r,p[1]+dx/len*r]);right.push([p[0]+dy/len*r,p[1]-dx/len*r]);}
 return smoothPath(left)+`L${right.at(-1).join(',')}`+smoothPath(right.reverse()).replace(/^M/,'L')+'Z';
}
// Optional stabilizer applied once to a finished pen stroke (never to saved strokes).
// Only x/y are averaged with triangular weights; pressure and both endpoints stay exact.
export const smoothingLevels={natural:0,suave:2,'muy-suave':5};
export function stabilize(points,level='natural'){const r=smoothingLevels[level]||0;if(!r||points.length<3)return points;
 return points.map((p,i)=>{if(i===0||i===points.length-1)return p;const k=Math.min(r,i,points.length-1-i);let x=0,y=0,total=0;for(let j=-k;j<=k;j++){const w=k+1-Math.abs(j),q=points[i+j];x+=q[0]*w;y+=q[1]*w;total+=w;}return [x/total,y/total,p[2]];});}
// Tareas de una nota adhesiva: bloque al pie (casilla, texto, × al pasar) más la fila «+ Añadir tarea».
// Las tareas se reemplazan (nunca se mutan) porque el historial comparte el array entre estados.
export const TASK={row:30,add:30,pad:14,box:16,bottom:10};
export function taskBlock(o){return o.tasks?.length?o.tasks.length*TASK.row+TASK.add+TASK.bottom:0;}
export function taskTop(o){return o.h-taskBlock(o);}
export function taskRect(o,row){const x=TASK.pad+TASK.box+8;return {x,y:taskTop(o)+row*TASK.row,w:Math.max(20,o.w-x-30),h:TASK.row};}
export function noteHit(o,p){if(o?.type!=='note'||!o.tasks?.length)return {kind:'text'};const x=p.x-o.x,y=p.y-o.y-taskTop(o);if(y<0)return {kind:'text'};const row=Math.floor(y/TASK.row);if(row>=o.tasks.length)return y<o.tasks.length*TASK.row+TASK.add?{kind:'taskAdd'}:{kind:'none'};if(x<TASK.pad+TASK.box+6)return {kind:'taskCheck',row};if(x>o.w-30)return {kind:'taskDel',row};return {kind:'task',row};}
// Reglas: viven en board.rulers (no en items) para que las versiones anteriores sigan abriendo el tablero.
// (x,y) es el inicio del borde de medida; el cuerpo se extiende hacia la normal (a la derecha del sentido).
export const RULER={thickness:56,min:120,max:20000};
export function validRulers(list){if(!Array.isArray(list))return [];const ok=(v,lo,hi)=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi;return list.slice(0,50).filter(r=>r&&ok(r.x,-1e7,1e7)&&ok(r.y,-1e7,1e7)&&ok(r.angle,-720,720)&&ok(r.length,1,1e6)).map(r=>({id:typeof r.id==='string'&&r.id.length<=80?r.id:uid(),x:r.x,y:r.y,angle:normalAngle(r.angle),length:clamp(r.length,RULER.min,RULER.max)}));}
export const normalAngle=a=>{a=((a%360)+360)%360;return a>180?a-360:a;};
export function rulerFrame(r){const a=r.angle*Math.PI/180,u={x:Math.cos(a),y:Math.sin(a)};return {u,n:{x:-u.y,y:u.x}};}
export function rulerLocal(r,p){const {u,n}=rulerFrame(r),dx=p.x-r.x,dy=p.y-r.y;return {s:dx*u.x+dy*u.y,t:dx*n.x+dy*n.y};}
export function rulerPoint(r,s,t=0){const {u,n}=rulerFrame(r);return {x:r.x+u.x*s+n.x*t,y:r.y+u.y*s+n.y*t};}
export function rulerCorners(r){return [rulerPoint(r,0),rulerPoint(r,r.length),rulerPoint(r,r.length,RULER.thickness),rulerPoint(r,0,RULER.thickness)];}
// Encaja una caja contra el borde más cercano de una regla (el de medida o el opuesto), solo si queda a lo largo de ella.
export function rulerSnap(box,rulers,threshold){let best=null;
 for(const r of rulers){const pts=[[box.x,box.y],[box.x+box.w,box.y],[box.x,box.y+box.h],[box.x+box.w,box.y+box.h]].map(([x,y])=>rulerLocal(r,{x,y})),ss=pts.map(p=>p.s),ts=pts.map(p=>p.t),smin=Math.min(...ss),smax=Math.max(...ss),tmin=Math.min(...ts),tmax=Math.max(...ts);
  if(smax<-threshold||smin>r.length+threshold)continue;const {n}=rulerFrame(r);
  for(const [value,target,edge]of[[tmax,0,0],[tmin,RULER.thickness,1]]){const d=target-value;if(Math.abs(d)<=threshold&&(!best||Math.abs(d)<Math.abs(best.d)))best={d,dx:n.x*d,dy:n.y*d,ruler:r.id,edge};}}
 return best;}
// Borde de regla bajo el lápiz: el trazo que empieza ahí se dibuja recto, apoyado contra ese borde.
export function rulerEdge(p,rulers,threshold){let best=null;for(const r of rulers){const {s,t}=rulerLocal(r,p);if(s<-threshold||s>r.length+threshold)continue;for(const edge of [0,1]){const d=Math.abs(t-edge*RULER.thickness);if(d<=threshold&&(!best||d<best.d))best={ruler:r,edge,d};}}return best;}
export function alongRuler(p,r,edge,offset=0){const {s}=rulerLocal(r,p);return rulerPoint(r,s,edge?RULER.thickness+offset:-offset);}
// Lazo: un objeto queda dentro si su centro lo está; trazos y líneas, si la mayoría de sus puntos lo están.
export function insidePolygon(p,poly){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,yi]=poly[i],[xj,yj]=poly[j];if(yi>p.y!==yj>p.y&&p.x<(xj-xi)*(p.y-yi)/(yj-yi||1e-9)+xi)inside=!inside;}return inside;}
export function lassoPick(items,poly){if(poly.length<3)return [];const xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]),b={x:Math.min(...xs),y:Math.min(...ys),x2:Math.max(...xs),y2:Math.max(...ys)},ids=new Set();
 for(const o of items){if(o.type==='connector'||o.x>b.x2||o.y>b.y2||o.x+o.w<b.x||o.y+o.h<b.y)continue;
  if(o.points?.length&&o.baseW){const step=Math.max(1,Math.floor(o.points.length/24)),pts=o.points.filter((_,i)=>i%step===0);if(pts.filter(q=>insidePolygon({x:o.x+q[0]*o.w/o.baseW,y:o.y+q[1]*o.h/o.baseH},poly)).length>=pts.length*.6)ids.add(o.id);}
  else if(insidePolygon({x:o.x+o.w/2,y:o.y+o.h/2},poly))ids.add(o.id);}
 for(const o of items)if(o.type==='connector'&&(o.from?ids.has(o.from):o.start&&insidePolygon(o.start,poly))&&(o.to?ids.has(o.to):o.end&&insidePolygon(o.end,poly)))ids.add(o.id);
 return [...ids];}
// Guías inteligentes (estilo Canva): bordes y centros de la caja que se mueve frente a los de los demás objetos.
// Índice ordenado de bordes y centros: cada búsqueda es O(log n) en vez de recorrer todos los objetos por movimiento.
export function guideIndex(targets){const build=axis=>{const n=targets.length*3,vals=new Float64Array(n),idx=new Int32Array(n),order=new Int32Array(n);targets.forEach((t,k)=>{const a=axis?t.y:t.x,s=axis?t.h:t.w;vals[k*3]=a;vals[k*3+1]=a+s/2;vals[k*3+2]=a+s;idx[k*3]=idx[k*3+1]=idx[k*3+2]=k;});for(let i=0;i<n;i++)order[i]=i;order.sort((a,b)=>vals[a]-vals[b]);const v=new Float64Array(n),k=new Int32Array(n);for(let i=0;i<n;i++){v[i]=vals[order[i]];k[i]=idx[order[i]];}return {v,k};};return {targets,x:build(0),y:build(1)};}
function lowerBound(v,x){let lo=0,hi=v.length;while(lo<hi){const m=(lo+hi)>>1;if(v[m]<x)lo=m+1;else hi=m;}return lo;}
function nearest(ax,value,threshold){const i=lowerBound(ax.v,value-threshold);let best=null;for(let j=i;j<ax.v.length&&ax.v[j]<=value+threshold;j++){const d=ax.v[j]-value;if(best===null||Math.abs(d)<Math.abs(best))best=d;}return best;}
export function guideSnap(box,targets,threshold){
 const index=Array.isArray(targets)?guideIndex(targets):targets,list=index.targets,bx=[box.x,box.x+box.w/2,box.x+box.w],by=[box.y,box.y+box.h/2,box.y+box.h];let sx=null,sy=null;
 for(let i=0;i<3;i++){const dx=nearest(index.x,bx[i],threshold),dy=nearest(index.y,by[i],threshold);if(dx!==null&&(sx===null||Math.abs(dx)<Math.abs(sx)))sx=dx;if(dy!==null&&(sy===null||Math.abs(dy)<Math.abs(sy)))sy=dy;}
 const dx=sx??0,dy=sy??0,m={x:box.x+dx,y:box.y+dy,w:box.w,h:box.h},lines=[];
 const span=(ax,v)=>{const out=new Set();for(let j=lowerBound(ax.v,v-.5);j<ax.v.length&&ax.v[j]<v+.5;j++)out.add(ax.k[j]);return out;};
 if(sx!==null)[m.x,m.x+m.w/2,m.x+m.w].forEach((v,i)=>{const hits=span(index.x,v);if(!hits.size)return;let lo=m.y,hi=m.y+m.h;for(const k of hits){const t=list[k];lo=Math.min(lo,t.y);hi=Math.max(hi,t.y+t.h);}lines.push({x1:v,y1:lo,x2:v,y2:hi,center:i===1});});
 if(sy!==null)[m.y,m.y+m.h/2,m.y+m.h].forEach((v,i)=>{const hits=span(index.y,v);if(!hits.size)return;let lo=m.x,hi=m.x+m.w;for(const k of hits){const t=list[k];lo=Math.min(lo,t.x);hi=Math.max(hi,t.x+t.w);}lines.push({x1:lo,y1:v,x2:hi,y2:v,center:i===1});});
 return {dx,dy,lines};}