/* CineFlex Build 330.0 — profile preferences sync.
   Syncs only safe UI preferences; PIN hashes and account/security fields are excluded. */
(()=>{'use strict';
if(window.CineFlexProfileSync330)return;
const PREF_KEY=id=>'cineflex_profile_prefs:'+id;
const SAFE_KEYS=['kids','compact','autoplay','profileData'];
const DEFAULTS={kids:false,compact:false,autoplay:true,profileData:true};
let ref=null,unsub=null,activeId='',applying=false,lastLocalStamp=0,writing=false;
const profileId=()=>localStorage.getItem('cineflex_profile')||window.CF_CURRENT_PROFILE||'';
const user=()=>window.auth?.currentUser||window.currentUser||null;
const db=()=>window.db;
function clean(value){const out={};SAFE_KEYS.forEach(k=>out[k]=typeof value?.[k]==='boolean'?value[k]:DEFAULTS[k]);return out;}
function read(id){try{return clean(JSON.parse(localStorage.getItem(PREF_KEY(id))||'{}'))}catch(_){return {...DEFAULTS}}}
function applyRemote(value,id,stamp){applying=true;window.CF_PROFILE_PREFS_REMOTE_APPLY=true;try{localStorage.setItem(PREF_KEY(id),JSON.stringify(clean(value)));window.dispatchEvent(new CustomEvent('cineflex:profile-prefs-remote-change',{detail:{profileId:id,prefs:clean(value),updatedAtMs:Number(stamp)||Date.now()}}));}finally{applying=false;window.CF_PROFILE_PREFS_REMOTE_APPLY=false;}}
async function resolve(){const u=user(),d=db(),id=profileId();if(!u||!d||!id||typeof d.collection!=='function')return null;return d.collection('users').doc(u.uid).collection('profiles').doc(id);}
async function writeLocal(detail){if(applying||!ref||detail?.profileId!==activeId||writing)return;const prefs=clean(detail?.prefs),stamp=Number(detail?.updatedAtMs)||Date.now();lastLocalStamp=stamp;writing=true;try{await db().runTransaction(async tx=>{const snap=await tx.get(ref);if(!snap.exists)throw new Error('Profile document not found');const data=snap.data()||{},remoteStamp=Number(data.profilePreferencesUpdatedAtMs||0);if(remoteStamp>stamp)return;tx.set(ref,{profilePreferences:prefs,profilePreferencesUpdatedAtMs:stamp},{merge:true});});}catch(e){console.warn('[CineFlex] Profile preferences sync deferred:',e);}finally{writing=false;}}
async function start(){if(unsub){try{unsub()}catch(_){}}unsub=null;ref=null;activeId=profileId();if(!activeId||!user()||!db())return;const current=await resolve();if(!current)return;ref=current;try{const snap=await ref.get();if(!snap.exists)return;const data=snap.data()||{},remoteStamp=Number(data.profilePreferencesUpdatedAtMs||0),localPrefs=read(activeId);if(data.profilePreferences&&remoteStamp>=lastLocalStamp){applyRemote(data.profilePreferences,activeId,remoteStamp);}else{await writeLocal({profileId:activeId,prefs:localPrefs,updatedAtMs:Math.max(Date.now(),lastLocalStamp)});}unsub=ref.onSnapshot(doc=>{if(!doc.exists||writing)return;const d=doc.data()||{},stamp=Number(d.profilePreferencesUpdatedAtMs||0);if(d.profilePreferences&&stamp>lastLocalStamp){lastLocalStamp=stamp;applyRemote(d.profilePreferences,activeId,stamp);}},e=>console.warn('[CineFlex] Profile preferences listener unavailable:',e));}catch(e){console.warn('[CineFlex] Profile preferences load unavailable:',e);}}
window.addEventListener('cineflex:profile-prefs-local-change',e=>writeLocal(e.detail||{}));
window.addEventListener('cineflex-login',start);window.addEventListener('cineflex-auth-state',start);window.addEventListener('cineflex:profile-switched',start);
window.addEventListener('cineflex-logout',()=>{if(unsub){try{unsub()}catch(_){}}unsub=null;ref=null;activeId='';});
window.addEventListener('online',()=>{if(ref)writeLocal({profileId:activeId,prefs:read(activeId),updatedAtMs:Date.now()});});
window.CineFlexProfileSync330={refresh:start,sync:()=>writeLocal({profileId:activeId,prefs:read(activeId),updatedAtMs:Date.now()})};
document.addEventListener('DOMContentLoaded',()=>setTimeout(start,1100));
})();