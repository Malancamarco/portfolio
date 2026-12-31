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
 const tide=document.querySelector('#tide'),home=document.querySelector('#home');
 const layers=tide.querySelectorAll('canvas'),haze=tide.querySelector('.haze');
 const button=document.querySelector('#motion'),title=home.querySelector('.hero-copy');
 const media=matchMedia('(prefers-reduced-motion: reduce)');
 const {sin,cos,min,max,pow}=Math;
 let ctx,w=0,h=0,ratio=0,paused=media.matches,scroll=0;
 const ink=['#072242','#194b7e','#5996c9','#bfecff','#558bc4','#153e71','#061b39','#315e98','#81c9fa','#fff','#3574aa','#0c2f56'];
 function grad(x0,y0,x1,y1,colors){
  const g=ctx.createLinearGradient(x0,y0,x1,y1);
  colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g;
 }
 // Compute each crest and its projected glass ribs in screen space.
 function surface(k,mobile){
   const flip=k===1,front=k===2,phase=[1.6,.6,5.1][k];
   const res=Math.ceil(w/(mobile?6.5:9)),points=[];
   const shift=sin(phase*.83)*.06;
   for(let i=-Math.ceil(res*.115);i<=res*1.115;i++){
     let u=i/res,side=flip?u:1-u;
     const edge=pow(min(1,Math.abs(u-.5)*2),1.85);
     const bend=sin(5.6*u+phase*.93)+.4*sin(11*u+phase);
     let z=.88+(front?.123:0)-(front?.19:(flip?.35:.385))*pow(max(0,side),3.7)
       +(.025+.016*edge)*bend+shift*(u-.5)*.51;
     if(front)z+=.043*cos(phase+u*7)-.034;
     if(mobile)z=.88+(z-.78)*.42;
     const a=sin(phase+u*5.7)*.14+(flip?-.09:.09);
     points.push({u,X:u*w,Y:h*z,a:a*w});
   }
   const path=new Path2D();
   path.moveTo(points[0].X,h*1.95);
   for(const p of points)path.lineTo(p.X,p.Y);
   path.lineTo(points.at(-1).X,h*1.95);path.closePath();
   ctx.save();
   const light=.5+.3*sin(phase);
   ctx.globalAlpha=front?.76:.85;
   ctx.fillStyle=grad(-w*.5+w*light,0,w*1.5+w*(light-.5),h*.65,ink);
   ctx.fill(path);
   const depth=mobile?h*.72:h*1.05;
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

 function resize(){
  const W=home.clientWidth,H=home.clientHeight,d=min(devicePixelRatio,1.7,2100/W);
  if(W===w&&H===h&&ratio===d)return;
  w=W;h=H;ratio=d;
  layers.forEach((canvas,k)=>{
    canvas.width=Math.round(w*1.24*d);canvas.height=Math.round(h*.9*d);
    ctx=canvas.getContext('2d');
    ctx.setTransform(d,0,0,d,.12*w*d,-.25*h*d);
    surface(k,w<650);
  });
 }
 function update(){
   scroll=min(1,max(0,scrollY/h));
   const u=media.matches?0:scroll;
   title.style.transform='translateY('+(-u*h*.13)+'px) scale('+(1-.07*u)+')';
   title.style.opacity=String(1-u*u*(3-2*u));
   home.style.visibility=scroll>=1?'hidden':'';
   tide.classList.toggle('rest',paused||document.hidden||scroll>=1);
   document.querySelector('header').style.setProperty('--progress',scrollY/max(1,document.documentElement.scrollHeight-innerHeight));
 }
 function setPaused(v){
  paused=v;
  button.classList.toggle('stopped',v);
  button.setAttribute('aria-label',v?'Avvia animazione':'Pausa animazione');
  if(v)haze.getAnimations().filter(a=>a.transitionProperty).forEach(a=>a.finish());
  update();
 }
 if(!layers[0].getContext('2d'))return;
 button.onclick=()=>setPaused(!paused);
 media.onchange=()=>setPaused(media.matches);
 home.addEventListener('pointermove',e=>{
   if(!paused&&e.pointerType==='mouse')haze.style.translate=(e.clientX/w-.5)*10+'% '+(e.clientY/h-.5)*6+'%';
 });
 home.addEventListener('pointerleave',()=>{if(!paused)haze.style.translate='0% 0%'});
 addEventListener('scroll',update,{passive:true});
 new ResizeObserver(()=>{resize();update()}).observe(home);
 document.addEventListener('visibilitychange',update);
 resize();home.classList.add('running');button.hidden=false;setPaused(paused);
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
