const symbols={minimize:'M3 8.5h10',maximize:'M3.5 3.5h9v9h-9z',restore:'M5.5 3.5h7v7M3.5 5.5h7v7h-7z',close:'m3.5 3.5 9 9m-9 0 9-9'};
const svg=name=>`<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true"><path d="${symbols[name]}"/></svg>`;
export function windowState(state){const maximized=state==='maximized';document.body.classList.toggle('window-maximized',maximized);document.querySelectorAll('[data-window="maximize"]').forEach(b=>{b.innerHTML=svg(maximized?'restore':'maximize');b.title=maximized?'Restaurar ventana':'Maximizar';b.setAttribute('aria-label',b.title);});}
export function initChrome(native,bridge){if(!native)return;document.body.classList.add('native-app');
 const controls=()=>`<div class="window-controls" aria-label="Controles de ventana"><button class="window-button" data-window="minimize" aria-label="Minimizar" title="Minimizar">${svg('minimize')}</button><button class="window-button" data-window="maximize" aria-label="Maximizar" title="Maximizar">${svg('maximize')}</button><button class="window-button window-close" data-window="close" aria-label="Cerrar Nimbo" title="Cerrar Nimbo">${svg('close')}</button></div>`;
 document.querySelectorAll('.home-header,.topbar').forEach(header=>header.insertAdjacentHTML('beforeend',controls()));
 const bar=document.createElement('div');bar.className='focus-window-bar';bar.innerHTML='<span>Nimbo</span>'+controls();document.body.append(bar);
 // The browser now covers the entire client: resize from transparent edge grips,
 // without reserving a visible native padding strip around the canvas.
 for(const direction of ['left','right','top','bottom','top-left','top-right','bottom-left','bottom-right']){const grip=document.createElement('div');grip.className=`resize-grip resize-${direction}`;grip.setAttribute('aria-hidden','true');grip.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();e.stopPropagation();bridge('resizeWindow',{direction}).catch(()=>{});};document.body.append(grip);}
 document.addEventListener('click',async e=>{const button=e.target.closest('[data-window]');if(!button)return;try{const info=await bridge('window',{action:button.dataset.window});windowState(info.state);}catch{document.querySelector('#save-status').textContent='No se pudo cambiar la ventana. Inténtalo de nuevo.';}});
 window.chrome.webview.addEventListener('message',e=>{if(e.data.event==='windowState')windowState(e.data.state);});
}
