(()=>{
'use strict';
const API_KEY='742aa17a327005b91fb6602054523286';
const BASE='https://api.themoviedb.org/3';
const IMG='https://image.tmdb.org/t/p/w342';
const q=new URLSearchParams(location.search),id=q.get('id'),type=q.get('type')==='tv'?'tv':'movie';
let details=null,season=1,episodeController=null,episodeSequence=0,trailerController=null;
const $=x=>document.getElementById(x);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CACHE_KEY='cineflex_details_cache_v1',CACHE_TTL=30*60*1000;
function toast(t){const e=$('toast');if(!e)return;e.textContent=t;e.classList.add('show');clearTimeout(e._timer);e._timer=setTimeout(()=>e.classList.remove('show'),1700)}
function cacheRead(key){try{const c=JSON.parse(sessionStorage.getItem(CACHE_KEY)||'{}')[key];return c&&Date.now()-c.savedAt<CACHE_TTL?c.data:null}catch{return null}}
function cacheWrite(key,data){try{const c=JSON.parse(sessionStorage.getItem(CACHE_KEY)||'{}');c[key]={savedAt:Date.now(),data};Object.keys(c).sort((a,b)=>c[b].savedAt-c[a].savedAt).slice(20).forEach(k=>delete c[k]);sessionStorage.setItem(CACHE_KEY,JSON.stringify(c))}catch{}}
async function api(path,{signal,cache=true}={}){
 const key=path;
 if(cache){const hit=cacheRead(key);if(hit)return hit}
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
 const abort=()=>controller.abort();signal?.addEventListener('abort',abort,{once:true});
 try{const res=await fetch(BASE+path,{signal:controller.signal});if(!res.ok)throw new Error('TMDB HTTP '+res.status);const data=await res.json();if(cache)cacheWrite(key,data);return data}
 finally{clearTimeout(timer);signal?.removeEventListener('abort',abort)}
}
function detailsUrl(x,t){const p=new URLSearchParams({id:String(x.id),type:t||x.media_type||type,title:x.title||x.name||'CineFlex'});if(x.backdrop_path)p.set('backdrop',x.backdrop_path);if(x.poster_path)p.set('poster',x.poster_path);return 'details.html?'+p}
function watchUrl(ep=1){const p=new URLSearchParams({id:String(id),type,title:details?.title||details?.name||q.get('title')||'CineFlex',season:String(season),episode:String(ep)});if(details?.backdrop_path)p.set('backdrop',details.backdrop_path);if(details?.poster_path)p.set('poster',details.poster_path);return 'watch.html?'+p}
function signedIn(){try{return !!(window.auth&&window.auth.currentUser)}catch{return false}}
function listData(){if(!signedIn())return[];try{return JSON.parse(localStorage.getItem('cineflex_watchlist')||'[]')}catch{return[]}}
function updateList(){const list=listData(),added=list.some(x=>String(x.id)===String(id));$('listBtn').innerHTML=added?'<i class="fa-solid fa-check"></i> In My List':'<i class="fa-solid fa-plus"></i> My List'}
function toggleList(){if(!signedIn()){toast('Mag-login para ma-save ang My List');if(typeof openLoginModal==='function')openLoginModal();return}let list=listData(),i=list.findIndex(x=>String(x.id)===String(id));if(i>=0){list.splice(i,1);toast('Removed from My List')}else{list.unshift({...details,media_type:type});toast('Added to My List')}localStorage.setItem('cineflex_watchlist',JSON.stringify(list));updateList()}
function renderMain(d){
 details=d;const title=d.title||d.name||q.get('title')||'CineFlex';document.title=title+' • CineFlex';
 $('title').textContent=title;$('overview').textContent=d.overview||'Discover this title on CineFlex.';
 const bg=d.backdrop_path||q.get('backdrop')||d.poster_path||q.get('poster');
 if(bg)$('heroBackdrop').style.backgroundImage='url(https://image.tmdb.org/t/p/w1280'+bg+')';
 const poster=d.poster_path||q.get('poster')||d.backdrop_path;
 if(poster){$('poster').src=IMG+poster;$('poster').loading='eager';$('poster').decoding='async'}else $('poster').style.display='none';
 const year=(d.release_date||d.first_air_date||'').slice(0,4),rating=Number(d.vote_average||0).toFixed(1);
 const runtime=type==='movie'&&d.runtime?d.runtime+' min':type==='tv'&&d.number_of_seasons?d.number_of_seasons+' Season'+(d.number_of_seasons>1?'s':''):'';
 $('meta').innerHTML=[year,type==='tv'?'TV Series':'Movie',Number(rating)>0?'★ '+rating:'',runtime,'HD'].filter(Boolean).map(x=>'<span>'+esc(x)+'</span>').join('');
 $('facts').innerHTML=[['Genres',(d.genres||[]).map(x=>x.name).join(', ')],['Language',(d.spoken_languages||[]).map(x=>x.english_name||x.name).join(', ')],['Status',d.status],['Release',d.release_date||d.first_air_date]].filter(x=>x[1]).map(([a,b])=>'<div class="fact"><span>'+esc(a)+'</span><strong>'+esc(b)+'</strong></div>').join('');
 updateList();
}
function renderCredits(c,d){
 const director=(c.crew||[]).find(x=>x.job==='Director'),creator=director?.name||(d.created_by||[]).map(x=>x.name).join(', ');
 const cast=(c.cast||[]).slice(0,5).map(x=>x.name).join(', ');
 const rows=[['Starring',cast],[type==='movie'?'Director':'Creator',creator]].filter(x=>x[1]);
 $('facts').insertAdjacentHTML('beforeend',rows.map(([a,b])=>'<div class="fact"><span>'+esc(a)+'</span><strong>'+esc(b)+'</strong></div>').join(''));
 const people=(c.cast||[]).filter(x=>x.profile_path).slice(0,12);
 $('castGrid').innerHTML=people.map(x=>'<article class="cast-card"><img loading="lazy" decoding="async" src="'+IMG+x.profile_path+'" alt=""><div class="card-info"><h3>'+esc(x.name)+'</h3><p>'+esc(x.character||'Cast')+'</p></div></article>').join('')||'<p>Cast information unavailable.</p>';
}
function renderRecommendations(r){
 const items=(r.results||[]).filter(x=>x.poster_path||x.backdrop_path).slice(0,12);
 $('recommendGrid').innerHTML=items.map(x=>'<article class="recommend-card" data-id="'+Number(x.id)+'" data-type="'+(x.media_type==='tv'?'tv':x.media_type==='movie'?'movie':type)+'"><img loading="lazy" decoding="async" src="https://image.tmdb.org/t/p/w342'+(x.backdrop_path||x.poster_path)+'" alt=""><div class="card-info"><h3>'+esc(x.title||x.name)+'</h3><p>'+esc((x.release_date||x.first_air_date||'').slice(0,4)||'Recommended')+'</p></div></article>').join('')||'<p>No recommendations available yet.</p>';
 $('recommendGrid').querySelectorAll('.recommend-card').forEach(el=>el.addEventListener('click',()=>{const x=items.find(v=>String(v.id)===el.dataset.id);if(x)location.href=detailsUrl(x,el.dataset.type)}));
}
async function episodes(){
 if(type!=='tv')return;
 if(episodeController)episodeController.abort();
 const controller=new AbortController(),seq=++episodeSequence;episodeController=controller;
 const grid=$('episodeGrid');grid.innerHTML='<p class="cf-loading-state">Loading episodes…</p>';
 try{
  const d=await api('/tv/'+id+'/season/'+season+'?api_key='+API_KEY,{signal:controller.signal});
  if(seq!==episodeSequence||controller.signal.aborted)return;
  const eps=d.episodes||[];
  grid.innerHTML=eps.map(e=>'<article class="episode-card" data-ep="'+Number(e.episode_number)+'"><img loading="lazy" decoding="async" src="'+(e.still_path?IMG+e.still_path:'icon-512.png')+'" alt=""><div class="card-info"><h3>Episode '+Number(e.episode_number)+(e.name?' • '+esc(e.name):'')+'</h3><p>'+(e.runtime?Number(e.runtime)+' min':'Play episode')+'</p></div></article>').join('')||'<p>No episodes listed for this season.</p>';
  grid.querySelectorAll('.episode-card').forEach(card=>card.addEventListener('click',()=>{const ad=window.CineFlexPlayAds?.trigger('episode-click')||false;setTimeout(()=>location.href=watchUrl(Number(card.dataset.ep)),ad?900:0)}));
 }catch(e){if(e.name!=='AbortError'&&seq===episodeSequence)grid.innerHTML='<p>Episodes unavailable. Please try another season.</p>'}
}
async function trailer(){
 if(trailerController)trailerController.abort();trailerController=new AbortController();
 try{const v=await api('/'+type+'/'+id+'/videos?api_key='+API_KEY,{signal:trailerController.signal,cache:false});const t=(v.results||[]).find(x=>x.site==='YouTube'&&(x.type==='Trailer'||x.type==='Teaser'))||(v.results||[]).find(x=>x.site==='YouTube');if(!t)return toast('No trailer available');$('trailerFrame').src='https://www.youtube.com/embed/'+encodeURIComponent(t.key)+'?autoplay=1&rel=0';$('trailerModal').hidden=false;document.body.style.overflow='hidden'}catch(e){if(e.name!=='AbortError')toast('Trailer unavailable')}
}
async function init(){
 if(!id){location.href='index.html';return}
 $('title').textContent=q.get('title')||'Loading…';
 try{
  const d=await api('/'+type+'/'+id+'?api_key='+API_KEY);
  renderMain(d);
  if(type==='tv'){
   $('episodesSection').hidden=false;
   $('seasonSelect').innerHTML=(d.seasons||[]).filter(x=>x.season_number>0).map(x=>'<option value="'+Number(x.season_number)+'">Season '+Number(x.season_number)+'</option>').join('');
   $('seasonSelect').onchange=()=>{season=Number($('seasonSelect').value)||1;episodes()};
   if($('seasonSelect').options.length){season=Number($('seasonSelect').value)||1;episodes()}
  }
  // Secondary sections load independently; a failure in one never blocks the others.
  const [credits,recommendations]=await Promise.allSettled([
   api('/'+type+'/'+id+'/credits?api_key='+API_KEY),
   api('/'+type+'/'+id+'/recommendations?api_key='+API_KEY)
  ]);
  if(credits.status==='fulfilled')renderCredits(credits.value,d);else $('castGrid').innerHTML='<p>Cast information unavailable.</p>';
  if(recommendations.status==='fulfilled')renderRecommendations(recommendations.value);else $('recommendGrid').innerHTML='<p>Recommendations unavailable.</p>';
 }catch(e){console.warn('CineFlex details load:',e);$('overview').textContent='Unable to load title details right now. Please refresh and try again.'}
}
$('backBtn').onclick=()=>history.length>1?history.back():location.href='index.html';
$('homeBtn').onclick=()=>location.href='index.html';
$('playBtn').onclick=()=>{const ad=window.CineFlexPlayAds?.trigger('play-now')||false;setTimeout(()=>location.href=watchUrl(1),ad?900:0)};
$('trailerBtn').onclick=trailer;$('listBtn').onclick=toggleList;
$('closeTrailer').onclick=()=>{$('trailerModal').hidden=true;$('trailerFrame').src='';trailerController?.abort();document.body.style.overflow=''};
$('trailerModal').onclick=e=>{if(e.target===$('trailerModal'))$('closeTrailer').click()};
document.addEventListener('visibilitychange',()=>{if(document.hidden){episodeController?.abort();trailerController?.abort()}});
init();
})();