import {icon} from './icons.js';

export function initPanels(viewport,onToggle){
 for(const [name,label] of [['tools','herramientas'],['inspector','propiedades']]){
  const button=document.createElement('button');button.className=`panel-toggle ${name}-toggle`;button.dataset.panel=name;button.setAttribute('aria-controls',name);button.innerHTML=`<span class="pt-icon">${icon(name==='tools'?'pen':'palette')}</span><span class="pt-chev">${icon('chevron')}</span>`;button.onclick=()=>onToggle(name);viewport.append(button);
 }
}
export function syncPanels(prefs){
 for(const [name,label] of [['tools','herramientas'],['inspector','propiedades']]){
  const hidden=!!prefs[`${name}Hidden`],button=document.querySelector(`[data-panel="${name}"]`);
  document.body.classList.toggle(`${name}-hidden`,hidden);button.setAttribute('aria-expanded',String(!hidden));button.title=`${hidden?'Mostrar':'Ocultar'} ${label}`;button.setAttribute('aria-label',button.title);
 }
}
