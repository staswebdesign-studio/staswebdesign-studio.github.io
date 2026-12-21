'use strict';
const $ = (s, scope=document) => scope.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let keyboard=false;
document.addEventListener('keydown',()=>keyboard=true,true);
document.addEventListener('pointerdown',()=>keyboard=false,true);
function move(el,from,duration=245,end='none'){
  el.getAnimations().forEach(a=>a.cancel());
  if (!motion.matches && !keyboard) {
    el.animate([from, {transform:end,opacity:1}], {duration,easing:'cubic-bezier(.23,1,.32,1)'});
  }
}
const menu=$('#menu'), burger=$('[data-ares-menu]'), viewer=$('#viewer'), booking=$('#booking');
let origin;
function show(panel,source){
  origin=source;
  panel.showModal();
  panel.scrollTop=0;
  move(panel,{opacity:.25,transform:panel===menu?'translateY(-14px)':'scale(.97)'},260);
}
function dismiss(panel){
  panel.close();
  if(panel===menu)burger.setAttribute('aria-expanded','false');
  origin?.focus({preventScroll:true});
}
burger.onclick=()=>{burger.setAttribute('aria-expanded','true');show(menu,burger)};
for(const panel of [menu,viewer,booking]){
  $('[data-ares-close]',panel).onclick=()=>dismiss(panel);
  panel.oncancel=e=>{e.preventDefault();dismiss(panel)};
  panel.onclick=e=>{
    if(e.target===panel&&panel!==menu) {
      const r=panel.getBoundingClientRect();
      if(panel===viewer||e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss(panel);
    }
  };
}
$$('#menu a').forEach(a=>a.onclick=()=>dismiss(menu));
$$('details').forEach(d=>d.addEventListener('toggle',()=>{
  if(d.open)move($('.lines',d),{opacity:.2,transform:'translateY(-6px)'});
}));
const works=$$('.work'),album=$('.album'),front=$('.front'),light=$('.light-pic');
let index=0, current=0, fromAlbum=false, browsed=false;
const wrap=i=>(i+works.length)%works.length;
const number=i=>String(i+1).padStart(2,'0');
function preload(i){
  for(const delta of [-1,1]) $('img',works[wrap(i+delta)]).loading='eager';
}
function updatePrint(container,i){
  const photo=$('img',container);
  const source=$('img',works[i]);
  photo.src=source.src;
  photo.alt=source.alt;
  $('.caption',container).firstChild.data=works[i].dataset.caption;
}
preload(index);
function flip(delta){
  browsed=true;
  index=wrap(index+delta);
  updatePrint(front,index);
  front.setAttribute('aria-label','Рассмотреть работу «'+works[index].dataset.caption+'»');
  updatePrint($('.back'),wrap(index+1));
  $('.counter b',album).textContent=number(index);
  if(!viewer.open){
    move(front,{transform:'translateX('+delta*12+'%) rotate('+(7+delta*6)+'deg)'},280,'rotate(7deg)');
    move($('.print',$('.back')),{transform:'rotate(-4deg) translateX(-4%)'},260);
  }
  preload(index);
}
function display(i,direction){
  current=wrap(i);
  const photo=$('img',works[current]).cloneNode();
  photo.loading='eager';
  photo.draggable=false;
  light.replaceChildren(photo);
  $('p',viewer).textContent=works[current].dataset.caption;
  $('.counter b',viewer).textContent=number(current);
  if(direction)move(photo,{transform:'translateX('+direction*6+'%)',opacity:.35});
  preload(current);
}
function openWork(i,trigger){
  fromAlbum=trigger===front;
  display(i,0);
  show(viewer,trigger);
}
front.onclick=()=>openWork(index,front);
works.forEach((w,i)=>w.onclick=()=>openWork(i,w));
function browse(el,zone,step){
  $('.prev',el).onclick=()=>step(-1);
  $('.next',el).onclick=()=>step(1);
  el.addEventListener('keydown',e=>{
    if(['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();
      step(e.key==='ArrowRight'?1:-1);
    }
  });
  let start=null, suppress=false;
  zone.addEventListener('pointerdown',e=>{
    if(!e.isPrimary){start=null;return}
    if(e.button!==0)return;
    start={x:e.clientX,y:e.clientY,time:e.timeStamp};suppress=false;
    zone.setPointerCapture(e.pointerId);
  });
  zone.addEventListener('pointercancel',()=>start=null);
  zone.addEventListener('pointerup',e=>{
    if(!start||!e.isPrimary)return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    const distance=Math.abs(dx),elapsed=e.timeStamp-start.time;
    start=null;
    if((distance>32 || (distance>18 && elapsed<140)) && distance>Math.abs(dy)*1.3){
      suppress=true;step(dx<0?1:-1);
    }
  });
  zone.addEventListener('click',e=>{
    if(suppress&&e.detail){e.preventDefault();e.stopImmediatePropagation();suppress=false}
  },true);
}
browse(album,front,flip);
browse(viewer,light,d=>{display(current+d,d);if(fromAlbum)flip(d)});
const select=$('#choice'),picked=$('.picked');
let sample='';
function setMessage(){
  const option=select.selectedOptions[0],price=option.dataset.price;
  $('.choice-field span').textContent=option.textContent;
  $('.cost').textContent=price||'';
  const isCourse=select.value.includes('курс');
  const isProduct=select.value.includes('Крем');
  $('#bookingTitle').textContent=isProduct?'Заказ крема':isCourse?'Запись на курс':'';
  if(!isProduct&&!isCourse)$('#bookingTitle').innerHTML='Запись <em>в студию</em>';
  $('#booking p').textContent=isProduct?'Подтвердим наличие и стоимость в переписке.':isCourse?'Согласуем даты обучения в переписке.':'Подтвердим стоимость и время визита в переписке.';
  const intro=isProduct?'Хочу приобрести':isCourse?'Интересует обучение':'Хочу записаться на услугу';
  const service=select.value?intro+' «'+select.value+'» ('+price+').':sample?'Хочу записаться в студию.':'Помогите, пожалуйста, выбрать услугу.';
  const details=sample?' Мне понравилась работа «'+sample+'» из вашего альбома. Можно сделать похожий дизайн?':'';
  const question=isProduct?' Подскажите, есть ли в наличии?':isCourse?' Когда можно пройти курс?':' Подскажите, когда есть свободное время?';
  const text=encodeURIComponent('Здравствуйте! '+service+details+question);
  $('.chats .primary').href='https://wa.me/79502814816?text='+text;
  $('.chats .secondary').href='https://t.me/your_smart_instructor?text='+text;
}
function clearSample(){
  sample='';picked.hidden=true;setMessage();
}
$('.picked button').onclick=()=>{browsed=false;clearSample();select.focus({preventScroll:true})};
select.onchange=()=>{
  if(select.value && (select.value.includes('без покрытия') || ['Подология','Домашний уход','Обучение мастеров'].includes(select.selectedOptions[0].parentElement.label)))return clearSample();
  setMessage();
};
$$('[data-book]').forEach(button=>button.onclick=()=>{
  let trigger=button;
  select.value=button.dataset.book;
  clearSample();
  if(menu.open){dismiss(menu);trigger=burger}
  const useAlbum=button.hasAttribute('data-ares-cta') && browsed;
  const design=viewer.open ? current : (useAlbum ? index : null);
  if(viewer.open){
    trigger=origin;
    dismiss(viewer);
  }
  if(design!==null){
    sample=works[design].dataset.caption;
    picked.hidden=false;
    $('img',picked).src=$('img',works[design]).src;
    $('span',picked).textContent=sample;
    setMessage();
  }
  show(booking,trigger);
});
// The street map is optional. Until explicitly requested, only the local directions are shown.
$('#showmap').onclick=async function(){
  const btn=this,box=$('#map'),note=$('.map-error');
  const load=(tag,attrs)=>new Promise((ok,fail)=>{
    const el=Object.assign(document.createElement(tag),attrs);
    el.onload=ok;el.onerror=fail;document.head.append(el);
  });
  btn.disabled=true;
  note.textContent='Загружаем карту…';
  let map;
  try{
    if(!window.L) await Promise.all([load('link',{rel:'stylesheet',href:'js/leaflet.css'}),load('script',{src:'js/leaflet.js'})]);
    const center=[43.154461,131.918568];
    box.hidden=false;box.style.visibility='hidden';
    map=L.map(box,{scrollWheelZoom:false,dragging:!matchMedia('(pointer:coarse)').matches,attributionControl:false}).setView(center,17);
    L.control.attribution({prefix:false}).addTo(map);
    const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
      minZoom:14,maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
    });
    await new Promise((resolve,reject)=>{
      const stop=setTimeout(reject,8500);
      let visible=false;
      tiles.on('tileload',()=>visible=true);
      tiles.once('load',()=>{clearTimeout(stop);visible?resolve():reject()});
      tiles.addTo(map);
    });
    L.marker(center,{icon:L.divIcon({html:'<img src="favicon.svg" width="44" height="44" alt="">',iconSize:[44,44]}),title:'Смарт территория'}).addTo(map)
     .bindTooltip('Карбышева, 4 · каб. 107',{permanent:true,direction:'top',offset:[0,-22]});
    const directions=$('#directions');
    box.style.visibility='visible';$('.route').style.visibility='hidden';
    directions.hidden=false;
    directions.onclick=()=>{
      map.remove();
      box.hidden=true;
      directions.hidden=true;
      $('.route').style.visibility='visible';
      note.textContent='';
      btn.disabled=false;
      btn.focus({preventScroll:true});
    };
    directions.focus({preventScroll:true});
  }catch{
    if(map)map.remove();box.hidden=true;
    btn.disabled=false;note.textContent='Карта недоступна. Откройте адрес в 2ГИС.';
  }
};
