/* CineFlex Mobile Pro 318.0 — Android install prompt + iOS Add to Home Screen guide. */
(()=>{'use strict';if(window.CineFlexMobilePro)return;
let deferredPrompt=null,bar=null;
const isStandalone=()=>window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true;
const isIOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)&&!window.MSStream;
const isAndroid=()=>/android/i.test(navigator.userAgent);
const dismissed=()=>{try{return sessionStorage.getItem('cf_mobile_install_dismissed')==='1'}catch(_){return false}};
function make(){
 if(bar||!document.body||isStandalone()||dismissed())return;
 bar=document.createElement('aside');bar.className='cf-mobile-install';bar.setAttribute('aria-label','Install CineFlex app');
 bar.innerHTML='<div class="cf-mobile-install-mark"><i class="fa-solid fa-clapperboard"></i></div><div class="cf-mobile-install-copy"><b>Get the CineFlex App</b><span>Install for a cleaner, app-like experience</span></div><button type="button" class="cf-mobile-install-action" id="cf-mobile-install-action">Install</button><button type="button" class="cf-mobile-install-close" aria-label="Dismiss install suggestion">×</button>';
 document.body.appendChild(bar);
 bar.querySelector('.cf-mobile-install-close').addEventListener('click',()=>{bar.remove();bar=null;try{sessionStorage.setItem('cf_mobile_install_dismissed','1')}catch(_){}});
 bar.querySelector('#cf-mobile-install-action').addEventListener('click',install);
}
async function install(){
 if(deferredPrompt){deferredPrompt.prompt();try{await deferredPrompt.userChoice}catch(_){}deferredPrompt=null;if(bar){bar.remove();bar=null}return}
 if(isIOS()){showIOSGuide();return}
 if(isAndroid()){showAndroidGuide();return}
 showGenericGuide();
}
function showIOSGuide(){
 const modal=makeModal('Install CineFlex on iPhone or iPad','<ol><li>Open CineFlex in <b>Safari</b>.</li><li>Tap the <b>Share</b> button.</li><li>Scroll and choose <b>Add to Home Screen</b>.</li><li>Tap <b>Add</b> to finish.</li></ol><p class="cf-mobile-note">If “Add to Home Screen” is missing, make sure you are using Safari rather than an in-app browser.</p>');
 return modal;
}
function showAndroidGuide(){
 return makeModal('Install CineFlex on Android','<ol><li>Open CineFlex in <b>Chrome</b>.</li><li>Tap the browser menu <b>⋮</b>.</li><li>Choose <b>Install app</b> or <b>Add to Home screen</b>.</li><li>Confirm the installation.</li></ol>');
}
function showGenericGuide(){return makeModal('Add CineFlex to your device','<p>Open CineFlex in your browser menu and look for <b>Install app</b> or <b>Add to Home Screen</b>.</p>');}
function makeModal(title,body){
 let modal=document.getElementById('cf-mobile-install-guide');if(modal)modal.remove();
 modal=document.createElement('div');modal.id='cf-mobile-install-guide';modal.className='cf-mobile-guide-backdrop';
 modal.innerHTML='<section class="cf-mobile-guide" role="dialog" aria-modal="true" aria-labelledby="cf-mobile-guide-title"><button class="cf-mobile-guide-close" type="button" aria-label="Close">×</button><div class="cf-mobile-guide-icon"><i class="fa-solid fa-mobile-screen-button"></i></div><h2 id="cf-mobile-guide-title">'+title+'</h2>'+body+'<button class="cf-mobile-guide-done" type="button">Got it</button></section>';
 document.body.appendChild(modal);
 const close=()=>modal.remove();modal.querySelectorAll('.cf-mobile-guide-close,.cf-mobile-guide-done').forEach(b=>b.addEventListener('click',close));
 modal.addEventListener('click',e=>{if(e.target===modal)close()});
 modal.querySelector('.cf-mobile-guide-done').focus();
 return modal;
}
function init(){
 if(isStandalone())return;
 if(!isIOS()&&!isAndroid()&&!window.matchMedia('(max-width: 820px)').matches)return;
 make();
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;if(!bar)init()});
window.addEventListener('appinstalled',()=>{deferredPrompt=null;if(bar){bar.remove();bar=null}});
window.CineFlexMobilePro={install,showIOSGuide,isInstalled:isStandalone};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();