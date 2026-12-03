/* CineFlex Build 348.0 — cross-device recommendation learning memory sync.
   Extends the existing profile preference sync with bounded recommendation feedback memory.
   Writes only recommendation preferences and learning signals to the signed-in user's profile doc. */
(()=>{'use strict';
if(window.CineFlexRecommendationSync343)return;
const GENRE_KEY='cineflex_profile_genres_v340',FEEDBACK_KEY='cineflex_recommendation_feedback_v342';
const profile=()=>localStorage.getItem('cineflex_profile')||window.CF_CURRENT_PROFILE||'';
const user=()=>window.auth?.currentUser||window.currentUser||null,db=()=>window.db;
let ref=null,unsub=null,activeId='',applying=false,writing=false,ready=false;
let genreStamp=0,feedbackStamp=0,learningStamp=0,pendingFields={};
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch(_){return fallback}};
const genreMap=()=>read(GENRE_KEY,{})||{},feedbackKey=()=>FEEDBACK_KEY+':'+profile();
const cleanGenres=value=>Array.isArray(value)?[...new Set(value.map(Number).filter(Number.isFinite))]:[];
function cleanFeedback(value){const v=value&&typeof value==='object'?value:{};return{liked:Array.isArray(v.liked)?[...new Set(v.liked.filter(x=>typeof x==='string').slice(-500))]:[],hidden:Array.isArray(v.hidden)?[...new Set(v.hidden.filter(x=>typeof x==='string').slice(-500))]:[],moreGenres:cleanGenres(v.moreGenres)}}
function cleanLearning(value){
 const v=value&&typeof value==='object'?value:{},weights={};Object.entries(v.weights&&typeof v.weights==='object'?v.weights:{}).forEach(([k,n])=>{const x=Number(n);if(Number.isFinite(Number(k))&&Number.isFinite(x))weights[k]=Math.max(-12,Math.min(12,x))});
 const actions={};Object.entries(v.actions&&typeof v.actions==='object'?v.actions:{}).slice(0,500).forEach(([k,a])=>{if(a&&['like','not-interested','more-like'].includes(a.action))actions[String(k)]={action:a.action,delta:Number(a.delta)||0,genres:cleanGenres(a.genres),updatedAt:Number(a.updatedAt)||0}});
 const history=Array.isArray(v.history)?v.history.slice(-500).filter(x=>x&&typeof x==='object').map(x=>({key:String(x.key||''),action:['like','not-interested','more-like'].includes(x.action)?x.action:'like',genres:cleanGenres(x.genres),at:Number(x.at)||0})):[];
 const t=v.totals&&typeof v.totals==='object'?v.totals:{};
 return{schemaVersion:347,weights,actions,history,totals:{like:Math.max(0,Number(t.like)||0),'not-interested':Math.max(0,Number(t['not-interested'])||0),'more-like':Math.max(0,Number(t['more-like'])||0)},updatedAt:Number(v.updatedAt)||0};
}
function mergeLearning(a,b){
 const left=cleanLearning(a),right=cleanLearning(b),base=(right.updatedAt>left.updatedAt)?right:left,other=base===right?left:right,actions={...base.actions},weights={...base.weights};
 Object.entries(other.actions).forEach(([key,value])=>{
  const old=actions[key],incomingTime=Number(value.updatedAt)||0,oldTime=Number(old?.updatedAt)||0;
  if(old&&incomingTime<=oldTime)return;
  if(old)(old.genres||[]).forEach(g=>{weights[g]=Math.max(-12,Math.min(12,(Number(weights[g])||0)-(Number(old.delta)||0)))});
  (value.genres||[]).forEach(g=>{weights[g]=Math.max(-12,Math.min(12,(Number(weights[g])||0)+(Number(value.delta)||0)))});
  actions[key]=value;
 });
 const entries=Object.entries(actions).sort((x,y)=>(Number(y[1].updatedAt)||0)-(Number(x[1].updatedAt)||0)).slice(0,500),mergedActions=Object.fromEntries(entries),events=new Map();
 [...left.history,...right.history].forEach(item=>{const key=[item.key,item.action,item.at,(item.genres||[]).join(',')].join('|');if(!events.has(key))events.set(key,item)});
 const history=[...events.values()].sort((x,y)=>(Number(x.at)||0)-(Number(y.at)||0)).slice(-500),totals={like:0,'not-interested':0,'more-like':0};
 Object.values(mergedActions).forEach(action=>{if(Object.prototype.hasOwnProperty.call(totals,action.action))totals[action.action]++});
 return{schemaVersion:349,weights,actions:mergedActions,history,totals,updatedAt:Math.max(left.updatedAt||0,right.updatedAt||0,...Object.values(mergedActions).map(x=>Number(x.updatedAt)||0))};
}
function sameData(a,b){return JSON.stringify(a)===JSON.stringify(b)}
function localLearning(){return cleanLearning(window.CineFlexTasteEngine?.getLearningSyncPayload?.()||{})}
function current(){return{favoriteGenres:cleanGenres(genreMap()[activeId]),recommendationFeedback:cleanFeedback(read(FEEDBACK_KEY+':'+activeId,{})),recommendationLearningMemory:localLearning()}}
function applyRemote(data){
 applying=true;
 try{
  const genres=cleanGenres(data.favoriteGenres),feedback=cleanFeedback(data.recommendationFeedback);
  const all=genreMap();all[activeId]=genres;localStorage.setItem(GENRE_KEY,JSON.stringify(all));
  localStorage.setItem(FEEDBACK_KEY+':'+activeId,JSON.stringify(feedback));
  genreStamp=Number(data.favoriteGenresUpdatedAtMs)||genreStamp;feedbackStamp=Number(data.recommendationFeedbackUpdatedAtMs)||feedbackStamp;
  if(data.recommendationLearningMemory&&window.CineFlexTasteEngine?.applyLearningSyncPayload){window.CineFlexTasteEngine.applyLearningSyncPayload(cleanLearning(data.recommendationLearningMemory));learningStamp=Number(data.recommendationLearningUpdatedAtMs)||learningStamp}
  window.dispatchEvent(new CustomEvent('cineflex:favorite-genres-updated',{detail:{profileId:activeId,genres,source:'cloud'}}));
  window.dispatchEvent(new CustomEvent('cineflex:recommendation-feedback-updated',{detail:{profileId:activeId,feedback,source:'cloud'}}));
 }catch(e){console.warn('[CineFlex] Could not apply cloud recommendation memory:',e)}
 finally{applying=false}
}
async function writeFields(fields){
 if(applying||!ready||!ref||!navigator.onLine)return;
 if(writing){pendingFields={...pendingFields,...fields};return}
 writing=true;
 try{
  await db().runTransaction(async tx=>{
   const snap=await tx.get(ref);if(!snap.exists)throw new Error('Profile document not found; cloud sync was not initialized.');
   const data=snap.data()||{},patch={};
   if(fields.genres){const stamp=Date.now();patch.favoriteGenres=fields.genres;patch.favoriteGenresUpdatedAtMs=stamp;genreStamp=stamp}
   if(fields.feedback){const stamp=Date.now();patch.recommendationFeedback=fields.feedback;patch.recommendationFeedbackUpdatedAtMs=Date.now();feedbackStamp=patch.recommendationFeedbackUpdatedAtMs}
   if(fields.learning){
    const merged=mergeLearning(fields.learning,data.recommendationLearningMemory||{}),remote=cleanLearning(data.recommendationLearningMemory||{});
    if(!sameData(merged,remote)||!data.recommendationLearningMemory){patch.recommendationLearningMemory=merged;patch.recommendationLearningUpdatedAtMs=Math.max(Date.now(),Number(data.recommendationLearningUpdatedAtMs||0)+1);learningStamp=patch.recommendationLearningUpdatedAtMs}
    else learningStamp=Number(data.recommendationLearningUpdatedAtMs)||learningStamp;
    if(!sameData(merged,cleanLearning(fields.learning))){pendingFields.learning=merged;pendingFields.applyMerged=merged}
   }
   if(Object.keys(patch).length)tx.set(ref,patch,{merge:true});
  });
 }catch(e){console.warn('[CineFlex] Recommendation memory sync deferred:',e)}
 finally{
  writing=false;
  const pending=pendingFields;pendingFields={};
  if(pending.applyMerged){window.CineFlexTasteEngine?.applyLearningSyncPayload?.(pending.applyMerged);delete pending.applyMerged}
  if(Object.keys(pending).length){if(pending.learning)pending.learning=localLearning();setTimeout(()=>writeFields(pending),0)}
 }
}
async function pushLocal(){if(!ready||!ref||applying)return;const snapshot=current();await writeFields({genres:snapshot.favoriteGenres,feedback:snapshot.recommendationFeedback,learning:snapshot.recommendationLearningMemory})}
async function start(){
 if(!window.CineFlexTasteEngine){setTimeout(start,800);return}
 const id=profile(),u=user(),d=db();if(unsub){try{unsub()}catch(_){}}unsub=null;ref=null;ready=false;activeId=id;genreStamp=0;feedbackStamp=0;learningStamp=0;
 if(!id||id==='guest'||!u||!d||typeof d.collection!=='function')return;
 try{
  const doc=d.collection('users').doc(u.uid).collection('profiles').doc(id),snap=await doc.get();if(!snap.exists){console.info('[CineFlex] Recommendation sync waiting for this profile cloud record.');return}
  ref=doc;const data=snap.data()||{},remoteGenreStamp=Number(data.favoriteGenresUpdatedAtMs||0),remoteFeedbackStamp=Number(data.recommendationFeedbackUpdatedAtMs||0),remoteLearningStamp=Number(data.recommendationLearningUpdatedAtMs||0);
  const local=current(),hasRemoteGenres=Array.isArray(data.favoriteGenres),hasRemoteFeedback=!!data.recommendationFeedback,hasRemoteLearning=!!data.recommendationLearningMemory,mergedLearning=mergeLearning(local.recommendationLearningMemory,hasRemoteLearning?data.recommendationLearningMemory:{});
  if(hasRemoteGenres||hasRemoteFeedback||hasRemoteLearning){
   applyRemote({favoriteGenres:hasRemoteGenres?data.favoriteGenres:local.favoriteGenres,recommendationFeedback:hasRemoteFeedback?data.recommendationFeedback:local.recommendationFeedback,recommendationLearningMemory:hasRemoteLearning?mergedLearning:null,favoriteGenresUpdatedAtMs:remoteGenreStamp,recommendationFeedbackUpdatedAtMs:remoteFeedbackStamp,recommendationLearningUpdatedAtMs:remoteLearningStamp});
  }
  ready=true;
  const patch={};
  if(!hasRemoteGenres&&local.favoriteGenres.length)patch.genres=local.favoriteGenres;
  if(!hasRemoteFeedback&&(local.recommendationFeedback.liked.length||local.recommendationFeedback.hidden.length||local.recommendationFeedback.moreGenres.length))patch.feedback=local.recommendationFeedback;
  if(hasRemoteLearning||local.recommendationLearningMemory.updatedAt)patch.learning=mergedLearning;
  if(Object.keys(patch).length)await writeFields(patch);
  unsub=doc.onSnapshot(docSnap=>{
   if(!docSnap.exists||writing||activeId!==id)return;
   const remote=docSnap.data()||{},g=Number(remote.favoriteGenresUpdatedAtMs||0),fb=Number(remote.recommendationFeedbackUpdatedAtMs||0),lm=Number(remote.recommendationLearningUpdatedAtMs||0),changed={};
   if(g>genreStamp&&Array.isArray(remote.favoriteGenres))changed.favoriteGenres=remote.favoriteGenres;
   if(fb>feedbackStamp&&remote.recommendationFeedback)changed.recommendationFeedback=remote.recommendationFeedback;
   if(lm>learningStamp&&remote.recommendationLearningMemory)changed.recommendationLearningMemory=mergeLearning(localLearning(),remote.recommendationLearningMemory);
   if(Object.keys(changed).length){applyRemote({...current(),...changed,favoriteGenresUpdatedAtMs:g,recommendationFeedbackUpdatedAtMs:fb,recommendationLearningUpdatedAtMs:lm});if(changed.recommendationLearningMemory)writeFields({learning:localLearning()})}
  },e=>console.warn('[CineFlex] Recommendation sync listener unavailable:',e));
 }catch(e){console.warn('[CineFlex] Recommendation sync unavailable:',e)}
}
window.addEventListener('cineflex:favorite-genres-updated',e=>{if(applying||e.detail?.source==='cloud'||(e.detail?.profileId&&e.detail.profileId!==activeId))return;writeFields({genres:cleanGenres(e.detail?.genres)})});
window.addEventListener('cineflex:recommendation-feedback-updated',e=>{if(applying||e.detail?.source==='cloud'||(e.detail?.profileId&&e.detail.profileId!==activeId))return;writeFields({feedback:cleanFeedback(e.detail?.feedback)})});
window.addEventListener('cineflex:recommendation-learning-updated',e=>{if(applying||e.detail?.source==='cloud'||(e.detail?.profileId&&e.detail.profileId!==activeId))return;writeFields({learning:localLearning()})});
window.addEventListener('cineflex:profile-switched',()=>setTimeout(start,120));window.addEventListener('cineflex-profile-changed',()=>setTimeout(start,120));
window.addEventListener('cineflex-login',start);window.addEventListener('cineflex-auth-state',start);
window.addEventListener('cineflex-logout',()=>{if(unsub){try{unsub()}catch(_){}}unsub=null;ref=null;activeId='';ready=false});
window.addEventListener('online',()=>{if(ready)pushLocal()});
window.CineFlexRecommendationSync343={refresh:start,sync:pushLocal,getStatus:()=>({profileId:activeId,ready,connected:!!ref,learningSynced:learningStamp>0,conflictRecovery:true})};
document.addEventListener('DOMContentLoaded',()=>setTimeout(start,1450));
})();