/* CineFlex Mobile Player Pro 318.1 — touch toolbar and screen wake lock. */
(()=>{'use strict';if(window.CineFlexMobilePlayer)return;
let wakeLock=null,toolbar=null;
const $=id=>document.getElementById(id);
async function requestWakeLock(){try{if('wakeLock'in navigator&&document.visibilityState==='visible')wakeLock=await navigator.wakeLock.request('screen')}catch(e){/* unsupported or denied */}}
async function releaseWakeLock(){try{await wakeLock?.release()}catch(e){}wakeLock=null}
function tap(id){const el=$(id);if(el&&!el.disabled)el.click()}
function build(){
 const wrap=$('playerFrameWrap');if(!wrap||toolbar)return;
 toolbar=document.createElement('nav');toolbar.className='cf-mobile-player-dock';toolbar.setAttribute('aria-label','Quick player controls');
 toolbar.innerHTML='<button type="button" data-action="back"><i class="fa-solid fa-arrow-left"></i><span>Back</span></button><button type="button" data-action="reload"><i class="fa-solid fa-rotate-right"></i><span>Reload</span></button><button type="button" data-action="fullscreen" class="cf-mobile-player-primary"><i class="fa-solid fa-expand"></i><span>Fullscreen</span></button><button type="button" data-action="episodes"><i class="fa-solid fa-list"></i><span>Episodes</span></button>';
 wrap.insertAdjacentElement('afterend',toolbar);
 toolbar.addEventListener('click',e=>{const b=e.target.closest('button[data-action]');if(!b)return;switch(b.dataset.action){case'back':tap('backBtn');break;case'reload':tap('reloadBtn');break;case'fullscreen':tap('fullscreenBtn');break;case'episodes':$('episodesSection')?.scrollIntoView({behavior:'smooth',block:'start'});break;}});
}
function init(){build();requestWakeLock();document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')requestWakeLock();else releaseWakeLock()});window.addEventListener('pagehide',releaseWakeLock);window.addEventListener('pageshow',()=>{if(document.visibilityState==='visible')requestWakeLock()});}
window.CineFlexMobilePlayer={requestWakeLock,releaseWakeLock};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();