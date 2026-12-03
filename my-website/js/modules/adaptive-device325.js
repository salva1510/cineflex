/* CineFlex Adaptive Device Engine 325.0 — phones, tablets, foldables and touch laptops */
(()=>{'use strict';if(window.CineFlexAdaptive325)return;
const root=document.documentElement,body=document.body;
const mq=q=>{try{return window.matchMedia(q).matches}catch(_){return false}};
function classify(){
 const w=Math.max(root.clientWidth||0,window.innerWidth||0),h=Math.max(root.clientHeight||0,window.innerHeight||0);
 const touch=('ontouchstart'in window)||navigator.maxTouchPoints>0,coarse=mq('(pointer:coarse)'),hover=mq('(hover:hover)');
 const tablet=(w>=700&&w<=1200)||(touch&&Math.min(w,h)>=600),phone=w<700;
 body.classList.toggle('cf325-touch',touch||coarse);body.classList.toggle('cf325-no-hover',!hover);
 body.classList.toggle('cf325-phone',phone);body.classList.toggle('cf325-tablet',tablet);
 body.classList.toggle('cf325-landscape',w>h);body.classList.toggle('cf325-short-screen',h<520);
 body.classList.toggle('cf325-reduced-motion',mq('(prefers-reduced-motion:reduce)'));
 body.classList.toggle('cf325-high-contrast',mq('(prefers-contrast:more)')||mq('(forced-colors:active)'));
 root.style.setProperty('--cf325-vh',Math.max(1,h)*.01+'px');
}
let timer=0;function refresh(){classify();clearTimeout(timer);timer=setTimeout(classify,120)}
function init(){classify();window.addEventListener('resize',refresh,{passive:true});window.addEventListener('orientationchange',()=>setTimeout(refresh,180),{passive:true});window.visualViewport?.addEventListener('resize',refresh,{passive:true});document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
 ['(prefers-reduced-motion:reduce)','(prefers-contrast:more)','(hover:hover)','(pointer:coarse)'].forEach(q=>{try{window.matchMedia(q).addEventListener('change',refresh)}catch(_){}});
}
window.CineFlexAdaptive325={refresh,version:'325.0'};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();