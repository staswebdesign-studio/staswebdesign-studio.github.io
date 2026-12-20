'use strict';
const $ = (q,root=document) => root.querySelector(q);
const $$ = (q,root=document) => [...root.querySelectorAll(q)];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const wrap = (n,total) => (n+total)%total;
function swipe(node,go){
  let start;
  node.addEventListener('touchstart',e=>{start=e.touches.length===1 ? e.touches[0] : null},{passive:true});
  node.addEventListener('touchend',e=>{
    if(!start) return;
    const end=e.changedTouches[0], dx=end.clientX-start.clientX,dy=end.clientY-start.clientY;
    if(Math.abs(dx)>55 && Math.abs(dx)>Math.abs(dy)*1.6) go(dx<0 ? 1 : -1);
    start=null;
  },{passive:true});
}
function controls(node,go){
  $('.prev',node).onclick=()=>go(-1);
  $('.next',node).onclick=()=>go(1);
  node.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft' || e.key==='ArrowRight'){
      e.preventDefault();go(e.key==='ArrowRight'?1:-1);
    }
  });
  swipe(node,go);
}
const menu=$('#menu'), burger=$('.burger');
burger.onclick=()=>{
  menu.showModal();menu.scrollTop=0;
  burger.setAttribute('aria-expanded','true');
};
menu.addEventListener('close',()=>burger.setAttribute('aria-expanded','false'));
menu.onclick=e=>{
  if(e.target.closest('a,button') || e.clientY>menu.getBoundingClientRect().bottom) menu.close();
};

const hero=$('.hero'), view=$('.viewName');
const objects=['Nissan Skyline GT-R','Задний фонарь','Колёсный диск','Спойлер'];
let current=0;
// Координаты деталей в полном кадре. Сдвиг ограничен краями фотографии.
const camera=$('.camera'), carImage=$('img',camera);
const focusFrames=[[.50,.50,1],[.674,.37,1.93],[.901,.692,1.8],[.62,.171,2.15]];
function frame(){
 const w=camera.clientWidth,h=camera.clientHeight;
 const [x,y,zoom]=focusFrames[current];
 const factor=Math.max(w/1672,h/941);
 const width=1672*factor,height=941*factor;
 const narrow=matchMedia('(max-width:740px)').matches;
 const shift=(size,total,pos,target)=>Math.max(size-total*zoom,Math.min(0,size*target-total*pos*zoom));
 const dx=current?shift(w,width,x,narrow ? .52 : .66):(w-width)*(narrow ? .7 : 0);
 const dy=current?shift(h,height,y,.48):(h-height)/2;
 carImage.style.width=width+'px';
 carImage.style.height=height+'px';
 carImage.style.transform='translate3d('+dx+'px,'+dy+'px,0) scale('+zoom+')';
}
frame();
new ResizeObserver(frame).observe(camera);
controls(hero,step=>{
  current=wrap(current+step,objects.length);
  hero.dataset.lens=current;
  frame();
  $('.count b').textContent='0'+(current+1);
  $('.count i').style.setProperty('--progress',((current+1)*25)+'%');
  view.textContent='';
  if(current){
    const link=document.createElement('a');
    link.href='#request';
    link.dataset.pick=objects[current];
    link.textContent=objects[current];
    link.setAttribute('aria-label','Запросить подбор. '+objects[current]);
    link.append($('.actions .out').cloneNode(true));
    view.append(link);
  }else view.textContent=objects[0];
  if(!motion.matches) view.animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:360});
});

const categories=$$('#parts details'),search=$('#search');
const normalize=s=>s.trim().toLowerCase().replaceAll('ё','е');
function filter(){
  const needle=normalize(search.value);
  for(const row of categories){
    const all=(normalize(row.dataset.key+' '+$('summary',row).textContent)).includes(needle);
    const items=$$('.choices a',row);
    items.forEach(link=>link.hidden=!all && !normalize(link.textContent).includes(needle));
    row.hidden=items.every(link=>link.hidden);
    row.open=!!needle && !row.hidden;
  }
  $('#empty').hidden=categories.some(row=>!row.hidden);
  $('#custom').dataset.pick=search.value.trim().slice(0,120);
}
search.addEventListener('input',filter);
categories.forEach(row=>row.addEventListener('toggle',()=>{
  if(row.open && !search.value.trim()){
    for(const other of categories) if(other!==row && other.open)other.open=false;
    requestAnimationFrame(()=>{if(row.getBoundingClientRect().top<0)row.scrollIntoView({block:'start'})});
  }
}));

const order=$('#order'),fields=order.elements, msg=$('#message');
const destination=$('#destination');
function clearError(){
 msg.textContent='';
 $$('[aria-invalid]',order).forEach(el=>{el.removeAttribute('aria-invalid');el.removeAttribute('aria-describedby')});
}
function method(){
 destination.hidden=!fields.method[2].checked;
 fields.town.disabled=destination.hidden;
}
order.addEventListener('input',clearError);
order.addEventListener('change',method);
method();
document.addEventListener('click',e=>{
 const link=e.target.closest('[data-pick],[data-work],[data-make]');
 if(!link) return;
 const data=link.dataset;
 if(data.make){
   if(fields.car.value.trim().split(' ')[0].toLowerCase()!==data.make.toLowerCase()){
     fields.car.value=data.make+' ';
     fields.vin.value='';
   }
 }
 if(data.pick!==undefined)fields.part.value=data.pick;
 if(data.work){
   fields.part.value=data.work;
   fields.method[1].checked=true;
   method();
 }
 clearError();
 if(!motion.matches)order.animate([{opacity:.65},{opacity:1}],{duration:500});
});
function invalid(field,message){
 msg.textContent=message;
 field.setAttribute('aria-invalid','true');
 field.setAttribute('aria-describedby','message');
 field.focus();
}
order.addEventListener('submit',e=>{
 e.preventDefault();clearError();
 const get=k=>fields[k].value.trim();
 const part=get('part'),car=get('car'),vin=get('vin'),town=get('town');
 if(!part)return invalid(fields.part,'Напишите, какую запчасть или услугу вы ищете.');
 if(!car && !vin)return invalid(fields.car,'Укажите автомобиль или номер кузова / VIN.');
 if(!destination.hidden && !town)return invalid(fields.town,'Напишите, куда доставить запчасть.');
 const text=['Здравствуйте! Обращаюсь в «Самурай».','Запчасть или услуга: '+part,
 car && 'Автомобиль: '+car,vin && 'VIN или номер кузова: '+vin,
 fields.method.value+(!destination.hidden?', '+town:''),'Подскажите, пожалуйста, стоимость и сроки.'].filter(Boolean).join('\n');
 const url='https://wa.me/79625814646?text='+encodeURIComponent(text);
 const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.click();
});

const jobs=$$('#jobs details'), photo=$('.workimage img'), enlarge=$('.workimage button');
const captions=['Мастер работает с двигателем','Машина на подъёмнике','Под капотом Subaru','Оборудование для промывки'];
jobs.forEach((el,i)=>el.addEventListener('toggle',()=>{
 if(!el.open)return;
 jobs.forEach(other=>{if(other!==el) other.open=false});
 const path=el.dataset.image;
 enlarge.dataset.photo=path;
 photo.src='img/'+path+'.webp';
 photo.alt=captions[i];
 $('.workimage figcaption span').textContent='0'+(i+1)+' / 04';
 if(!motion.matches)photo.animate([{opacity:.3,transform:'scale(1.08)'},{opacity:1,transform:'none'}],{duration:510,easing:'ease-out'});
 requestAnimationFrame(()=>{if(el.getBoundingClientRect().top<0)el.scrollIntoView({block:'start'})});
}));
const viewer=$('#viewer'),large=$('#viewer img');
const images=[...$$('.cars button'),...$$('.doors button')].map(button=>[button.dataset.photo,$('img',button).alt])
  .concat(jobs.map((item,i)=>[item.dataset.image,captions[i]]));
let slide=0;
function showSlide(step){
 slide=wrap(slide+step,images.length);
 const src=i=>'img/'+images[wrap(i,images.length)][0]+'.webp';
 large.src=src(slide);large.alt=images[slide][1];
 $('#viewer .controls span').textContent=large.alt;
 for(const i of [slide-1,slide+1])new Image().src=src(i);
 if(!motion.matches)large.animate([{opacity:0},{opacity:1}],{duration:260});
}
$$('[data-photo]').forEach(button=>button.onclick=()=>{
 slide=images.findIndex(i=>i[0]===button.dataset.photo);
 showSlide(0);viewer.showModal();
});
controls(viewer,showSlide);
viewer.onclick=e=>{if(e.target===viewer||e.target.closest('.close'))viewer.close()};
const reviews=$$('.say figure');
let review=0;
controls($('.quotes'),delta=>{
 review=wrap(review+delta,reviews.length);
 reviews.forEach((el,i)=>el.hidden=i!==review);
});
const map=$('#map'), mapButton=$('#mapButton');
mapButton.onclick=()=>{
 if(!map.firstChild){
   const frame=document.createElement('iframe');
   frame.title='Самурай на карте Южно-Сахалинска';
   frame.src='https://www.openstreetmap.org/export/embed.html?bbox=142.701025%2C46.89949%2C142.725025%2C46.91589&layer=mapnik&marker=46.90769%2C142.713025';
   frame.referrerPolicy='no-referrer';
   map.append(frame);
 }
 map.hidden=!map.hidden;
 mapButton.setAttribute('aria-expanded',String(!map.hidden));
 mapButton.firstChild.textContent=map.hidden?'Показать на карте ':'Скрыть карту ';
};
if(!motion.matches && 'IntersectionObserver' in window){
 const reveal=new IntersectionObserver(entries=>entries.forEach(entry=>{
   if(entry.isIntersecting){
     reveal.unobserve(entry.target);
     if(entry.boundingClientRect.top>0 && !motion.matches)
       entry.target.animate([{opacity:.25,transform:'translateY(30px)'},{opacity:1,transform:'none'}],{duration:620,easing:'cubic-bezier(.22,.75,.22,1)'});
   }
 }),{threshold:.08});
 $$('.block h2,.machine h2,.illustration,.cars figure,.workimage,.doors,.quotes').forEach(el=>reveal.observe(el));
}
