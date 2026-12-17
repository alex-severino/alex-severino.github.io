(()=>{
const root=document.documentElement, stage=document.querySelector('.stage'), toggle=document.querySelector('#motion'), clips=[...document.querySelectorAll('video[data-src]')];
const clock=document.querySelector('#clock'), format=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',hour:'2-digit',minute:'2-digit'});
function tick(){clock.textContent=format.format(new Date())}
tick();setInterval(tick,15000);
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
const visible=new Set();
function refresh(){
 root.classList.toggle('paused',paused);
 toggle.textContent=paused?'▶':'Ⅱ';
 toggle.title=paused?'Play motion':'Pause motion';
 toggle.setAttribute('aria-label',toggle.title);
 clips.forEach(v=>{
 if(paused||document.hidden||!visible.has(v)){v.pause();return}
 if(!v.src)v.src=v.dataset.src;
 v.muted=true;
 v.play().catch(()=>{});
 });
}
const io=new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting)visible.add(e.target);else visible.delete(e.target)}refresh()});
clips.forEach(v=>io.observe(v));
toggle.onclick=()=>{paused=!paused;root.classList.toggle('play',!paused);refresh()};
document.addEventListener('visibilitychange',refresh);
stage.onpointermove=e=>{
 if(paused||e.pointerType==='touch')return;
 const b=stage.getBoundingClientRect();
 stage.style.setProperty('--rx',((e.clientY-b.top)/b.height-.5)*-28+'deg');
 stage.style.setProperty('--ry',((e.clientX-b.left)/b.width-.5)*35+'deg');
};
stage.onpointerleave=()=>{stage.style.removeProperty('--rx');stage.style.removeProperty('--ry')};
refresh();
})();
