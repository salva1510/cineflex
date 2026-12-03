/* CineFlex Build 343.0 — cross-device recommendation preference sync.
   Syncs only Favorite Genres and recommendation feedback to the signed-in user's
   existing profile document. Never writes PINs, account credentials, or security data. */
(()=>{'use strict';
if(window.CineFlexRecommendationSync343)return;
const GENRE_KEY='cineflex_profile_genres_v340',FEEDBACK_KEY='cineflex_recommendation_feedback_v342';
const profile=()=>localStorage.getItem('cineflex_profile')||window.CF_CURRENT_PROFILE||'';
const user=()=>window.auth?.currentUser||window.currentUser||null;
const db=()=>window.db;
let ref=null,unsub=null,activeId='',applying=false,writing=false,ready=false;
let genreStamp=0,feedbackStamp=0;
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch(_){return fallback}};
const genreMap=()=>read(GENRE_KEY,{})||{};
const feedbackKey=()=>FEEDBACK_KEY+':'+profile();
const cleanGenres=value=>Array.isArray(value)?[...new Set(value.map(Number).filter(Number.isFinite))]:[];
function cleanFeedback(value){const v=value&&typeof value==='object'?value:{};return{liked:Array.isArray(v.liked)?[...new Set(v.liked.filter(x=>typeof x==='string').slice(-500))]:[],hidden:Array.isArray(v.hidden)?[...new Set(v.hidden.filter(x=>typeof x==='string').slice(-500))]:[],moreGenres:cleanGenres(v.moreGenres)}}
function current(){return{favoriteGenres:cleanGenres(genreMap()[activeId]),recommendationFeedback:cleanFeedback(read(FEEDBACK_KEY+':'+activeId,{}))}}
function applyRemote(data){
  applying=true;
  try{
    const genres=cleanGenres(data.favoriteGenres),feedback=cleanFeedback(data.recommendationFeedback);
    const all=genreMap();all[activeId]=genres;localStorage.setItem(GENRE_KEY,JSON.stringify(all));
    localStorage.setItem(FEEDBACK_KEY+':'+activeId,JSON.stringify(feedback));
    genreStamp=Number(data.favoriteGenresUpdatedAtMs)||genreStamp;
    feedbackStamp=Number(data.recommendationFeedbackUpdatedAtMs)||feedbackStamp;
    window.dispatchEvent(new CustomEvent('cineflex:favorite-genres-updated',{detail:{profileId:activeId,genres,source:'cloud'}}));
    window.dispatchEvent(new CustomEvent('cineflex:recommendation-feedback-updated',{detail:{profileId:activeId,feedback,source:'cloud'}}));
  }catch(e){console.warn('[CineFlex] Could not apply cloud recommendation preferences:',e)}
  finally{applying=false}
}
async function writeFields(fields){
  if(applying||!ready||!ref||writing||!navigator.onLine)return;
  writing=true;
  try{
    await db().runTransaction(async tx=>{
      const snap=await tx.get(ref);
      if(!snap.exists)throw new Error('Profile document not found; cloud sync was not initialized.');
      const data=snap.data()||{},patch={};
      if(fields.genres){
        const stamp=Date.now();
        if(Number(data.favoriteGenresUpdatedAtMs||0)<=stamp){
          patch.favoriteGenres=fields.genres;
          patch.favoriteGenresUpdatedAtMs=stamp;
          genreStamp=stamp;
        }
      }
      if(fields.feedback){
        const stamp=Date.now();
        if(Number(data.recommendationFeedbackUpdatedAtMs||0)<=stamp){
          patch.recommendationFeedback=fields.feedback;
          patch.recommendationFeedbackUpdatedAtMs=stamp;
          feedbackStamp=stamp;
        }
      }
      if(Object.keys(patch).length)tx.set(ref,patch,{merge:true});
    });
  }catch(e){console.warn('[CineFlex] Recommendation sync deferred:',e)}
  finally{writing=false}
}
async function pushLocal(){
  if(!ready||!ref||applying)return;
  const snapshot=current(),patch={};
  patch.genres=snapshot.favoriteGenres;
  patch.feedback=snapshot.recommendationFeedback;
  await writeFields(patch);
}
async function start(){
  const id=profile(),u=user(),d=db();
  if(unsub){try{unsub()}catch(_){}}
  unsub=null;ref=null;ready=false;activeId=id;genreStamp=0;feedbackStamp=0;
  if(!id||id==='guest'||!u||!d||typeof d.collection!=='function')return;
  try{
    const doc=d.collection('users').doc(u.uid).collection('profiles').doc(id);
    const snap=await doc.get();
    if(!snap.exists){console.info('[CineFlex] Recommendation sync waiting for this profile cloud record.');return}
    ref=doc;const data=snap.data()||{};
    const remoteGenreStamp=Number(data.favoriteGenresUpdatedAtMs||0);
    const remoteFeedbackStamp=Number(data.recommendationFeedbackUpdatedAtMs||0);
    const localGenres=cleanGenres(genreMap()[id]),localFeedback=cleanFeedback(read(FEEDBACK_KEY+':'+id,{}));
    const hasRemoteGenres=Array.isArray(data.favoriteGenres),hasRemoteFeedback=!!data.recommendationFeedback;
    const localHasGenres=localGenres.length>0,localHasFeedback=localFeedback.liked.length||localFeedback.hidden.length||localFeedback.moreGenres.length;
    if(hasRemoteGenres||hasRemoteFeedback){
      applyRemote({favoriteGenres:hasRemoteGenres?data.favoriteGenres:localGenres,recommendationFeedback:hasRemoteFeedback?data.recommendationFeedback:localFeedback,favoriteGenresUpdatedAtMs:remoteGenreStamp,recommendationFeedbackUpdatedAtMs:remoteFeedbackStamp});
    }
    ready=true;
    const patch={};
    if(!hasRemoteGenres&&localHasGenres)patch.genres=localGenres;
    if(!hasRemoteFeedback&&localHasFeedback)patch.feedback=localFeedback;
    if(Object.keys(patch).length)await writeFields(patch);
    unsub=doc.onSnapshot(docSnap=>{
      if(!docSnap.exists||writing||activeId!==id)return;
      const remote=docSnap.data()||{},g=Number(remote.favoriteGenresUpdatedAtMs||0),f=Number(remote.recommendationFeedbackUpdatedAtMs||0);
      const changed={};
      if(g>genreStamp&&Array.isArray(remote.favoriteGenres))changed.favoriteGenres=remote.favoriteGenres;
      if(f>feedbackStamp&&remote.recommendationFeedback)changed.recommendationFeedback=remote.recommendationFeedback;
      if(Object.keys(changed).length)applyRemote({...current(),...changed,favoriteGenresUpdatedAtMs:g,recommendationFeedbackUpdatedAtMs:f});
    },e=>console.warn('[CineFlex] Recommendation sync listener unavailable:',e));
  }catch(e){console.warn('[CineFlex] Recommendation sync unavailable:',e)}
}
window.addEventListener('cineflex:favorite-genres-updated',e=>{
  if(applying||e.detail?.source==='cloud'||(e.detail?.profileId&&e.detail.profileId!==activeId))return;
  writeFields({genres:cleanGenres(e.detail?.genres)});
});
window.addEventListener('cineflex:recommendation-feedback-updated',e=>{
  if(applying||e.detail?.source==='cloud'||(e.detail?.profileId&&e.detail.profileId!==activeId))return;
  writeFields({feedback:cleanFeedback(e.detail?.feedback)});
});
window.addEventListener('cineflex:profile-switched',()=>setTimeout(start,120));
window.addEventListener('cineflex-profile-changed',()=>setTimeout(start,120));
window.addEventListener('cineflex-login',start);
window.addEventListener('cineflex-auth-state',start);
window.addEventListener('cineflex-logout',()=>{if(unsub){try{unsub()}catch(_){}}unsub=null;ref=null;activeId='';ready=false});
window.addEventListener('online',()=>{if(ready)pushLocal()});
window.CineFlexRecommendationSync343={refresh:start,sync:pushLocal,getStatus:()=>({profileId:activeId,ready,connected:!!ref})};
document.addEventListener('DOMContentLoaded',()=>setTimeout(start,1450));
})();