/* CineFlex Smart Search Pro 321.0 */
(()=>{'use strict';
if(window.CineFlexSmartSearch)return;
const KEY='cineflex_recent_searches_v321', $=id=>document.getElementById(id);
let panel=null, recognition=null;
const read=()=>{try{const v=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(v)?v.slice(0,8):[]}catch(_){return[]}};
const save=q=>{const v=[q,...read().filter(x=>x.toLowerCase()!==q.toLowerCase())].slice(0,8);localStorage.setItem(KEY,JSON.stringify(v));render()};
const escape=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function render(){const host=$('cf-smart-search-tools');if(!host)return;const items=read();host.innerHTML='<div class="cf-ss-head"><span>RECENT SEARCHES</span><button type="button" id="cf-ss-clear">Clear</button></div>'+(items.length?'<div class="cf-ss-chips">'+items.map(x=>'<button type="button" data-query="'+escape(x)+'"><i class="fa-solid fa-clock-rotate-left"></i> '+escape(x)+'</button>').join('')+'</div>':'<p class="cf-ss-empty">Your recent searches will appear here.</p>')+'<div class="cf-ss-head cf-ss-trending-head"><span>QUICK SEARCH</span></div><div class="cf-ss-chips">'+['Action','Comedy','Horror','K-drama','Anime','Filipino Movies'].map(x=>'<button type="button" data-query="'+x+'">'+x+'</button>').join('')+'</div>'}
function setup(){const overlay=$('search-overlay'),input=$('searchInput'),results=$('search-results');if(!overlay||!input||!results)return;
if(!$('cf-smart-search-tools')){panel=document.createElement('div');panel.id='cf-smart-search-tools';panel.className='cf-smart-search-tools';overlay.insertBefore(panel,results);render()}
if(!$('cf-ss-voice')){const wrap=input.parentElement;if(wrap){const voice=document.createElement('button');voice.id='cf-ss-voice';voice.type='button';voice.className='cf-ss-voice';voice.title='Voice search';voice.setAttribute('aria-label','Voice search');voice.innerHTML='<i class="fa-solid fa-microphone"></i>';wrap.insertBefore(voice,wrap.querySelector('i.fa-xmark')||null);voice.addEventListener('click',startVoice)}}
panel?.addEventListener('click',e=>{const q=e.target.closest('[data-query]');if(q){input.value=q.dataset.query;window.processSearch?.(input.value);input.focus();save(q.dataset.query)}if(e.target.closest('#cf-ss-clear')){localStorage.removeItem(KEY);render()}});
input.addEventListener('keydown',e=>{if(e.key==='Enter'&&input.value.trim().length>=2)save(input.value.trim());if(e.key==='Escape')window.closeSearch?.()});
input.addEventListener('input',()=>{const has=input.value.trim().length>0;if(panel)panel.hidden=has});
const oldOpen=window.openSearch;if(typeof oldOpen==='function'&&!oldOpen.__cf321){const fn=function(){oldOpen.apply(this,arguments);render();if(panel)panel.hidden=!!input.value.trim()};fn.__cf321=true;window.openSearch=fn}
const oldClose=window.closeSearch;if(typeof oldClose==='function'&&!oldClose.__cf321){const fn=function(){oldClose.apply(this,arguments);if(panel)panel.hidden=false};fn.__cf321=true;window.closeSearch=fn}
}
function startVoice(){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){alert('Voice search is not supported in this browser. You can still use text search.');return}try{recognition?.stop();recognition=new SR();recognition.lang='fil-PH';recognition.interimResults=false;recognition.maxAlternatives=1;const button=$('cf-ss-voice');button?.classList.add('listening');recognition.onresult=e=>{const q=e.results?.[0]?.[0]?.transcript?.trim();if(q){const input=$('searchInput');input.value=q;window.processSearch?.(q);save(q);if(panel)panel.hidden=true}};recognition.onerror=e=>console.warn('Voice search:',e.error);recognition.onend=()=>button?.classList.remove('listening');recognition.start()}catch(e){console.warn('Voice search unavailable',e)}}
document.addEventListener('keydown',e=>{const tag=e.target?.tagName;if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!['INPUT','TEXTAREA','SELECT'].includes(tag)){e.preventDefault();window.openSearch?.()}if(e.key==='Escape'&&$('search-overlay')?.style.display!=='none')window.closeSearch?.()});
window.CineFlexSmartSearch={open:()=>window.openSearch?.(),recent:read,voice:startVoice};
document.addEventListener('DOMContentLoaded',setup);if(document.readyState!=='loading')setup();
})();