(()=>{'use strict';
const KEY='742aa17a327005b91fb6602054523286',BASE='https://api.themoviedb.org/3',IMG='https://image.tmdb.org/t/p/w342';
const q=new URLSearchParams(location.search),id=q.get('id'),type=q.get('type')==='tv'?'tv':'movie';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let current=null,selected=null,searchTimer=0;
async function api(path){const r=await fetch(BASE+path);if(!r.ok)throw Error('TMDB '+r.status);return r.json()}
const title=x=>x?.title||x?.name||'Untitled';
const year=x=>(x?.release_date||x?.first_air_date||'').slice(0,4)||'—';
const genres=x=>(x?.genres||[]).map(g=>g.name);
function detailsLink(x,t){const p=new URLSearchParams({id:x.id,type:t,title:title(x)});if(x.poster_path)p.set('poster',x.poster_path);if(x.backdrop_path)p.set('backdrop',x.backdrop_path);return 'details.html?'+p}
function row(label,a,b){return '<div class="cf336-row"><span>'+esc(label)+'</span><div>'+a+'</div><div>'+b+'</div></div>'}
function val(x){return esc(x||'—')}
function render(){
 const a=current,b=selected;if(!a||!b)return;
 const sameGenres=genres(a).filter(g=>genres(b).includes(g));
 const castA=(a._cast||[]),castB=(b._cast||[]),shared=castA.filter(n=>castB.includes(n));
 const runtime=x=>x.runtime?x.runtime+' min':x.episode_run_time?.length?x.episode_run_time[0]+' min/episode':x.number_of_seasons?x.number_of_seasons+' seasons':'—';
 const poster=x=>x.poster_path?IMG+x.poster_path:'';
 const cards=[a,b].map((x,i)=>'<article class="cf336-title"><img src="'+poster(x)+'" alt="" loading="lazy"><h3>'+esc(title(x))+'</h3><p>'+esc(year(x))+' · '+(i===0?'Current title':'Compared title')+'</p></article>').join('');
 const metrics=[
  row('Rating','★ '+Number(a.vote_average||0).toFixed(1)+' / 10','★ '+Number(b.vote_average||0).toFixed(1)+' / 10'),
  row('Release year',val(year(a)),val(year(b))),
  row('Type',type.toUpperCase(),(b.media_type||type).toUpperCase()),
  row('Runtime / length',val(runtime(a)),val(runtime(b))),
  row('Genres',val(genres(a).join(', ')),val(genres(b).join(', '))),
  row('Status',val(a.status),val(b.status)),
  row('Popularity',val(Math.round(a.popularity||0)),val(Math.round(b.popularity||0))),
  row('Shared genres',val(sameGenres.join(', ')||'None'),val(sameGenres.join(', ')||'None')),
  row('Shared cast',val(shared.join(', ')||'Not available'),val(shared.join(', ')||'Not available'))
 ].join('');
 $('#cf336-results').innerHTML='<div class="cf336-titles">'+cards+'</div><div class="cf336-table"><div class="cf336-row cf336-label"><span>COMPARISON</span><b>'+esc(title(a))+'</b><b>'+esc(title(b))+'</b></div>'+metrics+'</div><div class="cf336-actions"><a href="'+detailsLink(a,type)+'">Open '+esc(title(a))+'</a><a href="'+detailsLink(b,b.media_type||type)+'">Open '+esc(title(b))+'</a></div>';
}
async function enrich(item,media){try{const c=await api('/'+media+'/'+item.id+'/credits?api_key='+KEY);item._cast=(c.cast||[]).slice(0,15).map(p=>p.name)}catch{item._cast=[]}}
function init(){
 const hero=$('.hero-content');if(!hero||!id)return;
 const btn=document.createElement('button');btn.type='button';btn.className='cf336-launch';btn.innerHTML='<i class="fa-solid fa-scale-balanced"></i> Compare with Another Title';
 hero.querySelector('.actions')?.appendChild(btn);
 const modal=document.createElement('section');modal.className='cf336-modal';modal.hidden=true;modal.innerHTML='<div class="cf336-dialog" role="dialog" aria-modal="true" aria-label="Compare titles"><header><div><p class="eyebrow">CINEFLEX COMPARISON LAB</p><h2>Compare Titles</h2><p>Choose another movie or series to compare side-by-side.</p></div><button class="cf336-close" aria-label="Close" type="button"><i class="fa-solid fa-xmark"></i></button></header><div class="cf336-search-wrap"><input type="search" id="cf336-search" placeholder="Search a movie or TV series…" autocomplete="off"><div id="cf336-hits" class="cf336-hits"></div></div><div id="cf336-results"><p class="cf336-hint">Search and select a title to start comparing.</p></div></div>';
 document.body.appendChild(modal);
 const input=$('#cf336-search'),hits=$('#cf336-hits');
 function close(){modal.hidden=true;document.body.classList.remove('cf336-lock');btn.focus()}
 btn.addEventListener('click',async()=>{modal.hidden=false;document.body.classList.add('cf336-lock');input.focus();if(!current){$('#cf336-results').innerHTML='<p class="cf336-hint">Loading current title…</p>';try{current=await api('/'+type+'/'+id+'?api_key='+KEY);await enrich(current,type);$('#cf336-results').innerHTML='<p class="cf336-hint">Search for another title above.</p>'}catch{$('#cf336-results').innerHTML='<p class="cf336-hint">Unable to load current title.</p>'}}});
 modal.querySelector('.cf336-close').addEventListener('click',close);
 modal.addEventListener('click',e=>{if(e.target===modal)close()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.hidden)close()});
 input.addEventListener('input',()=>{clearTimeout(searchTimer);const term=input.value.trim();if(term.length<2){hits.innerHTML='';return}searchTimer=setTimeout(async()=>{try{const d=await api('/search/multi?api_key='+KEY+'&include_adult=false&query='+encodeURIComponent(term));const found=(d.results||[]).filter(x=>(x.media_type==='movie'||x.media_type==='tv')&&x.id!==Number(id)).slice(0,8);hits.innerHTML=found.map(x=>'<button type="button" class="cf336-hit" data-id="'+Number(x.id)+'" data-type="'+x.media_type+'"><img src="'+(x.poster_path?IMG+x.poster_path:'')+'" alt=""><span><b>'+esc(title(x))+'</b><small>'+esc(x.media_type.toUpperCase())+' · '+esc(year(x))+'</small></span></button>').join('')||'<p class="cf336-hint">No matching titles found.</p>'}catch{hits.innerHTML='<p class="cf336-hint">Search is temporarily unavailable.</p>'}},260)});
 hits.addEventListener('click',async e=>{const hit=e.target.closest('[data-id]');if(!hit)return;const media=hit.dataset.type;hits.innerHTML='<p class="cf336-hint">Loading comparison…</p>';try{selected=await api('/'+media+'/'+hit.dataset.id+'?api_key='+KEY);selected.media_type=media;await enrich(selected,media);render();hits.innerHTML=''}catch{hits.innerHTML='<p class="cf336-hint">Unable to load that title.</p>'}});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();