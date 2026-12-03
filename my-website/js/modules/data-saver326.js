/* CineFlex Adaptive Data Saver Pro 326.0 — network-aware TMDB image optimization */
(()=>{'use strict';if(window.CineFlexDataSaver326)return;
const KEY='cineflex_data_saver_326',MODE={AUTO:'auto',ON:'on',OFF:'off'};
let mode=MODE.AUTO,active=false,observer=null,refreshTimer=0;
const conn=()=>navigator.connection||navigator.mozConnection||navigator.webkitConnection||null;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function readMode(){try{const v=localStorage.getItem(KEY);return Object.values(MODE).includes(v)?v:MODE.AUTO}catch(_){return MODE.AUTO}}
function networkLabel(){const c=conn();if(!navigator.onLine)return'Offline';if(!c)return'Network status unavailable';const type=c.effectiveType?c.effectiveType.toUpperCase():'Connected';const down=Number(c.downlink);return type+(down>0?' · '+down+' Mbps':'')+(c.saveData?' · browser Data Saver':'')}
function autoShouldSave(){const c=conn();return !!(c&&(c.saveData||['slow-2g','2g'].includes(c.effectiveType)))}
function shouldSave(){return mode===MODE.ON||(mode===MODE.AUTO&&autoShouldSave())}
function smaller(url){if(!url||!/^https?:\/\/image\.tmdb\.org\/t\/p\//i.test(url))return url;return url.replace(/\/w342(?=\/)/,'/w185').replace(/\/w500(?=\/)/,'/w185').replace(/\/w780(?=\/)/,'/w300').replace(/\/w1280(?=\/)/,'/w300')}
function tuneImage(img){
 if(!(img instanceof HTMLImageElement))return;
 const current=img.getAttribute('src')||'';
 if(active){
  if(current&&!current.includes('data-cf326-optimized')){const next=smaller(current);if(next!==current&&img.dataset.cf326Applied!==next){img.dataset.cf326OriginalSrc=current;img.dataset.cf326Applied=next;img.setAttribute('src',next)}}
  const set=img.getAttribute('srcset')||'';
  if(set.includes('image.tmdb.org')){if(!img.dataset.cf326OriginalSrcset)img.dataset.cf326OriginalSrcset=set;img.removeAttribute('srcset')}
 }else{
  if(img.dataset.cf326OriginalSrc&&current===img.dataset.cf326Applied){img.setAttribute('src',img.dataset.cf326OriginalSrc)}
  delete img.dataset.cf326OriginalSrc;delete img.dataset.cf326Applied;
  if(img.dataset.cf326OriginalSrcset){img.setAttribute('srcset',img.dataset.cf326OriginalSrcset);delete img.dataset.cf326OriginalSrcset}
 }
}
function scan(root=document){if(root instanceof HTMLImageElement)tuneImage(root);root.querySelectorAll?.('img').forEach(tuneImage)}
function apply(){
 const next=shouldSave();if(next!==active){active=next;document.documentElement.classList.toggle('cf326-data-saver',active);scan();if(observer)observer.disconnect();observer=new MutationObserver(records=>{for(const r of records){if(r.type==='attributes')tuneImage(r.target);else r.addedNodes.forEach(n=>{if(n.nodeType===1)scan(n)})}});observer.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['src','srcset']})}
 document.documentElement.classList.toggle('cf326-data-saver',active);updatePanel();
}
function setMode(next){if(!Object.values(MODE).includes(next))return;mode=next;try{localStorage.setItem(KEY,mode)}catch(_){}apply()}
function ensurePanel(){
 if(document.getElementById('cf326-data-saver'))return;
 const el=document.createElement('section');el.id='cf326-data-saver';el.className='cf326-shell';el.hidden=true;
 el.innerHTML='<div class="cf326-backdrop" data-close></div><div class="cf326-panel" role="dialog" aria-modal="true" aria-labelledby="cf326-title"><button class="cf326-close" type="button" data-close aria-label="Close">×</button><span class="cf326-kicker">CINEFLEX PERFORMANCE</span><h2 id="cf326-title">Data Saver Pro</h2><p class="cf326-lead">Reduce poster image data on supported connections without changing your streaming provider or video quality.</p><div class="cf326-network"><span>NETWORK</span><b id="cf326-network">Checking…</b><span id="cf326-state" class="cf326-state"></span></div><div class="cf326-options" role="group" aria-label="Data saver mode"><button type="button" data-mode="auto">AUTO<strong>Smart detect</strong></button><button type="button" data-mode="on">ON<strong>Save data</strong></button><button type="button" data-mode="off">OFF<strong>Original images</strong></button></div><div class="cf326-detail"><i class="fa-solid fa-images"></i><div><b>Optimized catalog images</b><span>Uses smaller TMDB poster and backdrop variants where available</span></div></div><div class="cf326-detail"><i class="fa-solid fa-wand-magic-sparkles"></i><div><b>Less visual overhead</b><span>Reduces decorative motion while Data Saver is active</span></div></div><p class="cf326-footnote">This feature does not lower video resolution, control buffering, or change third-party player streams. Actual savings depend on which images the catalog loads.</p></div>';
 document.body.appendChild(el);
 el.addEventListener('click',e=>{if(e.target.closest('[data-close]'))close()});
 el.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.mode)));
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!el.hidden)close()});
}
function updatePanel(){
 const menu=document.getElementById('cf326-menu-state');if(menu)menu.textContent=mode.toUpperCase()+(active?' · ON':'');
 const el=document.getElementById('cf326-data-saver');if(!el)return;
 const n=el.querySelector('#cf326-network'),s=el.querySelector('#cf326-state');
 if(n)n.textContent=networkLabel();
 if(s){s.textContent=active?'ACTIVE · image saving enabled':'STANDARD · original image sizes';s.classList.toggle('is-active',active)}
 el.querySelectorAll('[data-mode]').forEach(b=>{const selected=b.dataset.mode===mode;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected))});
}
function open(){ensurePanel();const el=document.getElementById('cf326-data-saver');el.hidden=false;document.body.classList.add('cf326-open');updatePanel();el.querySelector('[data-mode="'+mode+'"]')?.focus()}
function close(){const el=document.getElementById('cf326-data-saver');if(el)el.hidden=true;document.body.classList.remove('cf326-open')}
function addMenuEntry(){
 const personal=[...document.querySelectorAll('.drawer-section')].find(x=>x.querySelector('h4')?.textContent.trim()==='Personal');
 if(!personal||personal.querySelector('[data-cf326-open]'))return;
 const b=document.createElement('button');b.type='button';b.className='drawer-item';b.dataset.cf326Open='1';b.innerHTML='<i class="fa-solid fa-gauge-high"></i><span>Data Saver Pro</span><span class="cf326-menu-state" id="cf326-menu-state">AUTO</span>';
 b.addEventListener('click',()=>{if(typeof window.closeMenuDrawer==='function')window.closeMenuDrawer();open()});personal.appendChild(b);
}
function init(){
 mode=readMode();ensurePanel();addMenuEntry();apply();
 const menuObserver=new MutationObserver(addMenuEntry);menuObserver.observe(document.body,{childList:true,subtree:true});
 const c=conn();c?.addEventListener?.('change',apply);window.addEventListener('online',apply);window.addEventListener('offline',apply);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)apply()});
}
window.CineFlexDataSaver326={open,close,setMode,get mode(){return mode},get active(){return active},refresh:apply,version:'326.0'};
window.cfOpenDataSaver=open;
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();