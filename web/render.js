import {connection,inkOutline,fonts,LIST,listColumns,TASK,taskTop,RULER,hasParas,paragraphs} from './model.js';
// Texto con párrafos de distinto estilo (título, cuerpo…): un bloque por línea.
export function parasHtml(o,board){return `<div class="paras">${paragraphs(o,board).map(p=>`<div style="font-size:${p.size}px;font-weight:${p.bold?800:500}">${p.text?esc(p.text):'<br/>'}</div>`).join('')}</div>`;}
export const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function colors(board){return board.background==='black'?{ink:'#eeedf6',paper:'#262830',border:'#505361',bg:'#18191f'}:{ink:'#363342',paper:'#ffffff',border:'#d5cee2',bg:'#ffffff'};}
export const resolve=(v,auto)=>v==='auto'?auto:v==='none'?'none':v;
export function objectColors(o,board){const c=colors(board),fill=resolve(o.fill,o.type==='note'?'#fff0b5':c.paper),filled=['card','note','rect','ellipse','diamond'].includes(o.type)&&fill!=='none';let auto=c.ink;if(filled&&/^#[0-9a-f]{6}$/i.test(fill)){const rgb=[1,3,5].map(i=>parseInt(fill.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4),l=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];auto=l>.35?'#363342':'#eeedf6';}return {fill,ink:resolve(o.color,auto),stroke:resolve(o.stroke,c.border)};}
const paperTone=(color,amount)=>/^#[0-9a-f]{6}$/i.test(color)?'#'+[1,3,5].map(i=>{const v=parseInt(color.slice(i,i+2),16);return Math.round(v+(amount>0?255-v:v)*amount).toString(16).padStart(2,'0');}).join(''):color;
const inkCache=new WeakMap();
function cachedInk(o){const key=o.width+'|'+o.pressure;let entry=inkCache.get(o.points);if(!entry||entry.key!==key){entry={key,path:inkOutline(o.points,o.width,o.pressure)};inkCache.set(o.points,entry);}return entry.path;}
export function arrowHead(end,from,color,width){const a=Math.atan2(end.y-from.y,end.x-from.x),s=9+width*1.5;const x=end.x-s*Math.cos(a),y=end.y-s*Math.sin(a);return `<path d="M${x-s*.45*Math.sin(a)},${y+s*.45*Math.cos(a)} L${end.x},${end.y} L${x+s*.45*Math.sin(a)},${y-s*.45*Math.cos(a)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;}
export function objectMarkup(o,board,exporting=false,lookup=board.items){
 const c=colors(board),{ink,fill,stroke}=objectColors(o,board),w=o.w,h=o.h;
 let content='';
 if(o.type==='connector'){
  const p=connection(o,lookup);if(!p)return '';const color=resolve(o.color,c.ink),straight=p.route==='straight',dash=o.dash==='dashed'?` stroke-dasharray="${o.width*3+4} ${o.width*2+4}"`:o.dash==='dotted'?` stroke-dasharray="0.1 ${o.width*2+3}"`:'';content=`<path class="connector-visible" d="${p.path}" stroke="${color}" stroke-width="${o.width}" fill="none" stroke-linecap="round" stroke-linejoin="round"${dash}/>${o.arrow?arrowHead(p.end,straight?p.start:p.c2,color,o.width):''}${o.startArrow?arrowHead(p.start,straight?p.end:p.c1,color,o.width):''}`;
  // Zona de clic de 16 px en pantalla con cualquier zoom (no escala con la cámara).
  if(!exporting)content+=`<path d="${p.path}" stroke="transparent" stroke-width="16" vector-effect="non-scaling-stroke" fill="none"/>`;
  // Etiqueta: sobre el punto medio real de la ruta, a la medida del texto y con «…» si es muy larga.
  if(o.text){const font=o.font||'Nunito',room=Math.max(28,Math.min(240,(p.length||240)-56)),shown=fitText(o.text,room,15,700,font),tw=textWidth(shown,15,700,font),w=tw+24,h=30,{x:mx,y:my}=p.mid;content+=`<g class="connector-label"><title>${esc(o.text)}</title><rect x="${mx-w/2}" y="${my-h/2}" width="${w}" height="${h}" rx="9" fill="${c.bg}" stroke="${color}" stroke-opacity=".28" stroke-width="1"/><text x="${mx}" y="${my+5}" text-anchor="middle" font-family="${esc(font)}, Nunito, sans-serif" font-size="15" font-weight="700" fill="${ink}">${esc(shown)}</text></g>`;}
  return `<g data-id="${esc(o.id)}" class="object-group${o.locked?' locked':''}">${content}</g>`;
 }
 if(o.type==='stroke')content=`<path d="${cachedInk(o)}" transform="scale(${w/o.baseW} ${h/o.baseH})" fill="${ink}"/>`;
 else if(o.type==='line'||o.type==='arrow'){
  const [a,b]=o.points,from={x:a[0]*w/o.baseW,y:a[1]*h/o.baseH},end={x:b[0]*w/o.baseW,y:b[1]*h/o.baseH};content=`<path d="M${from.x},${from.y}L${end.x},${end.y}" stroke="${ink}" stroke-width="${o.width}" fill="none" stroke-linecap="round"/>${o.type==='arrow'?arrowHead(end,from,ink,o.width):''}`;if(!exporting)content+=`<path d="M${from.x},${from.y}L${end.x},${end.y}" stroke="transparent" stroke-width="15"/>`;
 }
 else if(o.type==='image')content=`<image href="${esc(o.src)}" width="${w}" height="${h}" preserveAspectRatio="none"/><rect class="image-frame" width="${w}" height="${h}" fill="none" stroke="${stroke}" stroke-width="${o.width}" stroke-linejoin="round"/>`;
 else {
  const attrs=`fill="${fill}" stroke="${stroke}" stroke-width="${o.width}"`;
  if(o.type==='card')content=`${fill!=='none'?`<rect class="card-shadow" y="3" width="${w}" height="${h}" rx="18" fill="#000000" opacity="${board.background==='black'?.18:.045}" pointer-events="none"/>`:''}<rect class="card-surface" width="${w}" height="${h}" rx="18" ${attrs}/><path class="card-detail" d="M20,9H${Math.min(50,w-20)}" stroke="${stroke==='none'?ink:stroke}" stroke-width="2.5" stroke-linecap="round" opacity=".6" pointer-events="none"/>`;
  if(o.type==='note'){const f=Math.max(6,Math.min(30,w*.16,h*.22)),body=`M3,0H${w-3}Q${w},0 ${w},3V${h-f}L${w-f},${h}H3Q0,${h} 0,${h-3}V3Q0,0 3,0Z`;content=`${fill!=='none'?`<path class="note-shadow" d="${body}" transform="translate(0 3)" fill="#000000" opacity="${board.background==='black'?.22:.09}" pointer-events="none"/>`:''}<path class="note-paper" d="${body}" ${attrs} stroke-linejoin="round"/><path class="note-adhesive" d="M3,1H${w-3}V16H3Z" fill="${paperTone(fill,-.055)}" opacity=".65" pointer-events="none"/><path class="note-fold" d="M${w-f},${h}V${h-f}H${w}Z" fill="${paperTone(fill,-.13)}" stroke="${stroke==='none'?paperTone(fill,-.18):stroke}" stroke-width="${stroke==='none'?1:o.width}" stroke-linejoin="round" pointer-events="none"/><path d="M${w-f+1},${h-2}V${h-f+1}H${w-2}" fill="none" stroke="${paperTone(fill,.25)}" stroke-width="1" pointer-events="none"/>`;}
  if(o.type==='rect')content=`<rect width="${w}" height="${h}" rx="6" ${attrs}/>`;
  if(o.type==='ellipse')content=`<ellipse cx="${w/2}" cy="${h/2}" rx="${w/2}" ry="${h/2}" ${attrs}/>`;
  if(o.type==='diamond')content=`<path d="M${w/2},0L${w},${h/2}L${w/2},${h}L0,${h/2}Z" ${attrs}/>`;
  if(o.type==='list')content=listMarkup(o,board,{fill,ink,stroke},exporting);
  if(o.type==='text'&&!exporting)content=`<rect class="free-text-hit" width="${w}" height="${h}" fill="transparent"/>`;
  const tasks=o.type==='note'&&o.tasks?.length,textH=tasks?Math.max(1,taskTop(o)):h;if(tasks)content+=noteTasks(o,ink,fill==='none'?colors(board).paper:fill,exporting);
  if(o.type!=='list'&&(o.text||!exporting)){const placeholder=o.type==='text'?'Escribe aquí…':o.type==='note'?tasks?'Título de la nota…':'Una idea al vuelo…':o.type==='card'?'Dale forma a tu idea…':'Doble clic para escribir';const actual=o.text||placeholder;content+=`<foreignObject width="${w}" height="${textH}" pointer-events="none"><div xmlns="http://www.w3.org/1999/xhtml" class="object-text ${o.type}${o.text?'':' placeholder'}" style="color:${ink};font-family:'${esc(o.font)}',sans-serif;font-size:${o.size}px;font-weight:${o.bold?800:500};text-align:${o.align}">${o.text&&hasParas(o)?parasHtml(o,board):esc(actual)}</div></foreignObject>`;}
 }
 return `<g data-id="${esc(o.id)}" class="object-group${o.locked?' locked':''}" transform="translate(${o.x} ${o.y})">${content}</g>`;
}
export function sceneMarkup(board,exporting=false){const index=new Map(board.items.map(o=>[o.id,o]));return [...board.items.filter(o=>o.type==='connector'),...board.items.filter(o=>o.type!=='connector')].map(o=>objectMarkup(o,board,exporting,index)).join('');}
export function standaloneSvg(board,bounds){
 const styles=`.object-text{box-sizing:border-box;width:100%;height:100%;overflow:hidden;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.35;padding:17px 20px;display:block}.object-text.text{padding:3px}.object-text.ellipse,.object-text.diamond{display:flex;align-items:center;justify-content:center;padding:25px;text-align:center}`;
 return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${Math.ceil(bounds.w)}" height="${Math.ceil(bounds.h)}" viewBox="${bounds.x} ${bounds.y} ${bounds.w} ${bounds.h}"><style>${styles}</style><rect x="${bounds.x}" y="${bounds.y}" width="${bounds.w}" height="${bounds.h}" fill="${colors(board).bg}"/>${sceneMarkup(board,true)}</svg>`;
}
// Lista: SVG puro (sin foreignObject) para que cada celda recorte su texto con un <svg> anidado.
// Los textos llevan class="list-text" para que la exportación PNG los sustituya por una imagen.
// Recorta con «…» el texto que no cabe en una celda (medida real de la fuente; estimación si no hay DOM).
const measureCtx=typeof document!=='undefined'?document.createElement('canvas').getContext('2d'):null,fitCache=new Map();
function textWidth(text,size,weight,font){if(!measureCtx)return text.length*size*.55;measureCtx.font=`${weight} ${size}px "${font}", Nunito, sans-serif`;return measureCtx.measureText(text).width;}
function fitText(text,width,size,weight,font){const key=text+'|'+width+'|'+size+'|'+weight+'|'+font;if(fitCache.has(key))return fitCache.get(key);let measure;if(measureCtx){measureCtx.font=`${weight} ${size}px "${font}", Nunito, sans-serif`;measure=s=>measureCtx.measureText(s).width;}else measure=s=>s.length*size*.55;let out=text;if(measure(text)>width){let lo=0,hi=text.length;while(lo<hi){const mid=(lo+hi+1)>>1;if(measure(text.slice(0,mid).trimEnd()+'…')<=width)lo=mid;else hi=mid-1;}out=text.slice(0,lo).trimEnd()+'…';}if(fitCache.size>4000)fitCache.clear();fitCache.set(key,out);return out;}
function listMarkup(o,board,{fill,ink,stroke},exporting){
 const w=o.w,h=o.h,font=esc(o.font),paper=fill==='none'?colors(board).paper:fill,line=stroke==='none'?paperTone(paper,-.12):stroke,cols=listColumns(o),top=LIST.title+LIST.header;
 const cell=(x,y,cw,ch,text,size,weight,extra='')=>{const shown=fitText(String(text),Math.max(1,cw-16),size,weight,o.font);return `<svg x="${x+8}" y="${y}" width="${Math.max(1,cw-14)}" height="${ch}"><text class="list-text" x="0" y="${ch/2+size*.36}" font-family="${font}" font-size="${size}" font-weight="${weight}" fill="${ink}"${extra}>${esc(shown)}${shown!==String(text)?`<title>${esc(text)}</title>`:''}</text></svg>`;};
 let out=`<rect class="card-shadow" y="3" width="${w}" height="${h}" rx="14" fill="#000" opacity="${board.background==='black'?.18:.045}" pointer-events="none"/><rect width="${w}" height="${h}" rx="14" fill="${paper}" stroke="${line}" stroke-width="${o.width}"/>`;
 out+=`<path d="M${LIST.pad},${LIST.title/2-6}h12v12h-12ZM${LIST.pad},${LIST.title/2-2}h12M${LIST.pad+4},${LIST.title/2-6}v12" fill="none" stroke="${ink}" stroke-width="1.4" opacity=".55" pointer-events="none"/>`+cell(LIST.pad+14,0,w-2*LIST.pad-14,LIST.title,o.text||'Lista',17,800);
 out+=`<rect x="1" y="${LIST.title}" width="${w-2}" height="${LIST.header}" fill="${paperTone(paper,-.04)}" pointer-events="none"/><path d="M0,${LIST.title}H${w}M0,${top}H${w}" stroke="${line}" stroke-width="1" pointer-events="none"/>`;
 cols.forEach((c,i)=>{out+=cell(c.x,LIST.title,c.w,LIST.header,o.cols[i]||'Columna '+(i+1),12.5,800,' opacity=".62" letter-spacing=".3"');if(i)out+=`<path d="M${c.x},${LIST.title}V${top+o.rows.length*LIST.row}" stroke="${line}" stroke-width="1" opacity=".55" pointer-events="none"/>`;});
 out+=`<path d="M${w-LIST.gutter},${LIST.title}V${top+o.rows.length*LIST.row}" stroke="${line}" stroke-width="1" opacity=".55" pointer-events="none"/>`;
 o.rows.forEach((r,ri)=>{const y=top+ri*LIST.row,cy=y+LIST.row/2;if(ri)out+=`<path d="M${LIST.pad},${y}H${w-LIST.pad}" stroke="${line}" stroke-width="1" opacity=".55" pointer-events="none"/>`;
  if(o.check)out+=`<rect class="list-check" x="${LIST.lead/2-8}" y="${cy-8}" width="16" height="16" rx="5" fill="${r.done?ink:'none'}" fill-opacity="${r.done?.82:0}" stroke="${ink}" stroke-opacity=".5" stroke-width="1.5"/>${r.done?`<path d="M${LIST.lead/2-4},${cy}l3,3 5-6" fill="none" stroke="${paper}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>`:''}`;
  else out+=`<text class="list-text" x="${LIST.lead/2}" y="${cy+4.5}" text-anchor="middle" font-family="${font}" font-size="12" fill="${ink}" opacity=".45">${ri+1}</text>`;
  r.cells.forEach((t,ci)=>{if(t)out+=cell(cols[ci].x,y,cols[ci].w,LIST.row,t,14,600,r.done&&ci===0?' text-decoration="line-through" opacity=".5"':r.done?' opacity=".5"':'');});});
 if(!exporting){const gx=w-LIST.gutter/2;
  o.rows.forEach((r,ri)=>{if(o.rows.length>1){const cy=top+ri*LIST.row+LIST.row/2;out+=`<g class="list-del"><rect x="${gx-11}" y="${cy-11}" width="22" height="22" rx="7"/><path d="M${gx-4},${cy-4}l8,8m0,-8l-8,8" stroke="${ink}" stroke-width="1.6" stroke-linecap="round"/></g>`;}});
  out+=`<g class="list-add"><rect x="${gx-12}" y="${LIST.title+5}" width="24" height="${LIST.header-10}" rx="7"/><path d="M${gx},${LIST.title+LIST.header/2-5}v10m-5,-5h10" stroke="${ink}" stroke-width="1.7" stroke-linecap="round"/><title>Añadir columna</title></g>`;
  out+=`<g class="list-add"><rect x="${LIST.pad-4}" y="${h-LIST.add+3}" width="${w-2*LIST.pad+8}" height="${LIST.add-8}" rx="8"/><text x="${LIST.pad+6}" y="${h-LIST.add/2+4.5}" font-family="${font}" font-size="13" font-weight="750" fill="${ink}">+ Añadir fila</text></g>`;}
 return out;
}

// Tareas al pie de una nota: casilla, texto recortado, barra de progreso y «+ Añadir tarea» (solo en pantalla).
function noteTasks(o,ink,paper,exporting){
 const top=taskTop(o),w=o.w,h=o.h,font=esc(o.font),done=o.tasks.filter(t=>t.done).length,line=paperTone(paper,-.16),bar=Math.max(0,w-2*TASK.pad),x=TASK.pad+TASK.box+8,cw=Math.max(20,w-x-30),f=Math.max(6,Math.min(30,w*.16,h*.22));
 let out=`<path d="M${TASK.pad},${top}H${w-TASK.pad}" stroke="${line}" stroke-width="1.5" stroke-linecap="round" pointer-events="none"/>${done?`<path class="task-progress" d="M${TASK.pad},${top}H${TASK.pad+bar*done/o.tasks.length}" stroke="${ink}" stroke-opacity=".6" stroke-width="2.5" stroke-linecap="round" pointer-events="none"/>`:''}`;
 o.tasks.forEach((t,i)=>{const y=top+i*TASK.row,cy=y+TASK.row/2,bx=TASK.pad;
  out+=`<rect class="task-check" x="${bx}" y="${cy-8}" width="${TASK.box}" height="${TASK.box}" rx="5" fill="${t.done?ink:'none'}" fill-opacity="${t.done?.82:0}" stroke="${ink}" stroke-opacity=".55" stroke-width="1.5"/>${t.done?`<path d="M${bx+4},${cy}l3,3 5-6" fill="none" stroke="${paper}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>`:''}`;
  if(t.text)out+=`<svg x="${x}" y="${y}" width="${cw}" height="${TASK.row}"><text class="list-text" x="0" y="${TASK.row/2+5}" font-family="${font}" font-size="14" font-weight="600" fill="${ink}"${t.done?' text-decoration="line-through" opacity=".5"':''}>${esc(t.text)}</text></svg>`;
  else if(!exporting)out+=`<text x="${x}" y="${cy+5}" font-family="${font}" font-size="14" font-weight="600" fill="${ink}" opacity=".32" pointer-events="none">Nueva tarea</text>`;
  if(!exporting){const gx=w-17;out+=`<g class="list-del"><rect x="${gx-10}" y="${cy-10}" width="20" height="20" rx="6"/><path d="M${gx-3.5},${cy-3.5}l7,7m0,-7l-7,7" stroke="${ink}" stroke-width="1.5" stroke-linecap="round"/><title>Quitar tarea</title></g>`;}});
 const ay=top+o.tasks.length*TASK.row;
 if(!exporting)out+=`<g class="list-add"><rect x="${TASK.pad-6}" y="${ay+2}" width="${Math.max(40,Math.min(140,w-2*TASK.pad-f))}" height="${TASK.add-6}" rx="8"/><text x="${TASK.pad}" y="${ay+TASK.add/2+4}" font-family="${font}" font-size="13" font-weight="750" fill="${ink}">+ Añadir tarea</text></g>`;
 out+=`<text x="${w-f-8}" y="${ay+TASK.add/2+4}" text-anchor="end" font-family="${font}" font-size="12" font-weight="800" fill="${ink}" opacity="${done===o.tasks.length?.75:.45}" pointer-events="none">${done}/${o.tasks.length}</text>`;
 return out;}
// Regla: cuerpo translúcido, marcas cada 10 (medias cada 50, números cada 100), marca central y ángulo.
export function rulerMarkup(r,active=false){const T=RULER.thickness,L=r.length,mid=L/2;let ticks='',labels='';
 for(let s=0;s<=L+.01;s+=10){const v=Math.round(s),len=v%100===0?18:v%50===0?12:7;ticks+=`M${s},0V${len}M${s},${T}V${T-len*.55}`;if(v%100===0&&v>0&&v<L-12&&Math.abs(v-mid)>30)labels+=`<text x="${s}" y="32">${v}</text>`;}
 const angle=((-Math.round(r.angle))%180+180)%180;
 return `<g class="ruler${active?' active':''}" data-ruler="${esc(r.id)}" transform="translate(${r.x} ${r.y}) rotate(${r.angle})"><rect class="ruler-body" width="${L}" height="${T}" rx="9"/><path class="ruler-edge" d="M0,0H${L}"/><path class="ruler-ticks" d="${ticks}"/><path class="ruler-center" d="M${mid-6},0L${mid},9L${mid+6},0ZM${mid-6},${T}L${mid},${T-9}L${mid+6},${T}Z"/><g class="ruler-labels">${labels}</g><text class="ruler-angle" x="${mid}" y="${T-14}">${angle}°</text></g>`;}