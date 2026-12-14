import {newBoard,validate} from './model.js';
const native=!!window.chrome?.webview;
const requests=new Map();
if(native)window.chrome.webview.addEventListener('message',e=>{const r=requests.get(e.data.id);if(r){clearTimeout(r.timer);requests.delete(e.data.id);e.data.error?r.reject(Error(e.data.error)):r.resolve(e.data.result);}});
let dbPromise;
function db(){return dbPromise??=new Promise((resolve,reject)=>{const r=indexedDB.open('nimbo-local',1);r.onupgradeneeded=()=>r.result.createObjectStore('boards',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function query(mode,fn){const d=await db();return new Promise((resolve,reject)=>{const t=d.transaction('boards',mode),r=fn(t.objectStore('boards'));t.oncomplete=()=>resolve(r.result);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error||Error('No se pudo guardar el tablero.'));});}
export async function bridge(command,args={}){
 if(native)return new Promise((resolve,reject)=>{const id=crypto.randomUUID(),timer=setTimeout(()=>{requests.delete(id);reject(Error('La operación tardó demasiado. Tu tablero sigue abierto.'));},120000);requests.set(id,{resolve,reject,timer});window.chrome.webview.postMessage({id,command,args});});
 if(command==='init')return {preferences:JSON.parse(localStorage.getItem('nimbo-preferences')||'null'),boards:await bridge('listBoards'),native:false};
 if(command==='listBoards')return (await query('readonly',s=>s.getAll())).map(b=>({id:b.id,title:b.title,modifiedAt:b.modifiedAt,count:b.items.length,preview:b}));
 if(command==='loadBoard'){const b=await query('readonly',s=>s.get(args.id));if(!b)throw Error('No se encontró ese tablero.');return b;}
 if(command==='saveBoard'){await query('readwrite',s=>s.put(args.board));return {saved:true};}
 if(command==='deleteBoard'){await query('readwrite',s=>s.delete(args.id));return {deleted:true};}
 if(command==='savePreferences'){localStorage.setItem('nimbo-preferences',JSON.stringify(args));return {saved:true};}
 if(command==='saveAs'){download(JSON.stringify(args.board),args.board.title+'.nimbo','application/json');return {saved:true,exportOnly:true};}
 if(command==='export'){download(Uint8Array.from(atob(args.base64),c=>c.charCodeAt(0)),args.name+args.extension,args.mime);return {saved:true};}
 if(command==='closeReady'||command==='closeFailed')return {};
 // The browser test build has no trash or versions: deleting there stays permanent.
 if(command==='listTrash'||command==='listVersions')return [];
 throw Error('Esta acción requiere la aplicación Windows.');
}
export function download(data,name,mime){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([data],{type:mime}));a.href=url;a.download=name.replace(/[\\/:*?"<>|]/g,'');a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);}
export {native};
