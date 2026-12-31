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

})();

(()=>{
 const canvas=document.querySelector('#tide'),home=document.querySelector('#home');
 const ctx=canvas.getContext('2d'),button=document.querySelector('#motion'),title=home.querySelector('.hero-copy');
 const media=matchMedia('(prefers-reduced-motion: reduce)');
 const {sin,cos,exp,PI,min,max,pow}=Math;
 let w,h,ratio,t=0,last=0,raf=0,paused=media.matches,scroll=0;
 let x=.55,y=.55,tx=x,ty=y,weight=0,target=0,ripples=[];
 const ink=['#072242','#194b7e','#5996c9','#bfecff','#558bc4','#153e71','#061b39','#315e98','#81c9fa','#fff','#3574aa','#0c2f56'];
 function grad(x0,y0,x1,y1,colors){
  const g=ctx.createLinearGradient(x0,y0,x1,y1);
  colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g;
 }
 // Compute each crest and its projected glass ribs in screen space.
 function surface(k,mobile){
   const flip=k===1,front=k===2,phase=t*(flip?-.89:.75)+k*2.15;
   const res=Math.ceil(w/(mobile?7:11)),points=[];
   const enter=media.matches||paused?0:pow(max(0,1-t/1.65),3);
   const shift=sin(phase*.83)*.22+.25*weight*(x-.5);
   for(let i=-Math.ceil(res*.13);i<=res*1.13;i++){
     let u=i/res,side=flip?u:1-u;
     const edge=pow(min(1,Math.abs(u-.5)*2),1.85);
     const bend=sin(5.6*u+phase*.93)+.4*sin(11*u+phase);
     const cursor=weight*exp(-pow((u-x)*5,2));
     let z=.86+(front?.128:0)-(flip?.31:.37)*pow(max(0,side),2.6)
            +(.042+.041*edge)*bend+shift*(u-.5)*.51;
     if(front)z+=.033*cos(phase+u*7);
     z+=cursor*((y-.65)*.12-.035);
     for(const r of ripples){
       const age=t-r.t,dist=Math.hypot(u-r.x,.028)-age*.46;
       z+=.066*cos(dist*25)*exp(-dist*dist*64-age*1.95);
     }
     if(mobile)z=.85+(z-.76)*.54;
     z=max(z,(mobile?.79:.744)-.44*edge);
     z+=enter*(.46+.33*sin(4*u+k))-.14*scroll;
     const a=sin(phase+u*5.7)*.14+(flip?-.09:.09);
     points.push({u,X:u*w,Y:h*z,a:a*w});
   }
   const path=new Path2D();
   path.moveTo(points[0].X,h*1.6);
   for(const p of points)path.lineTo(p.X,p.Y);
   path.lineTo(points.at(-1).X,h*1.6);path.closePath();
   ctx.save();
   const light=.5+.3*sin(phase)+.17*weight*(x-.5);
   ctx.globalAlpha=front?.76:.85;
   ctx.fillStyle=grad(-w*.5+w*light,0,w*1.5+w*(light-.5),h*.65,ink);
   ctx.fill(path);
   const depth=mobile?h*.54:h*.77;
   for(let i=1;i<points.length;i++){
    const p=points[i],q=points[i-1];
    const lum=.5+.5*cos(p.u*22+phase*2.3);
    const edge=(a)=>[a.X+a.a*.45,a.Y+depth*.4,a.X-a.a*.55,a.Y+depth*.72,a.X-a.a*.42,a.Y+depth];
    const panel=new Path2D();
    panel.moveTo(q.X,q.Y);panel.lineTo(p.X,p.Y);
    panel.bezierCurveTo(...edge(p));
    panel.lineTo(q.X-q.a*.42,q.Y+depth);
    panel.bezierCurveTo(q.X-q.a*.55,q.Y+depth*.72,q.X+q.a*.45,q.Y+depth*.4,q.X,q.Y);
    ctx.globalAlpha=.52;
    ctx.fillStyle=grad(p.X,p.Y,p.X,p.Y+depth*.62,['#bdeaff','#174f84','#0b2548','#4079ad','#031832']);
    ctx.fill(panel);
    ctx.beginPath();ctx.moveTo(p.X,p.Y);ctx.bezierCurveTo(...edge(p));
    ctx.lineWidth=mobile?.8:1.15;
    ctx.globalAlpha=.29+.58*lum;
    ctx.strokeStyle=grad(p.X,p.Y,p.X,p.Y+depth*.55,['#ffffff','#b2e8ff99','#386faa22','#98d5ffb0','#32629a33']);
    ctx.stroke();
   }
   ctx.clip(path);
  ctx.globalAlpha=.6;
  ctx.fillStyle=grad(0,h*.67,0,h,['#082c5300','#05183300','#0114278a']);
  ctx.fillRect(0,h*.67,w,h*.34);
  ctx.restore();
   ctx.lineWidth=1.5;
   ctx.strokeStyle=grad(0,0,w,0,['#82beff99','#e9ffff','#78bbef','#e1fcff','#7ebdff']);
   ctx.stroke(path);
 }
 function draw(){
  ctx.clearRect(0,0,w,h);
  const a=w*(.47+.4*cos(t*.53)+weight*(x-.5)*.44),b=h*(.23+.16*sin(t*.71));
  const glow=ctx.createRadialGradient(a,b,0,a,b,w*.64);
  glow.addColorStop(0,'#79bbff44');glow.addColorStop(1,'#377bff00');ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
  for(let k=0;k<3;k++)surface(k,w<650);
  if(weight>.01){
    const g=ctx.createRadialGradient(x*w,y*h,0,x*w,y*h,w*.29);
    g.addColorStop(0,'rgba(151,222,255,'+.26*weight+')');g.addColorStop(1,'rgba(121,205,255,0)');
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  }
 }
 function frame(ms){
  raf=0;if(paused||document.hidden||scroll>=1)return;
  if(last&&ms-last<14){schedule();return}
  let dt=last?min(.06,(ms-last)/1000):0;last=ms;t+=dt;
  const f=1-exp(-dt*5);
  x+=(tx-x)*f;y+=(ty-y)*f;weight+=(target-weight)*f;
  ripples=ripples.filter(r=>t-r.t<2);
  draw();schedule();
 }
 function schedule(){if(!raf&&!paused&&scroll<1&&!document.hidden)raf=requestAnimationFrame(frame)}
 function resize(){
  w=home.clientWidth;h=home.clientHeight;ratio=min(devicePixelRatio,1.65,2280/w);
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  ctx.setTransform(ratio,0,0,ratio,0,0);draw();
 }
 function update(){
   scroll=min(1,max(0,scrollY/h));
   const u=media.matches?0:scroll;
   title.style.transform='translateY('+(-u*h*.30)+'px) scale('+(1-.23*u)+')';
   title.style.opacity=String(max(0,1-u*1.85));
   title.style.pointerEvents=scroll>.52&&!media.matches?'none':'';
   home.style.visibility=scroll>=1?'hidden':'';
   document.querySelector('header').style.setProperty('--progress',scrollY/max(1,document.documentElement.scrollHeight-innerHeight));
   schedule();
 }
 function setPaused(v){
  paused=v;last=0;
  button.classList.toggle('stopped',v);
  button.setAttribute('aria-label',v?'Avvia animazione':'Pausa animazione');
  if(v&&t===0){t=1.7;weight=0;draw()}
  update();
 }
 button.onclick=()=>setPaused(!paused);
 media.onchange=()=>setPaused(media.matches);
 home.addEventListener('pointermove',e=>{tx=e.clientX/w;ty=e.clientY/h;target=1});
 home.addEventListener('pointerleave',()=>target=0);
 home.addEventListener('pointerdown',e=>{if(!paused&&!e.target.closest('a,button'))ripples=[...ripples.slice(-3),{x:e.clientX/w,t}]});
 addEventListener('scroll',update,{passive:true});
 addEventListener('resize',()=>{resize();update()});
 document.addEventListener('visibilitychange',schedule);
 if(!ctx)return;
 home.classList.add('running');button.hidden=false;resize();setPaused(paused);
})();
if('IntersectionObserver' in window){
 const enter=new IntersectionObserver(entries=>{
   for(const e of entries) if(e.isIntersecting){
     e.target.classList.remove('incoming');
     enter.unobserve(e.target);
   }
 },{rootMargin:'0px 0px -3% 0px'});
 document.querySelectorAll('.chapter article,.chapter details,.chapter .lead').forEach(el=>{
  el.classList.add('incoming');enter.observe(el);
  el.addEventListener('focusin',()=>el.classList.remove('incoming'));
 });
}
