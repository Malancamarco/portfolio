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

  if ('IntersectionObserver' in window) {
    const reveal = new IntersectionObserver(entries => {
      let delay = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        reveal.unobserve(entry.target);
        if (reduced.matches) continue;
        entry.target.animate?.([
          {opacity:0, transform:'translateY(28px)'},
          {opacity:1, transform:'translateY(0)'}
        ], {duration:620, delay, fill:'backwards', easing:'cubic-bezier(.16,1,.3,1)'});
        delay = Math.min(delay + 75, 300);
      }
    });
    document.querySelectorAll('.chapter h2,article,.tools,.email').forEach(el => reveal.observe(el));
  }

  for (const card of document.querySelectorAll('.skills article,.jobs article')) {
    card.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || reduced.matches) return;
      const bounds = card.getBoundingClientRect();
      card.style.setProperty('--light-x', (event.clientX - bounds.left) + 'px');
      card.style.setProperty('--light-y', (event.clientY - bounds.top) + 'px');
    });
  }

  const home = $('#home');
  const canvas = $('.hero-atmosphere canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const motion = $('#motion');
  let width, height, ink;
  let visible = true, paused = false, frame = 0, last = 0, time = 0;
  let target = 0, lift = 0;

  // Each strand follows the same curve with a small phase offset.
  function draw() {
    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = ink;
    const strands = width < 740 ? 24 : 42;
    const steps = Math.min(200, Math.ceil(width / 7));
    for (let line = 0; line < strands; line++) {
      const offset = line / (strands - 1) - .5;
      const glow = Math.abs(offset) < .04;
      ctx.globalAlpha = glow ? .65 : .14 + .09 * Math.cos(offset * 6);
      ctx.lineWidth = glow ? 1.45 : .8;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const x = i / steps;
        const arc = .47 + .35 * Math.sin(Math.PI * x) - .1 * x;
        const ripple = .09 * Math.sin(9 * x + time + offset * 2.8)
          + .06 * Math.cos(13 * x - time * .61 + offset);
        const spread = offset * (.22 + .18 * Math.sin(7 * x - time * .8));
        const y = arc + ripple + spread + lift * (x - .5);
        ctx.lineTo(x * width, y * height);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const scale = Math.min(devicePixelRatio, 1.5, 2500 / Math.max(width, 1));
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ink = ctx.createLinearGradient(0, 0, width, 0);
    ink.addColorStop(0, '#ac5eff');
    ink.addColorStop(.33, '#9955ff');
    ink.addColorStop(.65, '#467eff');
    ink.addColorStop(1, '#42ffd6');
    draw();
  }
  function animate(now) {
    if (now - last >= 32) {
      time += Math.min(60, now - last) * .00068;
      lift += (target - lift) * .07;
      last = now;
      draw();
    }
    frame = requestAnimationFrame(animate);
  }
  function syncMotion() {
    cancelAnimationFrame(frame);
    motion.hidden = reduced.matches;
    if (visible && !paused && !document.hidden && !reduced.matches) {
      last = performance.now();
      frame = requestAnimationFrame(animate);
    }
  }
  motion.onclick = () => {
    paused = !paused;
    motion.classList.toggle('paused', paused);
    motion.title = paused ? 'Riprendi animazione' : 'Pausa animazione';
    motion.setAttribute('aria-label', motion.title);
    syncMotion();
  };
  home.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse') target = (event.clientY / height - .5) * .35;
  });
  home.addEventListener('pointerleave', () => { target = 0; });
  reduced.addEventListener('change', syncMotion);
  document.addEventListener('visibilitychange', syncMotion);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncMotion();
    }).observe(home);
  }
  resize();
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(home);
  else window.addEventListener('resize', resize);
  syncMotion();
})();
