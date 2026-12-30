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
})();

/* Depth-sorted optical slices along three closed space curves. */
(()=>{
 const canvas=document.querySelector('#form'), ctx=canvas.getContext('2d'),
 home=document.querySelector('#home'), reduced=matchMedia('(prefers-reduced-motion: reduce)'),
 pause=document.querySelector('#pause'), counter=document.querySelector('#counter');
 const {sin,cos,PI,hypot}=Math, tau=2*PI;
 let orbitX=0,orbitY=0,w,h,unit,clock=0,mode=0,rx=.28,ry=-.25,dx=0,dy=0,start=null,
     paused=reduced.matches,visible=true,last=0,request=0,phase=1,from;
 function curve(i,t){
   let r=1+.39*cos(3*t);
   if(i===0)return [1.12*cos(t),1.04*sin(t),.80*sin(2*t+.45),.44+.14*cos(3*t)];
   if(i===1)return [1.18*cos(t),.82*sin(2*t),.65*sin(t),.44+.12*cos(2*t)];
   return [1.09*cos(t),1.09*sin(t),.65*sin(4*t),.33+.14*cos(4*t)];
 }
 const count=420;
 const shapes=[0,1,2].map(m=>Array.from({length:count},(_,i)=>curve(m,tau*i/count)));
 function shape(){
   if(phase===1)return shapes[mode];
   let f=phase*phase*(3-2*phase);
   return from.map((p,i)=>p.map((x,j)=>x+(shapes[mode][i][j]-x)*f));
 }
 function draw(){
  const ax=rx+.18*sin(clock*.46),ay=ry+.26*cos(clock*.39),az=clock*.093-.34+(paused||reduced.matches?0:scrollY/innerHeight*.65);
  const X=cos(ax),Y=sin(ax),A=cos(ay),B=sin(ay),C=cos(az),D=sin(az);
  let points=shape().map(([x,y,z,r],i)=>{
    let a=A*x+B*z,b=Y*(B*x-A*z)+X*y,c=X*(A*z-B*x)+Y*y;
    return {i,x:C*a-D*b,y:D*a+C*b,z:c,r};
  });
  let step=w<520?2:1,items=[];
  for(let i=0;i<count;i+=step)items.push(points[i]);
  items.sort((a,b)=>a.z-b.z);
  ctx.clearRect(0,0,w,h);
  for(const p of items){
    let a=points[(p.i+1)%count],b=points[(p.i+count-1)%count];
    let x=a.x-b.x,y=a.y-b.y,z=a.z-b.z;
    let angle=Math.atan2(y,x)+PI/2,s=unit*(1+p.z*.08),
        px=w*.5+p.x*s,py=h*.47+p.y*s,r=s*p.r,k=Math.max(.026,Math.abs(z)/hypot(x,y,z));
    ctx.beginPath();ctx.ellipse(px,py,r,r*k,angle,0,tau);
    let g=ctx.createLinearGradient(px-r*.72,py-r*.7,px+r*.72,py+r*.7);
    g.addColorStop(0,'#e1faff');g.addColorStop(.15,'#daf9ff');g.addColorStop(.24,'#86ceff');g.addColorStop(.47,'#245886');
    g.addColorStop(.7,'#102b54');g.addColorStop(.82,'#6eb7ff');g.addColorStop(.89,'#d7faff');g.addColorStop(.92,'#59a2df');g.addColorStop(1,'#e8ffff');
    ctx.globalAlpha=.24;ctx.fillStyle=g;ctx.fill();
    ctx.globalAlpha=Math.min(1,.62+.24*p.z+.11*cos(.22*p.i));
    ctx.lineWidth=w<520?1:1.15;ctx.strokeStyle=g;ctx.stroke();
    ctx.beginPath();ctx.ellipse(px,py,r,r*k,angle,-angle-2.95+.42*sin(clock*.5+p.i*tau/count),-angle-1.52+.42*sin(clock*.5+p.i*tau/count));
    ctx.strokeStyle='#e6faff';ctx.lineWidth=1.25;ctx.stroke();
  }
  ctx.globalAlpha=1;
 }
 function tick(ms){
   request=0;
   if(!visible||document.hidden)return;
   let dt=Math.min(.05,(ms-last)/1000);
   if(dt<.014&&!paused){schedule();return}
   last=ms;
   if(!paused&&!start)clock+=dt;
   let ease=paused||reduced.matches?1:1-Math.exp(-dt*6);
   rx+=(.28+dy+orbitY-rx)*ease;ry+=(-.25+dx+orbitX-ry)*ease;
   phase=Math.min(1,phase+dt*1.1);draw();
   if(!paused||phase<1)schedule();
 }
 function schedule(){if(!request)request=requestAnimationFrame(tick)}
 function size(){
   let d=Math.min(devicePixelRatio,1.75);
   w=canvas.clientWidth;h=canvas.clientHeight;
   canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);
   unit=Math.min(w,h*.96)/3.93;schedule();
 }
 function select(n){from=shape();mode=(mode+n+3)%3;phase=reduced.matches||paused?1:0;counter.textContent='0'+(mode+1)+' / 03';schedule()}
 function toggle(v){paused=v;pause.textContent='';pause.dataset.paused=String(v);pause.setAttribute('aria-label',v?'Avvia animazione':'Pausa animazione');schedule()}
 pause.onclick=()=>toggle(!paused);
 document.querySelector('#prev').onclick=()=>select(-1);
 document.querySelector('#next').onclick=()=>select(1);
 reduced.onchange=()=>toggle(reduced.matches);
 canvas.onpointerdown=e=>{start=[e.clientX,e.clientY,dx,dy];canvas.setPointerCapture(e.pointerId)};
 canvas.onlostpointercapture=()=>start=null;
 home.onpointermove=e=>{
   if(start){dx=start[2]+(e.clientX-start[0])*.009;dy=start[3]-(e.clientY-start[1])*.009;schedule()}
   else if(!reduced.matches&&!paused&&e.pointerType==='mouse'){
    let x=e.clientX/innerWidth,y=e.clientY/innerHeight;
    home.style.setProperty('--x',100*x+'%');home.style.setProperty('--y',100*y+'%');
    orbitX=(x-.6)*.72;orbitY=(y-.5)*.58;
   }
 };
 new ResizeObserver(size).observe(canvas);
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)schedule()}).observe(canvas);
 document.addEventListener('visibilitychange',schedule);
 toggle(paused);size();
})();
(()=>{
 const bar=document.querySelector('header');
 function progress(){
   bar.style.setProperty('--progress',scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight));
 }
 addEventListener('scroll',progress,{passive:true});
 addEventListener('resize',progress);
 progress();
})();
(()=>{
 const buttons=[...document.querySelectorAll('.switches button')];
 const views=document.querySelectorAll('.mock'), notes=document.querySelectorAll('.notes p');
 function show(id){
   buttons.forEach((button,i)=>{
     button.setAttribute('aria-pressed',String(i===id));
     notes[i].hidden=views[i].hidden=i!==id;
   });
 }
 buttons.forEach((button,i)=>button.onclick=()=>show(i));
 for(const id of ['product','storyLink'])document.getElementById(id).onclick=()=>{
   show(1);buttons[1].focus({preventScroll:true});
 };
 const zoom=document.querySelector('#zoom');
 zoom.onclick=()=>{
   const large=views[1].classList.toggle('zoom');
   zoom.setAttribute('aria-pressed',String(large));
   zoom.textContent=large?'Riduci −':'Dettaglio +';
 };
})();
