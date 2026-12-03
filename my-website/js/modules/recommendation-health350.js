/* CineFlex Build 350.0 — Recommendation Learning Health Monitor Pro.
   Adds a lightweight status bridge; sync truth is supplied by the sync engine's confirmed writes. */
(()=>{'use strict';if(window.CineFlexRecommendationHealth350)return;
const sync=()=>window.CineFlexRecommendationSync343?.getStatus?.()||{ready:false,connected:false,pendingCount:0,lastSuccessAt:0,lastError:'Sync module is loading',conflictRecovery:false};
const snapshot=()=>{const s=sync();return{state:!navigator.onLine?'offline':s.lastError?'attention':s.pendingCount?'pending':s.lastSuccessAt?'synced':s.connected?'connected':'waiting',...s,checkedAt:Date.now()}};
window.CineFlexRecommendationHealth350={getStatus:snapshot,refresh:async()=>{await window.CineFlexRecommendationSync343?.refresh?.();return snapshot()},sync:async()=>{await window.CineFlexRecommendationSync343?.sync?.();return snapshot()}};
['online','offline','cineflex:learning-sync-status','cineflex:profile-switched','cineflex-profile-changed','cineflex-auth-state'].forEach(name=>window.addEventListener(name,()=>window.dispatchEvent(new CustomEvent('cineflex:learning-health-updated',{detail:snapshot()}))));
})();