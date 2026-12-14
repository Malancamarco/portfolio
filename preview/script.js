const $=s=>document.querySelector(s);
const $$=s=>Array.from(document.querySelectorAll(s));
const year=$('#year');if(year)year.textContent=new Date().getFullYear();

const menuBtn=$('#menuBtn');
const mobileNav=$('#mobileNav');
const mobileBreakpoint=window.matchMedia('(max-width: 980px)');

function setMenu(open,{restoreFocus=false}={}){
  if(!menuBtn||!mobileNav)return;
  const shouldOpen=!!open&&mobileBreakpoint.matches;
  mobileNav.classList.toggle('open',shouldOpen);
  menuBtn.setAttribute('aria-expanded',String(shouldOpen));
  menuBtn.setAttribute('aria-label',shouldOpen?'Chiudi menu':'Apri menu');
  document.body.classList.toggle('menu-open',shouldOpen);
  if(!shouldOpen&&restoreFocus){
    menuBtn.focus({preventScroll:true});
  }
}
menuBtn?.addEventListener('click',()=>setMenu(menuBtn.getAttribute('aria-expanded')!=='true',{restoreFocus:menuBtn.getAttribute('aria-expanded')==='true'}));
$$('#mobileNav a').forEach(a=>a.addEventListener('click',()=>setMenu(false)));
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&mobileNav?.classList.contains('open'))setMenu(false,{restoreFocus:true});
  if(e.key==='Tab'&&mobileNav?.classList.contains('open')){
    const items=[...mobileNav.querySelectorAll('a'),menuBtn];
    const first=items[0],last=items.at(-1);
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  }
});
document.addEventListener('click',e=>{
  if(mobileNav?.classList.contains('open')&&!mobileNav.contains(e.target)&&!menuBtn?.contains(e.target))setMenu(false);
});
mobileBreakpoint.addEventListener('change',()=>setMenu(false));

let ticking=false;
window.addEventListener('scroll',()=>{
  if(ticking)return;
  ticking=true;
  requestAnimationFrame(()=>{
    const total=document.documentElement.scrollHeight-window.innerHeight;
    const progress=$('#progress');
    if(progress)progress.style.width=Math.min(100,Math.max(0,window.scrollY/Math.max(total,1)*100))+'%';
    document.querySelector('#header')?.classList.toggle('is-scrolled',window.scrollY>20);
    ticking=false;
  });
},{passive:true});
document.querySelector('#header')?.classList.toggle('is-scrolled',window.scrollY>20);

const video=$('.hero-video');
if(video){
  video.defaultMuted=true;
  video.muted=true;
  let videoInView=true;
  let fallbackImage;

  const showAnimatedFallback=()=>{
    if(fallbackImage)return;
    const image=new Image();
    fallbackImage=image;
    image.className=video.className;
    image.alt='';
    image.setAttribute('aria-hidden','true');
    image.addEventListener('load',()=>{
      if(video.paused){
        video.replaceWith(image);
      }else{
        fallbackImage=undefined;
      }
    },{once:true});
    image.src=video.dataset.animatedFallback;
  };

  const startVideo=()=>{
    if(video.isConnected&&!document.hidden&&videoInView&&video.paused){
      video.play().catch(error=>{
        if(error.name==='NotAllowedError'||error.name==='NotSupportedError'){
          showAnimatedFallback();
        }
      });
    }
  };

  if('IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{
      videoInView=entry.isIntersecting;
      startVideo();
    }).observe(video);
  }

  video.addEventListener('error',showAnimatedFallback);
  video.addEventListener('canplay',startVideo);
  window.addEventListener('pageshow',startVideo);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)video.pause();
    else startVideo();
  });
  startVideo();
}
