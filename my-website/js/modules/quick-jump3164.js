/* CineFlex Quick Jump 316.4 — accessible floating return-to-top control. */
(() => {
  'use strict';
  if (window.CineFlexQuickJump) return;
  let button, visible = false, ticking = false;
  function setVisible(next) {
    if (!button || visible === next) return;
    visible = next;
    button.classList.toggle('cf-quick-jump-visible', next);
    button.setAttribute('aria-hidden', next ? 'false' : 'true');
    button.tabIndex = next ? 0 : -1;
  }
  function update() { ticking = false; setVisible(window.scrollY > 520); }
  function onScroll() { if (!ticking) { ticking = true; window.requestAnimationFrame(update); } }
  function goTop() {
    window.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  }
  function init() {
    if (button || !document.body) return;
    button=document.createElement('button'); button.type='button'; button.className='cf-quick-jump'; button.id='cf-quick-jump';
    button.setAttribute('aria-label','Back to top'); button.setAttribute('aria-hidden','true'); button.tabIndex=-1;
    button.innerHTML='<i class="fa-solid fa-arrow-up" aria-hidden="true"></i><span>BACK TO TOP</span><kbd>HOME</kbd>';
    button.addEventListener('click',goTop); document.body.appendChild(button);
    window.addEventListener('scroll',onScroll,{passive:true});
    window.addEventListener('keydown',event=>{
      const tag=event.target?.tagName?.toLowerCase(),typing=['input','textarea','select'].includes(tag)||event.target?.isContentEditable;
      if(!typing&&event.key==='Home'&&!event.altKey&&!event.ctrlKey&&!event.metaKey){event.preventDefault();goTop();}
    });
    update();
  }
  window.CineFlexQuickJump={goTop};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();