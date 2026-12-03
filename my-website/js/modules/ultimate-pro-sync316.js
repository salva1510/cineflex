/* CineFlex Ultimate Pro — profile-aware cloud watch sync.
 * Writes only additive watch fields to the signed-in user's existing profile.
 */
(() => {
  'use strict';
  if (window.CineFlexUltimateSync) return;
  const PROFILE_KEY = 'cineflex_profile';
  const MAX_CONTINUE = 24, MAX_HISTORY = 60;
  let lastFingerprint = '', syncTimer = null, renderToken = 0;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const activeProfile = () => localStorage.getItem(PROFILE_KEY) || window.CF_CURRENT_PROFILE || '';
  const isWatchPage = () => /watch\.html$/i.test(location.pathname);
  function currentWatch() {
    try {
      const x = JSON.parse(localStorage.getItem('cineflex_last_watch') || 'null');
      if (!x || !x.id || !['movie','tv'].includes(x.type)) return null;
      return { id:String(x.id), type:x.type, title:String(x.title || 'CineFlex').slice(0,180),
        season:Math.max(1,Number(x.season)||1), episode:Math.max(1,Number(x.episode)||1),
        server:String(x.server||'zxc').slice(0,40), updatedAt:Date.now() };
    } catch (_) { return null; }
  }
  async function profileRef() {
    const auth = window.auth, db = window.db, user = auth?.currentUser || window.currentUser, id = activeProfile();
    if (!user || !db || !id) return null;
    return db.collection('users').doc(user.uid).collection('profiles').doc(id);
  }
  function itemKey(x, historyMode=false) {
    if (!x || !x.id || !['movie','tv'].includes(x.type)) return '';
    return historyMode
      ? [x.type,String(x.id),Number(x.season||1),Number(x.episode||1)].join(':')
      : [x.type,String(x.id)].join(':');
  }
  function mergeWatchLists(remote, incoming, limit, historyMode=false) {
    const map = new Map();
    [...(Array.isArray(remote)?remote:[]), ...(Array.isArray(incoming)?incoming:[])].forEach(x => {
      const key=itemKey(x,historyMode);
      if (!key) return;
      const prev=map.get(key);
      if (!prev || Number(x.updatedAt||0)>=Number(prev.updatedAt||0)) map.set(key,{...prev,...x});
    });
    return [...map.values()].sort((a,b)=>Number(b.updatedAt||0)-Number(a.updatedAt||0)).slice(0,limit);
  }
  async function syncCurrent() {
    const item = currentWatch();
    if (!item) return false;
    const fingerprint = [item.id,item.type,item.season,item.episode,item.title].join('|');
    if (fingerprint === lastFingerprint && Date.now()-(syncCurrent.lastSavedAt||0)<45000) return false;
    try {
      const ref = await profileRef();
      if (!ref) return false;
      const db=window.db;
      if (typeof db.runTransaction === 'function') {
        await db.runTransaction(async tx => {
          const snap=await tx.get(ref);
          if (!snap.exists) throw new Error('Profile document does not exist');
          const data=snap.data()||{};
          const continueWatching=mergeWatchLists(data.continueWatching,[item],MAX_CONTINUE,false);
          const history=mergeWatchLists(data.history,[item],MAX_HISTORY,true);
          tx.set(ref,{continueWatching,history,lastWatchedAt:Math.max(Number(data.lastWatchedAt||0),item.updatedAt),ultimateSyncUpdatedAt:item.updatedAt},{merge:true});
        });
      } else {
        const snap=await ref.get();
        if (!snap.exists) return false;
        const data=snap.data()||{};
        await ref.set({
          continueWatching:mergeWatchLists(data.continueWatching,[item],MAX_CONTINUE,false),
          history:mergeWatchLists(data.history,[item],MAX_HISTORY,true),
          lastWatchedAt:Math.max(Number(data.lastWatchedAt||0),item.updatedAt),
          ultimateSyncUpdatedAt:item.updatedAt
        },{merge:true});
      }
      lastFingerprint=fingerprint; syncCurrent.lastSavedAt=Date.now();
      window.dispatchEvent(new CustomEvent('cineflex:watch-synced',{detail:item}));
      return true;
    } catch(error) { console.warn('[CineFlex] Cloud watch sync unavailable; will retry:',error); return false; }
  }
  function watchUrl(item) {
    const p=new URLSearchParams({id:String(item.id),type:item.type,title:item.title||''});
    if(item.type==='tv'){p.set('season',String(item.season||1));p.set('episode',String(item.episode||1));}
    return 'watch.html?'+p.toString();
  }
  async function renderContinueWatching() {
    if(!document.body||isWatchPage())return;
    const token=++renderToken,auth=window.auth,db=window.db,user=auth?.currentUser||window.currentUser,id=activeProfile();
    if(!user||!db||!id)return;
    try {
      const snap=await db.collection('users').doc(user.uid).collection('profiles').doc(id).get();
      if(token!==renderToken||!snap.exists)return;
      const data=snap.data()||{},items=(Array.isArray(data.continueWatching)?data.continueWatching:[]).filter(x=>x&&x.id&&['movie','tv'].includes(x.type)).sort((a,b)=>Number(b.updatedAt||0)-Number(a.updatedAt||0)).slice(0,12);
      let section=document.getElementById('cf-ultimate-continue');
      if(!items.length){section?.remove();return;}
      if(!section){section=document.createElement('section');section.id='cf-ultimate-continue';section.className='cf-ultimate-continue';const anchor=document.querySelector('#cf-catalog')||document.querySelector('main')||document.querySelector('.hero')||document.body.firstElementChild;(anchor?.parentNode||document.body).insertBefore(section,anchor||null);}
      section.innerHTML='<div class="cf-ultimate-continue-head"><div><span>YOUR PROFILE</span><h2>Continue Watching</h2></div><small>Synced across your devices</small></div><div class="cf-ultimate-continue-row">'+items.map(item=>{const title=esc(item.title||'Untitled'),detail=item.type==='tv'?'S'+(Number(item.season)||1)+' · E'+(Number(item.episode)||1):'Movie';return '<a class="cf-ultimate-continue-card" href="'+esc(watchUrl(item))+'"><img src="icon-512.png" alt="" loading="lazy"><span class="cf-ultimate-continue-play"><i class="fa-solid fa-play"></i></span><span class="cf-ultimate-continue-info"><b>'+title+'</b><small>'+detail+'</small></span></a>';}).join('')+'</div>';
      items.slice(0,8).forEach(async item=>{try{const r=await fetch('https://api.themoviedb.org/3/'+item.type+'/'+encodeURIComponent(item.id)+'?api_key=742aa17a327005b91fb6602054523286');if(!r.ok)return;const d=await r.json();if(!d.poster_path||token!==renderToken)return;const card=[...section.querySelectorAll('.cf-ultimate-continue-card')].find(a=>{const p=new URL(a.href).searchParams;return p.get('id')===String(item.id)&&p.get('type')===item.type;});if(card){const img=card.querySelector('img');if(img)img.src='https://image.tmdb.org/t/p/w342'+d.poster_path;}}catch(_){}});
    }catch(error){console.warn('[CineFlex] Continue Watching could not load:',error);}
  }
  function start(){
    clearInterval(syncTimer);
    if(isWatchPage()){
      syncCurrent();
      syncTimer=setInterval(syncCurrent,12000);
      window.addEventListener('pagehide',syncCurrent);
      window.addEventListener('online',syncCurrent);
      document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')syncCurrent();else syncCurrent();});
    } else renderContinueWatching();
  }
  window.CineFlexUltimateSync={sync:syncCurrent,refresh:renderContinueWatching,getActiveProfileId:activeProfile};
  window.addEventListener('cineflex-auth-state',start);
  window.addEventListener('cineflex-login',start);
  window.addEventListener('cineflex:profile-switched',()=>{lastFingerprint='';renderToken++;if(!isWatchPage())renderContinueWatching();});
  window.addEventListener('cineflex:watch-synced',()=>{if(!isWatchPage())renderContinueWatching();});
  document.addEventListener('DOMContentLoaded',()=>{if(window.cineflexAuthReady)start();else setTimeout(start,1800);});
})();