(()=>{'use strict';
const API='https://api.themoviedb.org/3',KEY='742aa17a327005b91fb6602054523286',IMG='https://image.tmdb.org/t/p/w185';
const params=new URLSearchParams(location.search),id=params.get('id'),type=params.get('type')==='tv'?'tv':'movie';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let people=[],mode='all';
function init(){
 const grid=document.getElementById('castGrid');if(!grid||!id)return;
 const panel=grid.closest('.panel');if(!panel)return;
 const trigger=document.createElement('button');trigger.className='cf334-open';trigger.type='button';trigger.innerHTML='<i class="fa-solid fa-users"></i><span>Explore Full Cast & Crew</span><i class="fa-solid fa-arrow-right"></i>';
 panel.appendChild(trigger);
 const modal=document.createElement('section');modal.className='cf334-modal';modal.hidden=true;modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label','Full cast and crew');
 modal.innerHTML='<div class="cf334-dialog"><header class="cf334-head"><div><p class="eyebrow">CINEFLEX PEOPLE</p><h2>Cast & Crew</h2><p class="cf334-sub">Discover the people behind this title</p></div><button class="cf334-close" type="button" aria-label="Close"><i class="fa-solid fa-xmark"></i></button></header><div class="cf334-tools"><input class="cf334-search" type="search" placeholder="Search actor, character, or crew…" aria-label="Search cast and crew"><div class="cf334-filters" role="group" aria-label="People filter"><button type="button" data-mode="all" class="active">Everyone</button><button type="button" data-mode="cast">Cast</button><button type="button" data-mode="crew">Crew</button></div></div><div class="cf334-count" aria-live="polite">Loading people…</div><div class="cf334-grid"></div></div>';
 document.body.appendChild(modal);
 const list=modal.querySelector('.cf334-grid'),search=modal.querySelector('.cf334-search'),count=modal.querySelector('.cf334-count');
 function render(){
  const term=search.value.trim().toLowerCase();
  const filtered=people.filter(p=>(mode==='all'||p.kind===mode)&&(!term||[p.name,p.role,p.department].join(' ').toLowerCase().includes(term)));
  count.textContent=filtered.length+' '+(filtered.length===1?'person':'people');
  list.innerHTML=filtered.map(p=>'<article class="cf334-person"><img loading="lazy" decoding="async" src="'+(p.photo?IMG+p.photo:'')+'" alt="" onerror="this.style.display=\'none\'"><div><h3>'+esc(p.name)+'</h3><p>'+esc(p.role)+'</p><small>'+esc(p.kind==='cast'?'CAST':p.department||'CREW')+'</small></div></article>').join('')||'<p class="cf334-empty">No matching people found.</p>';
 }
 async function load(){
  try{
   const r=await fetch(API+'/'+type+'/'+encodeURIComponent(id)+'/credits?api_key='+KEY);
   if(!r.ok)throw new Error('Credits unavailable');
   const d=await r.json();
   const cast=(d.cast||[]).map(p=>({kind:'cast',name:p.name,role:p.character||'Cast',department:'Cast',photo:p.profile_path,order:p.order??999}));
   const crew=(d.crew||[]).map(p=>({kind:'crew',name:p.name,role:p.job||'Crew',department:p.department||'Crew',photo:p.profile_path,order:1000}));
   people=[...cast.sort((a,b)=>a.order-b.order),...crew.sort((a,b)=>a.department.localeCompare(b.department)||a.name.localeCompare(b.name))];
   render();
  }catch(e){count.textContent='Cast and crew information is temporarily unavailable.';list.innerHTML='<p class="cf334-empty">Please try again later.</p>'}
 }
 function close(){modal.hidden=true;document.body.classList.remove('cf334-lock');trigger.focus()}
 trigger.addEventListener('click',()=>{modal.hidden=false;document.body.classList.add('cf334-lock');search.focus();if(!people.length)load();else render()});
 modal.querySelector('.cf334-close').addEventListener('click',close);
 modal.addEventListener('click',e=>{if(e.target===modal)close()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.hidden)close()});
 search.addEventListener('input',render);
 modal.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.mode;modal.querySelectorAll('[data-mode]').forEach(x=>x.classList.toggle('active',x===b));render()}));
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();