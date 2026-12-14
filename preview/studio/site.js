(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const header = $('header'), menu = $('#menu'), nav = $('#nav');
  const mobile = matchMedia('(max-width:920px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sections = [...document.querySelectorAll('main>section')];
  let selected;

  function setMenu(open) {
    menu.hidden = !mobile.matches;
    header.classList.toggle('open',open);
    menu.setAttribute('aria-expanded',String(open));
    menu.setAttribute('aria-label',open ? 'Chiudi menu' : 'Apri menu');
    if(open) nav.querySelector('a').focus({preventScroll:true});
  }
  setMenu(false);
  mobile.addEventListener('change',()=>setMenu(false));
  menu.onclick=()=>setMenu(!header.classList.contains('open'));
  document.addEventListener('click',e=>{
    if(!menu.contains(e.target) && header.classList.contains('open')) setMenu(false);
  });
  document.addEventListener('focusin',e=>{
    if(!header.contains(e.target) && header.classList.contains('open')) setMenu(false);
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && header.classList.contains('open')){
      setMenu(false);
      menu.focus();
    }
  });

  function scrollState(){
    header.classList.toggle('scrolled',scrollY>20);
    const bottom = scrollY+innerHeight>=document.documentElement.scrollHeight-3;
    const active = bottom ? sections.at(-1) : sections.filter(section=>section.getBoundingClientRect().top<=header.offsetHeight+55).at(-1);
    if(!active || active===selected) return;
    selected=active;
    header.querySelector('[aria-current]')?.removeAttribute('aria-current');
    header.querySelector('a[href="#'+active.id+'"]:not(.logo)')?.setAttribute('aria-current','location');
  }
  scrollState();
  window.addEventListener('scroll',scrollState,{passive:true});
  window.addEventListener('resize',scrollState);
  const clock=new Intl.DateTimeFormat('it-IT',{timeZone:'Europe/Rome',hour:'2-digit',minute:'2-digit',second:'2-digit'});
  function tick(){ if(!document.hidden) $('time').textContent=clock.format(new Date()); }
  tick();
  setInterval(tick,1000);
  $('#year').textContent=new Date().getFullYear();

  const copy=$('#copy'), status=$('.email span'), address=$('.email a');
  if(navigator.clipboard){
    copy.hidden=false;
    let timer;
    copy.onclick=async()=>{
      try{
        await navigator.clipboard.writeText(address.textContent.trim());
        status.textContent='Email copiata';
      } catch {
        const range=document.createRange();
        range.selectNodeContents(address);
        getSelection().removeAllRanges();
        getSelection().addRange(range);
        status.textContent='Email selezionata. Copiala dal menu del dispositivo.';
      }
      clearTimeout(timer);
      timer=setTimeout(()=>status.textContent='',3600);
    };
  }

  // A line study of the knot links the illustrated opening to the profile.
  const rings=Array.from({length:72},(_,k)=>{
    const a=2*Math.PI*k/72, x=150+88*Math.cos(a), y=126+63*Math.sin(a);
    return '<ellipse cx="'+x+'" cy="'+y+'" rx="55" ry="29" transform="rotate('+(k*7.5)+' '+x+' '+y+')"/>';
  });
  $('.wire').innerHTML='<svg aria-hidden="true" viewBox="0 0 300 260" stroke="var(--accent)" stroke-opacity=".62" stroke-width=".8" fill="none">'+rings.join('')+'</svg>';
  if('IntersectionObserver' in window){
    const reveal=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(!entry.isIntersecting) continue;
        reveal.unobserve(entry.target);
        if(!reduced.matches) entry.target.animate?.([{opacity:0,transform:'translateY(22px)'},{opacity:1,transform:'none'}],{duration:570,easing:'cubic-bezier(.15,.6,.25,1)'});
      }
    });
    document.querySelectorAll('.chapter h2,article,.wire').forEach(el=>reveal.observe(el));
  }

  const canvas=$('canvas'), poster=$('#poster'), pause=$('#pause'), stage=$('.stage');
  const captions=[poster.alt,'Anello infinito in metallo dai riflessi viola','Anello ondulato dai riflessi ramati'];
  const colors=['#56ddff','#b8a0ff','#ff9965'];
  let id=0, draw, paused=reduced.matches, visible=true;
  let t=0, last=0, frame=0, pointer=null, x=0, y=0, targetX=0, targetY=0;
  let hoverX=0,hoverY=0;
  $('.controls').hidden=false;

  function fallback(){
    draw=null;
    canvas.hidden=pause.hidden=true;
    poster.hidden=false;
    poster.src='preview/studio/form-'+id+'.webp';
    poster.alt=captions[id];
  }
  function resize(){
    const n=Math.min(1330,Math.round(stage.clientWidth*Math.max(1.35,Math.min(devicePixelRatio,2))));
    if(canvas.width!==n) canvas.width=canvas.height=n;
    schedule();
  }
  function schedule(){
    if(!draw || !visible || document.hidden || frame) return;
    frame=requestAnimationFrame(render);
  }
  function render(now){
    frame=0;
    if(!draw || !visible || document.hidden) return;
    const dt=Math.min(67,now-last);
    if(dt<30 && !paused && pointer===null) return schedule();
    last=now;
    if(!paused && pointer===null) t+=dt*.00068;
    const speed=paused || pointer!==null ? 1 : .15;
    x+=(targetX+hoverX-x)*speed;
    y+=(targetY+hoverY-y)*speed;
    draw(id,t,x,y);
    canvas.hidden=false;
    poster.hidden=true;
    if(!paused) schedule();
  }
  function setPause(stop){
    paused=stop;
    hoverX=hoverY=0;
    pause.classList.toggle('paused',paused);
    pause.setAttribute('aria-label',paused?'Avvia animazione':'Ferma animazione');
    schedule();
  }
  function init(){
    try{
      draw=window.sculpture?.(canvas);
      if(!draw) return fallback();
      canvas.tabIndex=0;
      pause.hidden=false;
      resize();
      setPause(paused);
    } catch { fallback(); }
  }
  function change(step){
    id=(id+step+3)%3;
    x=y=targetX=targetY=hoverX=hoverY=t=0;
    document.documentElement.style.setProperty('--accent',colors[id]);
    $('.counter').style.setProperty('--progress',((id+1)*100/3)+'%');
    $('#current').textContent='0'+(id+1);
    $('#caption').textContent=' — '+captions[id];
    if(draw) schedule();
    else fallback();
    if(!reduced.matches && !paused) (draw?canvas:poster).animate?.([
      {opacity:.3,transform:'scale(.88) rotate(-8deg)'},
      {opacity:1,transform:'none'}
    ],{duration:500,easing:'cubic-bezier(.17,.8,.24,1)'});
  }
  $('#prev').onclick=()=>change(-1);
  $('#next').onclick=()=>change(1);
  pause.onclick=()=>setPause(!paused);
  reduced.addEventListener('change',()=>setPause(reduced.matches));
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    fallback();
  });
  canvas.addEventListener('webglcontextrestored',init);
  canvas.addEventListener('pointerdown',event=>{
    if(!event.isPrimary || event.button!==0) return;
    canvas.setPointerCapture(event.pointerId);
    pointer=[event.clientX,event.clientY,x,y];
    hoverX=hoverY=0;
  });
  canvas.addEventListener('lostpointercapture',()=>{pointer=null;schedule()});
  canvas.addEventListener('pointermove',event=>{
    if(event.pointerType==='mouse' && !pointer){
      stage.style.setProperty('--x',Math.min(event.offsetX,canvas.clientWidth-180)+'px');
      stage.style.setProperty('--y',event.offsetY+'px');
    }
    if(!pointer || !event.isPrimary) return;
    const factor=4/canvas.clientWidth;
    targetX=pointer[2]-(event.clientX-pointer[0])*factor;
    targetY=pointer[3]+(event.clientY-pointer[1])*factor;
    schedule();
  });
  canvas.addEventListener('keydown',event=>{
    const moves={ArrowLeft:[.22,0],ArrowRight:[-.22,0],ArrowUp:[0,-.22],ArrowDown:[0,.22],Home:[-targetX,-targetY]};
    if(!Object.hasOwn(moves,event.key))return;
    event.preventDefault();
    targetX+=moves[event.key][0];
    targetY+=moves[event.key][1];
    schedule();
  });
  $('#home').addEventListener('pointermove',event=>{
    if(paused || pointer || event.pointerType!=='mouse')return;
    hoverX=.34*(.5-event.clientX/innerWidth);
    hoverY=.26*(.5-event.clientY/innerHeight);
  });
  $('#home').addEventListener('pointerleave',()=>{hoverX=hoverY=0;});
  document.addEventListener('visibilitychange',schedule);
  if('IntersectionObserver' in window) new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    schedule();
  }).observe(stage);
  window.addEventListener('resize',resize);
  init();
})();
