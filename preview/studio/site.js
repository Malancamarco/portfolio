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

  if('IntersectionObserver' in window){
    const reveal=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(!entry.isIntersecting) continue;
        reveal.unobserve(entry.target);
        if(!reduced.matches) entry.target.animate?.([{opacity:0,transform:'translateY(22px)'},{opacity:1,transform:'none'}],{duration:570,easing:'cubic-bezier(.15,.6,.25,1)'});
      }
    });
    document.querySelectorAll('.chapter h2,article').forEach(el=>reveal.observe(el));
  }

})();
