/* CineFlex Mobile Cinema Focus 324.0 */
(()=>{'use strict';if(window.CineFlexCinemaFocus)return;
const $=id=>document.getElementById(id),mobile=()=>matchMedia('(max-width:760px)').matches;
let button=null,active=false;
function sync(){document.body.classList.toggle('cf324-cinema-focus',active);if(button){button.setAttribute('aria-pressed',String(active));button.innerHTML=active?'<i class="fa-solid fa-minimize"></i><span>Exit Cinema</span>':'<i class="fa-solid fa-expand"></i><span>Cinema Focus</span>'}const dock=document.querySelector('.cf-mobile-player-dock');dock?.classList.toggle('cf324-cinema-dock',active)}
function toggle(force){active=typeof force==='boolean'?force:!active;sync();if(active){$('playerFrameWrap')?.scrollIntoView({behavior:'smooth',block:'start'});if(navigator.vibrate)navigator.vibrate(12)}}
function build(){const head=document.querySelector('.player-head');if(!head||button)return;button=document.createElement('button');button.type='button';button.id='cf324-cinema-toggle';button.className='cf324-cinema-toggle';button.innerHTML='<i class="fa-solid fa-expand"></i><span>Cinema Focus</span>';button.setAttribute('aria-pressed','false');button.setAttribute('aria-label','Toggle mobile cinema focus');head.appendChild(button);button.addEventListener('click',()=>toggle());}
function init(){if(!mobile())return;build();sync();window.addEventListener('resize',()=>{if(!mobile()&&active)toggle(false)});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&active)toggle(false)});document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&active)sync()})}
window.CineFlexCinemaFocus={toggle,get active(){return active}};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();