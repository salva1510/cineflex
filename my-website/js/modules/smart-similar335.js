(()=>{'use strict';
const KEY='742aa17a327005b91fb6602054523286',BASE='https://api.themoviedb.org/3',IMG='https://image.tmdb.org/t/p/w342';
const q=new URLSearchParams(location.search),id=q.get('id'),type=q.get('type')==='tv'?'tv':'movie';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let mode='best',items=[],sourceGenres=[],sourceCast=[];
async function get(path){const r=await fetch(BASE+path);if(!r.ok)throw Error('TMDB '+r.status);return r.json()}
function openTitle(x){const p=new URLSearchParams({id:String(x.id),type,title:x.title||x.name||'CineFlex'});if(x.backdrop_path)p.set('backdrop',x.backdrop_path);if(x.poster_path)p.set('poster',x.poster_path);location.href='details.html?'+p}
function score(x){const gs=(x.genre_ids||x.genres?.map(g=>g.id)||[]),common=gs.filter(g=>sourceGenres.includes(g)).length,genre=sourceGenres.length?common/sourceGenres.length:0;const cast=(x._cast||[]).filter(n=>sourceCast.includes(n)).length,castScore=sourceCast.length?cast/Math.min(5,sourceCast.length):0;const rating=Math.min(1,Number(x.vote_average||0)/10),pop=Math.min(1,Math.log1p(Number(x.popularity||0))/Math.log(501));return Math.round((genre*.48+castScore*.27+rating*.17+pop*.08)*100)}
function reason(x){const gs=(x.genre_ids||[]).filter(g=>sourceGenres.includes(g)).length,cs=(x._cast||[]).filter(n=>sourceCast.includes(n)).length;if(cs)return 'Shared cast · '+cs+' familiar '+(cs===1?'name':'names');if(gs)return 'Matches '+gs+' of your genres';return 'Popular in this category'}
function render(){
 const grid=$('#recommendGrid');if(!grid)return;
 let data=[...items];if(mode==='genre')data=data.filter(x=>(x.genre_ids||[]).some(g=>sourceGenres.includes(g)));if(mode==='popular')data.sort((a,b)=>Number(b.popularity||0)-Number(a.popularity||0));else data.sort((a,b)=>score(b)-score(a));
 grid.innerHTML=data.slice(0,18).map(x=>'<article class="recommend-card cf335-card" data-id="'+Number(x.id)+'"><img loading="lazy" decoding="async" src="'+IMG+(x.backdrop_path||x.poster_path)+'" alt=""><div class="card-info"><div class="cf335-match">'+score(x)+'% match</div><h3>'+esc(x.title||x.name)+'</h3><p>'+esc(reason(x))+' · '+esc((x.release_date||x.first_air_date||'').slice(0,4))+'</p></div></article>').join('')||'<p>No similar titles found for this filter.</p>';
 grid.querySelectorAll('.cf335-card').forEach(el=>el.addEventListener('click',()=>{const x=data.find(v=>String(v.id)===el.dataset.id);if(x)openTitle(x)}));
}
async function init(){
 const grid=$('#recommendGrid');if(!grid||!id)return;
 const panel=grid.closest('.panel');if(!panel)return;
 const tools=document.createElement('div');tools.className='cf335-tools';tools.innerHTML='<p>Recommendations ranked using shared genres, cast, ratings, and popularity.</p><div class="cf335-filters"><button type="button" data-mode="best" class="active">Best Match</button><button type="button" data-mode="genre">Same Genres</button><button type="button" data-mode="popular">Popular</button></div>';
 panel.insertBefore(tools,grid);
 tools.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.mode;tools.querySelectorAll('button').forEach(x=>x.classList.toggle('active',x===b));render()}));
 try{
  const [detail,credits,recs,similar]=await Promise.all([
   get('/'+type+'/'+encodeURIComponent(id)+'?api_key='+KEY),
   get('/'+type+'/'+encodeURIComponent(id)+'/credits?api_key='+KEY),
   get('/'+type+'/'+encodeURIComponent(id)+'/recommendations?api_key='+KEY+'&page=1'),
   get('/'+type+'/'+encodeURIComponent(id)+'/similar?api_key='+KEY+'&page=1')
  ]);
  sourceGenres=(detail.genres||[]).map(g=>g.id);sourceCast=(credits.cast||[]).slice(0,10).map(p=>p.name);
  const map=new Map();[...(recs.results||[]),...(similar.results||[])].forEach(x=>{if(x.id&&x.id!==Number(id)&& (x.poster_path||x.backdrop_path)){const prev=map.get(x.id);map.set(x.id,{...prev,...x,_cast:[]})}});
  items=[...map.values()];
  if(!items.length){tools.remove();return}
  const people=(credits.cast||[]).slice(0,12).map(p=>p.name);
  const creditLookups=items.slice(0,18).map(async item=>{try{const c=await get('/'+type+'/'+item.id+'/credits?api_key='+KEY);item._cast=(c.cast||[]).slice(0,8).map(p=>p.name).filter(n=>people.includes(n))}catch{}});
  await Promise.all(creditLookups);render();
 }catch(e){console.warn('[CineFlex Similar Titles]',e);tools.querySelector('p').textContent='Smart ranking is unavailable right now. Showing standard recommendations.'}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();