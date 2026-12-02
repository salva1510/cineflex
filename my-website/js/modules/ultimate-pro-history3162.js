/* CineFlex Ultimate Pro 316.2 — Recently Watched profile shelf.
 * Reads the additive history array written by ultimate-pro-sync316.js.
 * No history is deleted or rewritten by this module.
 */
(() => {
  'use strict';
  if (window.CineFlexRecentlyWatched) return;
  let renderToken = 0;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const profileId = () => localStorage.getItem('cineflex_profile') || window.CF_CURRENT_PROFILE || '';
  function targetUrl(item) {
    const p = new URLSearchParams({id:String(item.id),type:item.type,title:item.title||''});
    if (item.type === 'tv') { p.set('season',String(item.season||1)); p.set('episode',String(item.episode||1)); }
    return 'watch.html?' + p.toString();
  }
  async function render() {
    if (/watch\.html$/i.test(location.pathname) || !document.body) return;
    const token = ++renderToken, auth = window.auth, db = window.db;
    const user = auth?.currentUser || window.currentUser, pid = profileId();
    if (!user || !db || !pid) { document.getElementById('cf-ultimate-history')?.remove(); return; }
    try {
      const snap = await db.collection('users').doc(user.uid).collection('profiles').doc(pid).get();
      if (token !== renderToken || !snap.exists) return;
      const data = snap.data() || {};
      const items = (Array.isArray(data.history) ? data.history : [])
        .filter(x => x && x.id && ['movie','tv'].includes(x.type))
        .sort((a,b) => Number(b.updatedAt||0)-Number(a.updatedAt||0)).slice(0,10);
      let section = document.getElementById('cf-ultimate-history');
      if (!items.length) { section?.remove(); return; }
      if (!section) { section = document.createElement('section'); section.id='cf-ultimate-history'; section.className='cf-ultimate-history'; }
      section.innerHTML = '<div class="cf-ultimate-history-head"><div><span>YOUR PROFILE</span><h2>Recently Watched</h2></div><small>Your latest viewing activity</small></div><div class="cf-ultimate-history-row">' +
        items.map(item => {
          const title=esc(item.title||'Untitled');
          const detail=item.type==='tv'?'TV • S'+(Number(item.season)||1)+' · E'+(Number(item.episode)||1):'Movie';
          const when=Number(item.updatedAt)>0?new Date(Number(item.updatedAt)).toLocaleDateString(undefined,{month:'short',day:'numeric'}):'';
          return '<a class="cf-ultimate-history-card" href="'+esc(targetUrl(item))+'"><img src="icon-512.png" alt="" loading="lazy"><span class="cf-ultimate-history-info"><b>'+title+'</b><small>'+detail+(when?' · '+esc(when):'')+'</small></span></a>';
        }).join('') + '</div>';
      const continueShelf = document.getElementById('cf-ultimate-continue');
      if (continueShelf?.parentNode) continueShelf.insertAdjacentElement('afterend',section);
      else {
        const anchor=document.querySelector('#cf-catalog')||document.querySelector('main')||document.body.firstElementChild;
        (anchor?.parentNode||document.body).insertBefore(section,anchor||null);
      }
      items.forEach(async item => {
        try {
          const response=await fetch('https://api.themoviedb.org/3/'+item.type+'/'+encodeURIComponent(item.id)+'?api_key=742aa17a327005b91fb6602054523286');
          if(!response.ok)return;
          const movie=await response.json();
          if(!movie.poster_path||token!==renderToken)return;
          const card=[...section.querySelectorAll('.cf-ultimate-history-card')].find(a=>{
            const params=new URL(a.href).searchParams;
            return params.get('id')===String(item.id)&&params.get('type')===item.type;
          });
          const img=card?.querySelector('img');
          if(img)img.src='https://image.tmdb.org/t/p/w342'+movie.poster_path;
        } catch (_) {}
      });
    } catch(error) { console.warn('[CineFlex] Recently Watched could not load:',error); }
  }
  function start(){ render(); }
  window.CineFlexRecentlyWatched={refresh:render};
  window.addEventListener('cineflex-auth-state',start);
  window.addEventListener('cineflex-login',start);
  window.addEventListener('cineflex:profile-switched',()=>{renderToken++;render();});
  window.addEventListener('cineflex:watch-synced',()=>{if(!/watch\.html$/i.test(location.pathname))render();});
  document.addEventListener('DOMContentLoaded',()=>{if(window.cineflexAuthReady)start();else setTimeout(start,1800);});
})();