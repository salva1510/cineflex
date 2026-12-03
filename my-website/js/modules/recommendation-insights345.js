/* CineFlex Build 345.0 — transparent recommendation explanations. */
(()=>{'use strict';
if(window.CineFlexRecommendationInsights345)return;
const GENRES={28:'Action',12:'Adventure',16:'Animation',35:'Comedy',80:'Crime',99:'Documentary',18:'Drama',10751:'Family',14:'Fantasy',36:'History',27:'Horror',10402:'Music',9648:'Mystery',10749:'Romance',878:'Sci-Fi',10770:'TV Movie',53:'Thriller',10752:'War',37:'Western',10759:'Action & Adventure',10762:'Kids',10763:'News',10764:'Reality',10765:'Sci-Fi & Fantasy',10766:'Soap',10767:'Talk',10768:'War & Politics'};
const $=s=>document.querySelector(s),read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k)||'null')??f}catch(_){return f}};
const profile=()=>localStorage.getItem('cineflex_profile')||'guest',type=x=>x?.media_type||(x?.type==='tv'||x?.first_air_date||x?.name?'tv':'movie'),genres=x=>(x?.genre_ids||x?.genres?.map(g=>g.id)||[]).map(Number);
const key=x=>type(x)+':'+x.id;
function seeds(){
 const signals=read('cineflex_taste_signals_v2',{items:[]}),list=read('cineflex_watchlist',[]),cont=Array.isArray(window.continueWatching)?window.continueWatching:[],progress=read('cineflex_progress_v2',{});
 const cloud=window.CineFlexTasteEngine?.getSources?.()||[];
 return [...(signals.items||[]),...(Array.isArray(list)?list:[]),...cont,...Object.values(progress).map(x=>x?.item).filter(Boolean),...cloud].filter(x=>x?.id).filter((x,i,a)=>a.findIndex(y=>String(y.id)===String(x.id)&&type(y)===type(x))===i).slice(0,30);
}
function context(){
 const pid=profile(),all=read('cineflex_profile_genres_v340',{})||{},selected=Array.isArray(all[pid])?all[pid].map(Number):[];
 const prefs=read('cineflex_ai_taste_v320:'+pid,{genres:[]}),chosen=selected.length?selected:(prefs.genres||[]).map(Number),f=window.CineFlexTasteEngine?.getFeedback?.()||read('cineflex_recommendation_feedback_v342:'+pid,{});
 const watched=seeds(),counts={};watched.forEach((s,i)=>genres(s).forEach(g=>counts[g]=(counts[g]||0)+(i<3?4:i<8?2:1)));
 const inferred=Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([id])=>Number(id));
 return{chosen,inferred,more:(f.moreGenres||[]).map(Number),liked:f.liked||[],watchedCount:watched.length};
}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function explain(item,score,ctx){
 const exact=window.CineFlexTasteEngine?.getRecommendationInsight?.(item);
 const gs=genres(item),selected=exact?.selectedGenres||gs.filter(g=>ctx.chosen.includes(g)),history=exact?.historyGenres||gs.filter(g=>ctx.inferred.includes(g)),feedback=exact?.feedbackGenres||gs.filter(g=>ctx.more.includes(g)),liked=exact?.liked??ctx.liked.includes(key(item));
 const components=(exact?.components||[{label:'Base discovery score',value:48},{label:'Favorite genre match',value:selected.length*10},{label:'Watch-history genre match',value:history.length*5},{label:'More like this feedback',value:feedback.length*9},{label:'Previously liked title bonus',value:liked?8:0},{label:'TMDB rating influence',value:Math.min(10,Number(item.vote_average)||0)/10*13},{label:'Popularity influence',value:Math.min(1,Math.log10(Math.max(1,Number(item.popularity)||1))/5)*6}]).map(x=>[x.label,x.value]);
 const labels=a=>a.length?a.map(g=>GENRES[g]||('Genre '+g)).join(', '):'No direct match';
 const positives=[];
 if(selected.length)positives.push('Matches your selected genres: '+labels(selected)+'.');
 if(history.length)positives.push('Shares genres with titles in your watch-history signals: '+labels(history)+'.');
 if(feedback.length)positives.push('Matches genres reinforced by “More like this”: '+labels(feedback)+'.');
 if(liked)positives.push('This title is already in your liked recommendation feedback.');
 if(!positives.length)positives.push('Included through discovery results; its rating and popularity can influence its position even without a direct genre match.');
 if(exact?.learningBoost>0)positives.push('Your earlier positive feedback is increasing this title’s rank for: '+labels(exact.learningGenres||[])+'.');
 if(exact?.learningBoost<0)positives.push('Your earlier negative feedback is reducing this title’s rank for: '+labels(exact.learningGenres||[])+'.');
 positives.push('TMDB rating: '+Number(item.vote_average||0).toFixed(1)+'/10; popularity signal: '+(Number(item.popularity)||0).toFixed(1)+'.');
 return '<div class="cf-ri-panel" hidden><div class="cf-ri-panel-head"><b><i class="fa-solid fa-lightbulb"></i> Why this was recommended</b><span>'+score+'% taste match</span></div><ul>'+positives.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul><div class="cf-ri-breakdown"><b>Score contribution</b>'+components.map(([label,value])=>'<div><span>'+esc(label)+'</span><strong>'+(Number(value)>=0?'+':'')+Number(value).toFixed(value%1?2:0)+'</strong></div>').join('')+'</div><p>Score is calculated by CineFlex using the factors above and capped at 99. It is a ranking estimate, not a probability that you will enjoy the title or an AI-generated judgment.</p></div>';
}
function decorate(card,ctx){
 if(card.dataset.ri345==='1')return;
 let item;try{item=JSON.parse(decodeURIComponent(card.dataset.aiItem||''))}catch(_){return}
 const score=Number(card.querySelector('.cf-ai-score')?.textContent.match(/\d+/)?.[0]||0);
 const info=card.querySelector('.cf-ai-card-info');if(!info)return;
 const button=document.createElement('button');button.type='button';button.className='cf-ri-toggle';button.setAttribute('aria-expanded','false');button.innerHTML='<i class="fa-solid fa-circle-info"></i> Why recommended';
 const holder=document.createElement('div');holder.innerHTML=explain(item,score,ctx);const panel=holder.firstElementChild;
 button.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();const opening=panel.hidden;panel.hidden=!opening;button.setAttribute('aria-expanded',String(opening));button.innerHTML=opening?'<i class="fa-solid fa-chevron-up"></i> Hide explanation':'<i class="fa-solid fa-circle-info"></i> Why recommended'});
 const feedback=info.querySelector('.cf-ai-feedback');if(feedback)info.insertBefore(button,feedback);else info.appendChild(button);
 info.appendChild(panel);card.dataset.ri345='1';
}
function scan(){const root=$('#cf-ai-results');if(!root)return;const ctx=context();root.querySelectorAll('.cf-ai-card').forEach(card=>decorate(card,ctx))}
let observer;
function init(){
 const start=()=>{const root=$('#cf-ai-results');if(!root){setTimeout(start,500);return}scan();observer=new MutationObserver(()=>scan());observer.observe(root,{childList:true,subtree:true});};
 start();
 ['cineflex:favorite-genres-updated','cineflex:recommendation-feedback-updated','cineflex:profile-switched','cineflex-profile-changed','cineflex:watch-synced','storage'].forEach(e=>window.addEventListener(e,()=>{document.querySelectorAll('.cf-ai-card[data-ri345="1"]').forEach(c=>{c.dataset.ri345='0';c.querySelector('.cf-ri-toggle')?.remove();c.querySelector('.cf-ri-panel')?.remove()});scan()}));
}
window.CineFlexRecommendationInsights345={refresh:scan};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();