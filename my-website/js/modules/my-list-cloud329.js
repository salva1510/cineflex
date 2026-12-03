/* CineFlex Build 329.0 — profile-scoped My List cloud sync.
   Additive/merge-safe updates with per-title removal tombstones. */
(()=>{'use strict';
if(window.CineFlexMyListCloud329)return;
const KEY='cineflex_watchlist',PROFILE_KEY='cineflex_profile',FIELD='myListItems',REMOVED='myListRemoved';
let profileRef=null,unsubscribe=null,baseline=new Map(),busy=false,queued=null,applying=false,lastProfile='';
const type=x=>(x?.media_type==='tv'||x?.name||x?.first_air_date)?'tv':'movie';
const key=x=>x&&x.id?[type(x)+':'+String(x.id)]:[''];
const valid=x=>x&&x.id&&typeof x==='object'&&(type(x)==='movie'||type(x)==='tv');
const local=()=>{try{const a=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(a)?a.filter(valid):[]}catch(_){return[]}};
const activeProfile=()=>localStorage.getItem(PROFILE_KEY)||window.CF_CURRENT_PROFILE||'';
const user=()=>window.auth?.currentUser||window.currentUser||null;
const db=()=>window.db;
function setLocal(items){applying=true;try{localStorage.setItem(KEY,JSON.stringify(items));try{window.watchlist=items}catch(_){}window.CineFlexMyListPro?.refresh?.();window.dispatchEvent(new CustomEvent('cineflex:my-list-cloud-updated',{detail:{count:items.length}}));}finally{applying=false;}}
function merge(items,removed){const map=new Map();(Array.isArray(items)?items:[]).filter(valid).forEach(x=>{const k=key(x)[0],stamp=Number(x.cfCloudUpdatedAt||x.updatedAt||0);if(Number(removed?.[k]||0)>stamp)return;const old=map.get(k);if(!old||stamp>=Number(old.cfCloudUpdatedAt||old.updatedAt||0))map.set(k,x)});return [...map.values()].sort((a,b)=>Number(b.cfCloudUpdatedAt||b.updatedAt||0)-Number(a.cfCloudUpdatedAt||a.updatedAt||0)).slice(0,500);}
async function resolveRef(){const u=user(),d=db(),p=activeProfile();if(!u||!d||!p||typeof d.collection!=='function')return null;return d.collection('users').doc(u.uid).collection('profiles').doc(p);}
function mapOf(items){return new Map(items.filter(valid).map(x=>[key(x)[0],x]));}
async function syncLocal(items){if(applying)return;const ref=profileRef;if(!ref)return;const now=Date.now(),next=mapOf(items),added=[],removed=[];for(const [k,x] of next){if(!baseline.has(k))added.push({...x,cfCloudUpdatedAt:now});else if(JSON.stringify(x)!==JSON.stringify(baseline.get(k)))added.push({...x,cfCloudUpdatedAt:now});}for(const k of baseline.keys())if(!next.has(k))removed.push(k);if(!added.length&&!removed.length)return;
try{await db().runTransaction(async tx=>{const snap=await tx.get(ref);if(!snap.exists)throw new Error('Profile not found');const data=snap.data()||{},tombs={...(data[REMOVED]||{})};removed.forEach(k=>tombs[k]=now);added.forEach(x=>{const k=key(x)[0];if(Number(tombs[k]||0)<=Number(x.cfCloudUpdatedAt||0))delete tombs[k]});const merged=merge([...(Array.isArray(data[FIELD])?data[FIELD]:[]),...added],tombs);tx.set(ref,{[FIELD]:merged,[REMOVED]:tombs,myListSyncUpdatedAt:now},{merge:true});});baseline=mapOf(local());}
catch(e){console.warn('[CineFlex] My List cloud sync deferred:',e);}}
async function pull(){const ref=profileRef;if(!ref)return;try{const snap=await ref.get();if(!snap.exists)return;const data=snap.data()||{},remote=merge(data[FIELD],data[REMOVED]),localItems=local(),combined=merge([...remote,...localItems],data[REMOVED]);setLocal(combined);baseline=mapOf(combined);if(combined.length!==remote.length||combined.some(x=>!remote.some(y=>key(y)[0]===key(x)[0])))await syncLocal(combined);}catch(e){console.warn('[CineFlex] My List cloud pull unavailable:',e);}}
async function start(){if(unsubscribe){try{unsubscribe()}catch(_){}unsubscribe=null}profileRef=null;baseline=new Map();const p=activeProfile(),u=user();if(!u||!db()||!p)return;const ref=await resolveRef();if(!ref)return;profileRef=ref;lastProfile=p;await pull();try{unsubscribe=ref.onSnapshot(s=>{if(!s.exists||applying)return;const d=s.data()||{},remote=merge(d[FIELD],d[REMOVED]),combined=merge([...local(),...remote],d[REMOVED]);if(JSON.stringify(combined)!==JSON.stringify(local()))setLocal(combined);baseline=mapOf(combined);},e=>console.warn('[CineFlex] My List live sync unavailable:',e));}catch(e){console.warn('[CineFlex] My List listener unavailable:',e)}}
window.addEventListener('cineflex:my-list-local-change',e=>{if(!applying)syncLocal(Array.isArray(e.detail?.items)?e.detail.items:local())});
window.addEventListener('cineflex-login',start);window.addEventListener('cineflex-auth-state',start);window.addEventListener('cineflex:profile-switched',start);window.addEventListener('cineflex-logout',()=>{if(unsubscribe){try{unsubscribe()}catch(_){}}unsubscribe=null;profileRef=null;baseline=new Map()});
window.addEventListener('online',()=>{if(profileRef)syncLocal(local())});
document.addEventListener('DOMContentLoaded',()=>setTimeout(start,900));
window.CineFlexMyListCloud329={sync:()=>syncLocal(local()),refresh:start};
})();