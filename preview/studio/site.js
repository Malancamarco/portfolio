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
    const active = bottom ? sections.at(-1) : sections.filter(section=>section.getBoundingClientRect().top<=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)+55).at(-1);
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
 const board=document.querySelector('.board'), indicator=document.querySelector('.indicator');
 const root=document.documentElement, header=document.querySelector('header');
 const sections=Array.from(document.querySelectorAll('main>section'));
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const clamp=v=>Math.min(1,Math.max(0,v)),smooth=v=>v*v*(3-2*v);
 const svgNS='http://www.w3.org/2000/svg';
 // Traverse the four edges clockwise. The two sides of every joint share the same Bézier profile.
 const vertical=[[1,-1],[-1,1],[1,-1]],horizontal=[[-1,1,-1],[1,-1,1]];
 function outline(row,col){
   const sides=[row?-horizontal[row-1][col]:0,col<2?vertical[row][col]:0,row<2?horizontal[row][col]:0,col?-vertical[row][col-1]:0];
   const corner=[!row&&!col,!row&&col===2,row===2&&col===2,row===2&&!col].map(x=>x?13:2.4);
   let path='M'+corner[0]+' 0';
   sides.forEach((sign,i)=>{
     function p(x,y=0){return ' '+[[x,y],[100-y,x],[100-x,100-y],[y,100-x]][i].join(' ')}
     if(sign)path+=' L'+p(32)+' C'+p(47)+p(43,-5*sign)+p(40,-10*sign)+' C'+p(31,-29*sign)+p(69,-29*sign)+p(60,-10*sign)+' C'+p(57,-5*sign)+p(53)+p(68);
     const r=corner[(i+1)%4];
     path+=' L'+p(100-r)+' Q'+p(100)+p(100,r);
   });
   return path+'Z';
 }
 const offset=[[-56,-48,-12],[-4,-29,5],[64,-65,15],[-34,5,-7],[0,0,0],[40,-4,9],[-70,58,14],[7,38,-6],[46,46,-12]];
 const order=[4,1,3,7,5,0,8,6,2];
 const logo=document.querySelector('.abstract-symbol').innerHTML;
 const colors=['#73b8ee','#addfff','#84c9ff','#a6dcff','#6ea7d7','#559ddd','#73b4ed','#77b6ed','#b2e0ff'];
 const pieces=offset.map(([x,y,a],i)=>{
   const row=Math.floor(i/3),col=i%3,shape=outline(row,col),rank=order.indexOf(i);
   const el=document.createElementNS(svgNS,'svg');
   el.setAttribute('viewBox','0 0 100 100');
   el.style.cssText='left:'+col*100/3+'%;top:'+row*100/3+'%;z-index:'+rank;
   const lines=Array.from({length:34},(_,n)=>'<path d="M-5 '+(45+n*4)+' C115 '+(255+n*3)+' 188 '+(5+n*5)+' 315 '+(55+n*6)+'"/>').join('');
   el.innerHTML=`<defs>
    <linearGradient id="glass${i}" x2=".8" y2="1">
     <stop stop-color="#f4fcff"/><stop offset=".13" stop-color="${colors[i]}"/><stop offset=".48" stop-color="#458ac4"/><stop offset=".91" stop-color="#123e74"/><stop offset="1" stop-color="#67abdd"/>
    </linearGradient>
    <linearGradient id="edge${i}" x2=".38" y2="1"><stop stop-color="#c5ebff"/><stop offset=".4" stop-color="#477eb2"/><stop offset=".87" stop-color="#082447"/><stop offset="1" stop-color="#abdfff"/></linearGradient>
    <linearGradient id="glint${i}" x1="0" x2="1" y1="0" y2=".22"><stop stop-color="#fff" stop-opacity=".36"/><stop offset=".39" stop-color="#fff" stop-opacity="0"/><stop offset=".9" stop-color="#92dfff" stop-opacity=".15"/><stop offset="1" stop-color="#fff" stop-opacity=".46"/></linearGradient>
    <path id="tile${i}" d="${shape}"/>
    <clipPath id="mask${i}"><path d="${shape}"/></clipPath>
   </defs>
   <g class="bevel" stroke="url(#edge${i})" stroke-width="1.5" fill="url(#edge${i})">
   ${[7,6,5,4,3,2,1].map(n=>'<use href="#tile'+i+'" y="'+n+'" x="'+n*.24+'"/>').join('')}
   </g>
   <use href="#tile${i}" fill="url(#glass${i})" stroke="#092d51" stroke-width="1.4"/>
   <g clip-path="url(#mask${i})">
    <g transform="translate(${-100*col} ${-100*row})">
     <g stroke="white" fill="none" stroke-width=".58" opacity=".34">${lines}</g>
     <g class="signature" transform="translate(49 74) scale(1.52)">${logo}</g>
    </g>
    <use href="#tile${i}" fill="url(#glint${i})" stroke="#effaff" stroke-width="2.1"/>
   </g>`;
   board.append(el);
   const mark=document.createElement('i');indicator.children[1].append(mark);
   return {el,x,y,a,rank,mark};
 });
 const stops=[0,2,4,6,8];
 let targets=[],end,drawn=-1,ticket=0,goal=0,last=0;
 function measure(){
   end=Math.max(1,root.scrollHeight-innerHeight);
   const top=parseFloat(getComputedStyle(root).scrollPaddingTop);
   targets=sections.map((s,i)=>i===0?0:Math.min(end,s.offsetTop-top));
   targets[4]=end;
   update();
 }
 function update(){

   const y=Math.min(end,Math.max(0,scrollY));
   let stage=0;
   while(stage<3&&y>=targets[stage+1])stage++;
   let p=stops[stage]+2*clamp((y-targets[stage])/Math.max(1,targets[stage+1]-targets[stage]));
   if(y>=end-2)p=8;
   if(reduce.matches)p=8;
   goal=p;
   if(drawn<0||reduce.matches){render(goal);return}
   if(!ticket&&goal!==drawn)ticket=requestAnimationFrame(advance);
 }
 function advance(ms){
   const dt=last?Math.min(64,ms-last):16;
   last=ms;
   const next=drawn+(goal-drawn)*(1-Math.exp(-dt/108));
   if(Math.abs(goal-next)<.002||reduce.matches){render(goal);ticket=last=0;return}
   render(next);
   ticket=requestAnimationFrame(advance);
 }
 function render(p){
   if(drawn===p)return;
   drawn=p;
   let amount=p/8;
   const turn=1-smooth(amount);
   board.style.transform='rotateX('+(23*turn)+'deg) rotateY('+(-17*turn)+'deg) rotateZ('+(-9*turn)+'deg) scale('+(.94+.12*amount)+')';
   board.style.setProperty('--reveal',smooth(clamp((p-5.8)/2.2)));
   let count=1;
   for(const {el,x,y,a,rank} of pieces){
     const gap=rank===0?0:1-smooth(clamp((p-rank+1.25)/1.25));
     const f=gap*(.75+.25*turn);
     el.style.setProperty('--depth',.14+.86*f);
     el.classList.toggle('joined',gap<.0001);
     el.style.transform='translate('+x*f+'%,'+y*f+'%) rotate('+a*f+'deg)';
     if(rank&&gap<.0001)count++;
   }
   indicator.firstElementChild.textContent=String(count).padStart(2,'0');
   pieces.forEach(({mark},i)=>mark.classList.toggle('filled',i<count));
   header.style.setProperty('--progress',amount);
 }
 addEventListener('scroll',update,{passive:true});
 addEventListener('resize',measure);
 new ResizeObserver(measure).observe(document.querySelector('main'));
 reduce.addEventListener('change',measure);
 document.fonts.ready.then(measure);measure();
})();
