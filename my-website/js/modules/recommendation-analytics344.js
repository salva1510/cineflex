/* CineFlex Build 344.0 — profile-local recommendation analytics dashboard. */
(()=>{'use strict';
if(window.CineFlexRecommendationAnalytics344)return;
const GENRES={28:'Action',12:'Adventure',16:'Animation',35:'Comedy',80:'Crime',99:'Documentary',18:'Drama',10751:'Family',14:'Fantasy',36:'History',27:'Horror',10402:'Music',9648:'Mystery',10749:'Romance',878:'Sci-Fi',10770:'TV Movie',53:'Thriller',10752:'War',37:'Western',10759:'Action & Adventure',10762:'Kids',10763:'News',10764:'Reality',10765:'Sci-Fi & Fantasy',10766:'Soap',10767:'Talk',10768:'War & Politics'};
const $=id=>document.getElementById(id),read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k)||'null')??f}catch(_){return f}},profile=()=>localStorage.getItem('cineflex_profile')||'guest';
let observer=null,refreshQueued=false;
function metrics(){
 const pid=profile(),all=read('cineflex_profile_genres_v340',{})||{},genres=Array.isArray(all[pid])?all[pid]:[];
 const f=window.CineFlexTasteEngine?.getFeedback?.()||read('cineflex_recommendation_feedback_v342:'+pid,{});
 const liked=Array.isArray(f.liked)?f.liked:[],hidden=Array.isArray(f.hidden)?f.hidden:[],more=Array.isArray(f.moreGenres)?f.moreGenres:[];
 const uniqueGenres=[...new Set([...genres,...more].map(Number).filter(Number.isFinite))];
 const sync=window.CineFlexRecommendationSync343?.getStatus?.()||{ready:false,connected:false,profileId:''},memory=window.CineFlexTasteEngine?.getLearningMemory?.()||{totals:{},totalFeedback:0,positiveGenres:[],negativeGenres:[],historyCount:0};
 return{pid,genres,liked,hidden,more,uniqueGenres,sync,memory,shown:$('cf-ai-results')?.querySelectorAll('.cf-ai-card').length||0};
}
function syncLabel(m){
 if(!navigator.onLine)return ['Offline','Waiting for an internet connection'];
 if(m.pid==='guest')return ['Local only','Sign in and select a profile to enable cloud sync'];
 if(!m.sync.connected)return ['Waiting for profile','Cloud profile record is not currently available'];
 if(!m.sync.ready)return ['Connecting','Preparing profile sync'];
 if(m.sync.lastError)return ['Needs attention',m.sync.lastError];
 if(m.sync.pendingCount>0)return ['Pending updates',m.sync.pendingCount+' queued update group(s) waiting to sync'];
 if(m.sync.lastSuccessAt)return ['Synced', 'Last successful cloud write: '+new Date(m.sync.lastSuccessAt).toLocaleString()];
 return ['Connected — not yet confirmed','Cloud listener is active; no successful write has been confirmed yet'];
}
function render(){
 const root=$('cf-rec-analytics344');if(!root)return;
 const m=metrics(),[syncTitle,syncDesc]=syncLabel(m);
 const chips=m.genres.map(id=>GENRES[id]||('Genre '+id));
 const feedbackGenres=[...new Set(m.more.map(Number).filter(Number.isFinite))].map(id=>GENRES[id]||('Genre '+id));
 root.innerHTML='<div class="cf-ra-head"><div><span class="cf-ra-kicker">YOUR PROFILE INSIGHTS</span><h3>Recommendation Analytics <i>✦</i></h3><p>Understand how CineFlex is learning from this profile.</p></div><button type="button" data-ra-refresh><i class="fa-solid fa-arrows-rotate"></i><span>Update</span></button></div>'+
 '<div class="cf-ra-grid">'+metric('Favorite genres',m.genres.length,'Selected for this profile','fa-heart')+metric('Liked titles',m.liked.length,'Saved recommendation feedback','fa-thumbs-up')+metric('Hidden titles',m.hidden.length,'Titles marked not interested','fa-eye-slash')+metric('More like this',m.more.length,'Genre signals from feedback','fa-wand-magic-sparkles')+metric('Shown now',m.shown,'Current recommendation cards','fa-clapperboard')+metric('Learning history',m.memory.totalFeedback,'Recorded feedback actions','fa-brain')+'</div>'+
 '<div class="cf-ra-bottom"><section class="cf-ra-panel"><h4>Long-term learning memory</h4><div class="cf-ra-chips"><span>♥ Likes: '+(m.memory.totals.like||0)+'</span><span>✕ Not interested: '+(m.memory.totals['not-interested']||0)+'</span><span>✦ More like this: '+(m.memory.totals['more-like']||0)+'</span></div><h4 class="cf-ra-subhead">Positive learned genres</h4><div class="cf-ra-chips">'+(m.memory.positiveGenres.length?m.memory.positiveGenres.map(x=>'<span>'+esc(GENRES[x.id]||('Genre '+x.id))+' +'+x.value+'</span>').join(''):'<small>No positive learning signals yet.</small>')+'</div><h4 class="cf-ra-subhead">Genres to de-prioritize</h4><div class="cf-ra-chips">'+(m.memory.negativeGenres.length?m.memory.negativeGenres.map(x=>'<span>'+esc(GENRES[x.id]||('Genre '+x.id))+' '+x.value+'</span>').join(''):'<small>No negative learning signals yet.</small>')+'</div><h4 class="cf-ra-subhead">Favorite genres</h4><div class="cf-ra-chips">'+(chips.length?chips.map(x=>'<span>'+esc(x)+'</span>').join(''):'<small>No favorite genres selected yet.</small>')+'</div><h4 class="cf-ra-subhead">Genres reinforced by feedback</h4><div class="cf-ra-chips">'+(feedbackGenres.length?feedbackGenres.map(x=>'<span>'+esc(x)+'</span>').join(''):'<small>No “More like this” genre signals yet.</small>')+'</div></section>'+
 '<section class="cf-ra-panel cf-ra-sync"><div class="cf-ra-sync-icon"><i class="fa-solid fa-cloud-arrow-up"></i></div><div><h4>Cross-device sync</h4><b>'+esc(syncTitle)+'</b><p>'+esc(syncDesc)+'</p><small>Profile: '+esc(m.pid)+'</small></div></section></div>'+
 '<p class="cf-ra-note">Learning totals are cumulative profile-local feedback actions; the recent event list is capped at 500 entries. Learning memory is profile-specific and syncs through the signed-in cloud profile. Conflict recovery merges feedback from concurrent devices; sync readiness does not prove another device has received the latest changes.</p>';
 root.querySelector('[data-ra-refresh]')?.addEventListener('click',()=>{render();window.CineFlexRecommendationSync343?.refresh?.()});
 root.querySelector('[data-ra-sync]')?.addEventListener('click',async e=>{e.currentTarget.disabled=true;e.currentTarget.textContent='Syncing…';await window.CineFlexRecommendationSync343?.sync?.();setTimeout(render,500)});
 root.querySelector('[data-ra-recheck]')?.addEventListener('click',()=>window.CineFlexRecommendationSync343?.refresh?.());
}
function metric(label,value,desc,icon){return '<article class="cf-ra-stat"><span class="cf-ra-stat-icon"><i class="fa-solid '+icon+'"></i></span><strong>'+value+'</strong><b>'+label+'</b><small>'+desc+'</small></article>'}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function mount(){
 const taste=$('cf-ai-taste-engine');if(!taste||$('cf-rec-analytics344'))return false;
 const section=document.createElement('section');section.id='cf-rec-analytics344';section.className='cf-rec-analytics344';section.setAttribute('aria-live','polite');
 taste.insertAdjacentElement('afterend',section);render();return true;
}
function schedule(){if(refreshQueued)return;refreshQueued=true;requestAnimationFrame(()=>{refreshQueued=false;if(!mount())render()})}
function init(){
 mount();
 if(!observer){observer=new MutationObserver(()=>{if(!$('cf-rec-analytics344'))mount()});observer.observe(document.body,{childList:true,subtree:true})}
 ['cineflex:favorite-genres-updated','cineflex:recommendation-feedback-updated','cineflex:recommendation-learning-updated','cineflex:profile-switched','cineflex-profile-changed','cineflex-auth-state','cineflex:watch-synced','cineflex:learning-sync-status','online','offline','storage'].forEach(ev=>window.addEventListener(ev,schedule));
 schedule();
}
window.CineFlexRecommendationAnalytics344={refresh:render,getMetrics:metrics};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();