(() => {
'use strict';
const $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];
const clamp = n => Math.min(1,Math.max(0,n));
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const landscape=matchMedia('(max-height:540px) and (orientation:landscape) and (min-width:701px)');
const reduced = () => motion.matches;
const freeTrack = () => reduced() || landscape.matches;
const animate = (targets,options) => {
  if (reduced() || !window.anime) return;
  anime.remove(targets);
  anime({targets,duration:600,easing:'easeOutQuart',...options});
};
const cover=$('#cover'), poster=$('.poster'), title=$('h1'), face=$('.portrait img'), lead=$('.lead');
const ball=$('.ball'), sphere=$('canvas'), orbit=$('.ballSpace'), draw=football($('canvas'));
const field=$('.field'), club=$('#club'), deck=all('.deck figure');
const works=$('#works'), film=$('.film'), track=$('.track'), shots=all('.track button');
const progress=$('.reading'), meter=$('.meter b'), story=$('.clubStory'), pitchTitle=$('.field h2');
let lenis, travel=0, distance=0, spread=0, galleryTop=0, dirty=true, ballVisible=true;
function setup() {
  lenis?.destroy();
  lenis = !reduced() && window.Lenis ? new Lenis({smoothWheel:true,lerp:.09,overscroll:false}) : null;
  if($('dialog[open]')) lenis?.stop();
  measure();
}
function measure() {
  travel = Math.max(0,track.scrollWidth-track.clientWidth);
  distance = Math.max(0,cover.offsetHeight-poster.offsetHeight);
  spread = Math.max(1,club.offsetHeight-field.offsetHeight);
  works.style.height=freeTrack()?'auto':film.offsetHeight+travel+'px';
  galleryTop=works.offsetTop;
  lenis?.resize();
  dirty=true;
}
function go(y,instant=false) {
  if(lenis) lenis.scrollTo(y,{immediate:instant,duration:1.1,force:true});
  else window.scrollTo(0,y);
}
function scene() {
  const y=scrollY, view=innerHeight;
  progress.style.transform='scaleX('+clamp(y/Math.max(1,document.documentElement.scrollHeight-view))+')';
  ballVisible=y<cover.offsetHeight;
  if(reduced()) return;
  const t=clamp(y/Math.max(1,distance));
  const g=landscape.matches?1:clamp((y-club.offsetTop+view*.44)/(spread+view*.17));
  const open=1-(1-clamp((g-.12)*1.23))**2;
  const small=matchMedia('(max-aspect-ratio:9/10),(max-width:700px)').matches;
  $('header').style.transform=`translateY(${-Math.min(1,t*4)*115}%)`;
  $('.trail').style.opacity=$('.kick').style.opacity=1-clamp(t*5);
  title.style.transform=`translateY(${-t*97}%) scale(${1+t*.43})`;
  face.style.transform=`translateY(${t*17}%) scale(${1+t*.42}) rotate(${-t*7}deg)`;
  lead.style.transform=`translateX(${-t*139}%) rotate(${-t*15}deg)`;
  orbit.style.transform=`translate(${-t*(small?47:59)}vw,${t*21-Math.sin(t*Math.PI)*30}vh) rotate(${-t*460}deg) scale(${1+t*1.6})`;
  $('.where').style.transform=`translateX(${t*150}%)`;
  pitchTitle.style.transform=`scale(${1+1.15*(1-open)}) translateY(${(1-open)*60}%)`;
  story.style.transform=`translateY(${(1-open)*155}%)`;
  const side = small?82:104;
  const sweep = small ? 70*open*(1-2*clamp((g-.38)/.57)) : 0;
  deck.forEach((node,i)=>{
    const d=i-1, angle=d*10*open+(1-open)*(d*6-14);
    node.style.transform=`translate(${d*side*open+sweep}%,${(1-open)*44}%) rotate(${angle}deg) scale(${.68+.32*open})`;
  });
  if(!freeTrack()) track.scrollLeft=Math.max(0,Math.min(travel,y-galleryTop));
}
let paused=false;
$('#pause').onclick=()=>{
  paused=!paused;
  $('#pause').setAttribute('aria-pressed',String(paused));
  $('#pause').setAttribute('aria-label',paused?'Продолжить движение ленты и мяча':'Остановить движение ленты и мяча');
  $('.tape>div').style.animationPlayState=paused?'paused':'running';
};
let started=performance.now(), last=-100, kickAt=-5000;
function frame(now) {
  lenis?.raf(now);
  if(dirty){dirty=false;scene()}
  if(ballVisible && (!paused || now-kickAt<1000) && !reduced() && !document.hidden) {
    const elapsed=(now-started)*.001, swing=clamp((now-kickAt)/950);
    const hit=Math.sin(swing*Math.PI), drop=Math.max(0,1-elapsed/.84);
    const small = innerWidth<=700 || innerWidth/innerHeight<=.9;
    sphere.style.transform=`translate(${-hit*(small?50:57)}vw,${-Math.abs(Math.sin(3.5*elapsed))*13-400*drop*drop}%) translateY(${-Math.sin(swing*Math.PI*2)*(small?14:24)}vh) rotate(${-swing*720+drop*160}deg) scale(${1+hit*.8})`;
    if(now-last>28) {draw(elapsed*1.36+swing*10+scrollY*.004);last=now}
  }
  requestAnimationFrame(frame);
}
draw(0);
ball.addEventListener('click',()=>{
  kickAt=performance.now();
  if(paused) $("#pause").click();
  const label=$('.target span');
  if(reduced() || !window.anime){
    label.style.opacity=1;
    setTimeout(()=>label.style.opacity=0,920);
  }else{
    animate(label,{keyframes:[
      {scale:[.1,1.1],opacity:[0,1],rotate:[-22,-7],duration:240,delay:300},
      {scale:1,rotate:-9,duration:270},{scale:1.3,opacity:0,duration:340,delay:275}
    ]});
  }
});
window.addEventListener('scroll',()=>dirty=true,{passive:true});
window.addEventListener('resize',measure);
window.addEventListener('load',measure);
document.fonts.ready.then(measure);
motion.addEventListener('change',()=>{
  if(reduced()) {
    for(const node of [title,face,lead,orbit,sphere,$('.where'),pitchTitle,story,...deck]) node.style.transform='';
    $("header").style.transform=""; $(".trail").style.opacity=$(".kick").style.opacity="";
    draw(0);
  }
  setup();
});
setup();
requestAnimationFrame(frame);
animate('h1 svg',{translateY:['-55%','0%'],scaleY:[.18,1],opacity:[.1,1],duration:920});
animate('.portrait',{translateX:['-50%','-50%'],translateY:['80%','0%'],rotate:[12,0],delay:95,duration:970});
animate('.lead>*',{translateX:[-85,0],opacity:[0,1],delay:(_,i)=>210+i*85,duration:730});
animate('.slogan path',{strokeDashoffset:[550,0],strokeDasharray:[550,550],duration:700,delay:720});
if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries) if(isIntersecting){
      observer.unobserve(target);
      const list=target.matches('.list');
      animate(list?'.list button':target,{translateY:[list?46:72,0],opacity:[.12,1],duration:790,delay:(_,i)=>i*85});
    }
  },{threshold:.15});
  all('#price h2,.list,.reviewHead,.opinions,.address>div:first-child').forEach(el=>observer.observe(el));
}
const menu=$('#menu'), burger=$('.burger'), box=$('#lightbox');
function openModal(node){
  node.showModal();lenis?.stop();
  animate(node,{translateY:[-35,0],opacity:[0,1],duration:330});
}
for(const d of [menu,box]){
  d.addEventListener('close',()=>{burger.setAttribute('aria-expanded','false');lenis?.start()});
  d.addEventListener('click',e=>{
    const p=d.getBoundingClientRect();
    if(e.target===d && (e.clientY<p.top || e.clientY>p.bottom || e.clientX<p.left || e.clientX>p.right)) d.close();
  });
}
burger.onclick=()=>{burger.setAttribute('aria-expanded','true');openModal(menu)};
$('#menu button').onclick=()=>menu.close();
all('a[href^="#"]').forEach(link=>link.onclick=e=>{
  e.preventDefault();
  if(menu.open){menu.close();lenis?.start()}
  const id=link.getAttribute('href'), dest=$(id);
  history.replaceState(null,'',id);
  dest.tabIndex=-1;
  dest.focus({preventScroll:true});
  go(id==='#top'?0:dest.offsetTop+(id==='#club' && !reduced()?spread*.55:0));
});
const services=all('.list button');
function selectService(button,first=false) {
  services.forEach(node=>node.setAttribute('aria-pressed',String(node===button)));
  const name=button.querySelector('span').firstChild.nodeValue;
  $('.ticket h3').textContent=name;
  $('.cost').textContent=button.querySelector('strong').textContent;
  $('.duration').textContent=button.querySelector('small').textContent;
  $('#discuss').href='https://wa.me/79141695986?text='+encodeURIComponent('Здравствуйте! Интересует услуга «'+name+'». Когда можно записаться?');
  if(!first){
    animate('.ticket',{rotate:[-4,3],scale:[.94,1],duration:480});
    animate('.ticketBody',{translateY:[-26,0],opacity:[0,1],duration:430});
  }
}
services.forEach(btn=>btn.onclick=()=>selectService(btn));
selectService(services[0],true);
function arrows(node,fn){
  $(node+' .prev').onclick=()=>fn(-1);
  $(node+' .next').onclick=()=>fn(1);
}
function swipe(node,fn){
  let x,y;
  node.addEventListener('touchstart',e=>{x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});
  node.addEventListener('touchend',e=>{
    const dx=x-e.changedTouches[0].clientX;
    if(Math.abs(dx)>42 && Math.abs(dx)>Math.abs(y-e.changedTouches[0].clientY)*1.6) fn(Math.sign(dx));
  });
}
function slide(step){
  const x=track.scrollLeft;
  const stops=[...new Set(shots.map(s=>Math.min(travel,s.offsetLeft-shots[0].offsetLeft)))];
  const next=step>0?stops.find(n=>n>x+5)??0:stops.reverse().find(n=>n<x-5)??travel;
  if(freeTrack()) track.scrollLeft=next;
  else go(galleryTop+next);
}
track.addEventListener('scroll',()=>{
  meter.style.transform='translateX('+(travel?233.33*track.scrollLeft/travel:0)+'%)';
});
track.addEventListener('focusin',e=>{
  if(!freeTrack() && e.target.matches(':focus-visible') && !box.open){
    go(galleryTop+Math.min(travel,e.target.offsetLeft-shots[0].offsetLeft),true);
  }
});
arrows('#works',slide);
swipe(track,step=>{if(!freeTrack()) slide(step)});
let current=0;
function displayPhoto(i){
  current=(i+shots.length)%shots.length;
  const img=shots[current].querySelector('img'), large=$('#lightbox img');
  large.src=img.src; large.alt=img.alt;
  $('#lightbox span').textContent=(current+1)+' / '+shots.length;
  animate(large,{opacity:[.3,1],scale:[.93,1],duration:340});
}
shots.forEach((node,i)=>node.onclick=()=>{displayPhoto(i);openModal(box)});
$('.close').onclick=()=>box.close();
const turn=step=>displayPhoto(current+step);
arrows('#lightbox',turn);
swipe(box,turn);
box.onkeydown=e=>{if(e.key==='ArrowLeft') turn(-1);if(e.key==='ArrowRight') turn(1)};
const reviews=all('.cycle figure');
let review=0;
function changeReview(dir){
  review=(review+dir+reviews.length)%reviews.length;
  reviews.forEach((node,i)=>node.hidden=i!==review);
  animate(reviews[review],{translateX:[dir*28,0],opacity:[.1,1],duration:450});
}
arrows('#reviews',changeReview);swipe($('.cycle'),changeReview);
const map=$('#map'), toggle=$('#toggleMap');
toggle.onclick=()=>{
  if(!map.firstChild){
    const frame=document.createElement('iframe');
    frame.title='Карта проезда, Владивостокская, 18';frame.loading='lazy';
    frame.src='https://www.openstreetmap.org/export/embed.html?bbox=135.076354,48.48792,135.086354,48.49392&layer=mapnik&marker=48.49092,135.081354';
    map.append(frame);
  }
  map.hidden=!map.hidden;
  $('.facade img').hidden=!map.hidden;
  toggle.textContent=map.hidden?'Показать карту':'Показать фасад';
  toggle.setAttribute('aria-expanded',String(!map.hidden));
};
const clock=new Intl.DateTimeFormat('ru-RU',{timeZone:'Asia/Vladivostok',hour:'2-digit',minute:'2-digit'});
function time(){ $('time').textContent=clock.format(new Date()) }
time(); setInterval(time,15000);
})();
