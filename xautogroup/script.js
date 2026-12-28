'use strict';
const $ = (s,root=document)=> root.querySelector(s);
const $$ = (s,root=document)=> [...root.querySelectorAll(s)];
const ic = name => `<svg class="ic" aria-hidden="true"><use href="#`+name+`"/></svg>`;
const num = n=> Number(n).toLocaleString('ru-RU');
const price = c => (c.fromPrice?'от ':'')+num(c.price)+' ₽';
const photo = (c,j=0)=>`img/`+c.id+'-'+j+'.webp';
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let scroll,globe,market=0;
const countries=[
 ['jp','Nissan GT-R','Японии','Найдём машину на японском аукционе. До ставки разберём с вами оценку, пробег и замечания в аукционном листе.',139.7,35.68],
 ['kr','Kia K5','Кореи','Уточните год выпуска, пробег и нужные опции. Подберём варианты на корейском рынке и посчитаем доставку до вашего города.',127,37.56],
 ['cn','Zeekr 001','Китая','Подберём кроссовер, электромобиль или другую модель из Китая. Можно заказать новую машину с завода или автомобиль с пробегом.',121.5,31.2]
];
const lands=$$('.land'),play=$('#play'),stage=$('.show');
const time=(ms)=>reduce.matches?0:ms;
let paused=reduce.matches,autoTimer,inHero=true,fade,entry=0;
function autoPlay(){
 clearTimeout(autoTimer);
 play.classList.toggle('paused',paused);
 play.setAttribute('aria-label',paused?'Включить смену автомобилей':'Остановить смену автомобилей');
 if(!paused&&inHero&&!document.hidden&&!$('dialog[open]'))
  autoTimer=setTimeout(()=>changeMarket(market+1),7400);
}
async function changeMarket(index){
 const next=(index+3)%3;
 if(next===market){autoPlay();return}
 const token=++entry;
 const [,model,where,info]=countries[next];
 market=next;
 clearTimeout(autoTimer);
 const cam=$('.camera'),image=lands[next];
 fade?.cancel();
 // Keep the current picture fully visible until its replacement is ready.
 try{await image.decode()}catch{
  if(token!==entry)return;
  const source=$('source',image.parentNode);
  if(source&&!image.naturalWidth){
   source.remove();
   try{await image.decode()}catch{}
  }
 }
 if(token!==entry)return;
 if(!image.naturalWidth){
  market=lands.findIndex(im=>im.getAttribute('aria-hidden')!=='true');
  autoPlay();return;
 }
 const dim={opacity:.23},lit={opacity:1};
 if(!reduce.matches){
  fade=cam.animate([lit,dim],{duration:185,easing:'ease-in',fill:'forwards'});
  try{await fade.finished}catch{return}
  if(token!==entry)return;
  fade.cancel();
 }
 lands.forEach((im,i)=>im.setAttribute('aria-hidden',i!==next));
 if(!reduce.matches)fade=cam.animate([dim,lit],{duration:260,easing:'ease-out'});
 $$('[data-market]').forEach(el=>el.setAttribute('aria-pressed',Number(el.dataset.market)===next));
 $('.meter b').textContent='0'+(next+1);
 $('.meter').style.setProperty('--amount',(next+1)/3*100+'%');
 const caption=$('.model strong');
 caption.textContent=model;
 $('.route').textContent=info;
 $('.geo .pill').innerHTML='Расчёт из '+where+' '+ic('out');
 if(!reduce.matches)for(const el of [caption,$('.route')])el.animate([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:550,easing:'ease-out'});
 moveRoute(next);
 autoPlay();
}
play.onclick=()=>{paused=!paused;autoPlay()};
new IntersectionObserver(([e])=>{inHero=e.isIntersecting&&e.intersectionRatio>.52;autoPlay()},{threshold:[0,.52,.85]}).observe(stage);
document.addEventListener('visibilitychange',autoPlay);
reduce.addEventListener('change',()=>{paused=reduce.matches;autoPlay()});
const loader=$('#loader');
const loading=Date.now();
Promise.race([Promise.all([lands[0].decode().catch(()=>{}),document.fonts.ready]),new Promise(done=>setTimeout(done,2200))]).then(()=>{
 setTimeout(()=>{
  loader.classList.add('finished');document.body.classList.add('entered');
  setTimeout(()=>loader.remove(),time(560));autoPlay();
 },Math.max(0,time(1310)-(Date.now()-loading)));
});
let lastScroll=window.scrollY;
const topBar=$('.top');
function direction(){
 const y=Math.max(0,window.scrollY);
 if(Math.abs(y-lastScroll)<3&&y>6)return;
 topBar.classList.toggle('backed',y>28);
 topBar.classList.toggle('away',y>65&&y>lastScroll);
 lastScroll=y;
}
window.addEventListener('scroll',direction,{passive:true});
direction();

function swipe(el,call){
 let start;
 el.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
 el.addEventListener('touchend',e=>{
  if(!start)return;
  const end=e.changedTouches[0],x=end.clientX-start.clientX,y=end.clientY-start.clientY;
  if(Math.abs(x)>45 && Math.abs(x)>1.6*Math.abs(y))call(x<0?1:-1);
  start=null;
 },{passive:true});
}
$$('[data-market]').forEach(el=>el.onclick=()=>changeMarket(+el.dataset.market));
$$('[data-dir]').forEach(el=>el.onclick=()=>changeMarket(market+Number(el.dataset.dir)));
swipe($('.show'),dir=>changeMarket(market+dir));
const panel=$('#panel'),vehicle=$('#vehicle'),versus=$('#versus'),request=$('#request');
function hideBox(box,done){
 if(!box.open||box.classList.contains('closing'))return;
 hideChoices();
 box.classList.add('closing');
 setTimeout(()=>{
  box.close();box.classList.remove('closing');
  if(done)done();
 },time(215));
}
function openBox(dialog){
 const current=$('dialog[open]');
 if(current&&current!==dialog){hideBox(current,()=>openBox(dialog));return}
 clearTimeout(autoTimer);
 scroll?.stop();dialog.showModal();dialog.scrollTop=0;
}
$$('dialog').forEach(dialog=>{
 $('.close',dialog).onclick=()=>hideBox(dialog);
 dialog.addEventListener('cancel',e=>{e.preventDefault();if(choices)hideChoices();else hideBox(dialog)});
 dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)hideBox(dialog);
 });
 dialog.addEventListener('close',()=>{
  if(dialog===panel)$('.menu').setAttribute('aria-expanded','false');
  if(!$('dialog[open]')){scroll?.start();autoPlay()}
 });
});
$('.menu').onclick=()=>{$('.menu').setAttribute('aria-expanded','true');openBox(panel)};
$$('a',panel).forEach(a=>a.onclick=e=>{
 if(!a.hash){hideBox(panel);return}
 e.preventDefault();e.stopPropagation();
 hideBox(panel,()=>{
  scroll?.start();const node=$(a.hash);node.tabIndex=-1;node.focus({preventScroll:true});
  if(scroll)scroll.scrollTo(node);else node.scrollIntoView();
 });
});
function refresh(){requestAnimationFrame(()=>{scroll?.resize();window.ScrollTrigger?.refresh()})}
function unfold(el,opened){
 const content=$('.inside',el);
 const initial=el.getBoundingClientRect().height;
 el.getAnimations().forEach(a=>a.cancel());
 el.open=true;el.dataset.expanded=String(opened);
 const target=$('summary',el).offsetHeight+parseFloat(getComputedStyle(el).borderTopWidth)+parseFloat(getComputedStyle(el).borderBottomWidth)+(opened?content.offsetHeight:0);
 const animation=el.animate([{height:initial+'px'},{height:target+'px'}],{duration:time(410),easing:'cubic-bezier(.2,.76,.22,1)'});
 content.animate([{opacity:opened?0:1,transform:opened?'translateY(-7px)':'none'},{opacity:opened?1:0,transform:opened?'none':'translateY(-7px)'}],{duration:time(310)});
 animation.onfinish=()=>{el.open=opened;refresh()};
}
$$('main details').forEach(el=>{
 const summary=$('summary',el);
 const inner=document.createElement('div');inner.className='inside';
 while(summary.nextSibling)inner.append(summary.nextSibling);
 el.append(inner);
 summary.onclick=e=>{
  e.preventDefault();
  const opening=el.dataset.expanded!=='true';
  if(el.closest('.answers')&&opening)$$('.answers [data-expanded="true"]').forEach(other=>unfold(other,false));
  unfold(el,opening);
 };
});
function moreState(button,count,total,step,label){
 const full=count>=total;
 button.hidden=total<=step;
 button.firstChild.nodeValue=(full?'Свернуть':label)+' ';
 button.classList.toggle('fold',full);
 button.setAttribute('aria-expanded',String(count>step));
}
function collapseList(button,removeRows){
 // Keep the control in place even when many screens disappear above it.
 const top=button.getBoundingClientRect().top;
 removeRows();
 const y=window.scrollY+button.getBoundingClientRect().top-top;
 if(scroll){scroll.resize();scroll.scrollTo(y,{immediate:true})}
 else window.scrollTo({top:y,behavior:'instant'});
 button.focus({preventScroll:true});
 refresh();
}
const reviews=$$('.quotes figure'),moreReviews=$('#moreReviews');
let reviewCount=3;
function showReviews(){
 reviews.forEach((el,i)=>el.hidden=i>=reviewCount);
 moreState(moreReviews,reviewCount,reviews.length,3,'Ещё отзывы');
 refresh();
}
moreReviews.onclick=()=>{
 if(reviewCount>=reviews.length){
  collapseList(moreReviews,()=>{reviewCount=3;showReviews()});
 }else{
  const first=reviews[reviewCount];
  reviewCount+=3;showReviews();
  $('a',first)?.focus({preventScroll:true});
 }
};
showReviews();

const order=[7,20,1,16,22,11,9,18,6,14,2,17,5,13,21,4,10,19,0,8,24,3,12,23,15];
const query=$('#query'),type=$('#bodytype'),limit=$('#limit'),year=$('#year'),sort=$('#sort'),grid=$('.cards');
const group=[],norm=str=>str.toLowerCase().replace(/[\s().-]/g,'');
const pageSize=6,more=$('#more');
let found=[],pendingPage;
const names={'бмв':'bmw','ауди':'audi','киа':'kia','фольксваген':'volkswagen','фольцваген':'volkswagen','тойота':'toyota','тойота тундра':'toyota tundra','ниссан':'nissan','хонда':'honda','мерседес':'mercedes','джип':'jeep','форд':'ford','митсубиси':'mitsubishi','додж':'dodge'};
function preparePage(offset){
 if(offset>=found.length)return null;
 const batch=document.createElement('div');
 batch.innerHTML=found.slice(offset,offset+pageSize).map(c=>
  `<article class="auto">
   <button class="vehicle" data-open="`+c.id+`">
   <span class="photo"><img decoding="async" fetchpriority="low" src="`+photo(c)+`" alt="`+c.name+`" width="800" height="550"></span>
   <strong>`+c.name+`</strong><span class="meta">`+c.year+' · '+num(c.km)+' км · '+c.gear+`</span>
   </button>
   <button class="round cmp" data-compare="`+c.id+`" aria-pressed="false" aria-label="Сравнить `+c.name+' '+c.year+`">`+ic('compare')+'<span>Сравнить</span>'+`</button>
   <div class="cardfoot"><b>`+price(c)+`</b><button data-open="`+c.id+`">Подробнее `+ic('out')+`</button></div>
   </article>`).join('');
 // Decode only the next batch, then move those same elements into the grid.
 const ready=Promise.all($$('img',batch).map(img=>img.decode().catch(()=>{})));
 return {batch,ready};
}
function nextPage(){
 const count=grid.childElementCount;
 moreState(more,count,found.length,pageSize,'Показать ещё');
 more.removeAttribute('aria-busy');
 pendingPage=preparePage(count);
 refresh();
}
function appendPage(page){
 const added=[...page.batch.children];
 syncCompareButtons(page.batch);
 grid.append(...added);
 if(!reduce.matches)added.forEach((el,i)=>el.animate(
  [{opacity:0,transform:'translateY(28px)'},{opacity:1,transform:'translateY(0)'}],
  {duration:520,delay:i*55,easing:'cubic-bezier(.2,.72,.25,1)',fill:'backwards'}));
 nextPage();
}
function render(){
 const text=query.value.trim().toLowerCase().replace(/^[а-яё]+/,m=>names[m]||m);
 found=order.map(id=>cars[id]).filter(c=>
  norm(c.name+c.year+c.trim).includes(norm(text))&&(!type.value||c.type===type.value)
  &&(!limit.value||c.price<=Number(limit.value))&&(!year.value||c.year==year.value));
 if(sort.value)found.sort((a,b)=>sort.value==='year'?b.year-a.year:(a.price-b.price)*Number(sort.value));
 $('#count').textContent='Найдено '+found.length+' из '+cars.length;
 $('.none').hidden=!!found.length;
 $('.reset').hidden=![query,type,limit,year,sort].some(el=>el.value);
 grid.replaceChildren();
 if(found.length)appendPage(preparePage(0));
 else nextPage();
 syncSelects();
}
[query,type,limit,year,sort].forEach(control=>control.addEventListener('input',render));
$('.reset').onclick=()=>{[query,type,limit,year,sort].forEach(el=>el.value='');render()};
more.onclick=async()=>{
 if(more.hasAttribute('aria-busy'))return;
 const page=pendingPage;
 if(!page){
  collapseList(more,()=>{
   while(grid.childElementCount>pageSize)grid.lastElementChild.remove();
   nextPage();
  });
  return;
 }
 more.setAttribute('aria-busy','true');
 await Promise.race([page.ready,new Promise(done=>setTimeout(done,700))]);
 if(page!==pendingPage)return;
 const first=$('.vehicle',page.batch);
 appendPage(page);
 first.focus({preventScroll:true});
};
const params=c=>[['Год выпуска',c.year],['Комплектация',c.trim],['Пробег',num(c.km)+' км'],['Двигатель',c.motor],['Коробка',c.gear],['Привод',c.drive]];
const key='xauto.compare.v2';
try{const saved=JSON.parse(localStorage.getItem(key)||'[]');group.push(...new Set(saved.filter(id=>Number.isInteger(id)&&cars[id])))}catch{}
function syncCompareButtons(root){
 $$('.cmp',root).forEach(btn=>{
  const yes=group.includes(+btn.dataset.compare),c=cars[+btn.dataset.compare];
  btn.setAttribute('aria-pressed',yes);
  $('span',btn).textContent=yes?'Убрать':'Сравнить';
  btn.title=yes?'Убрать из сравнения':'Добавить к сравнению';
  btn.setAttribute('aria-label',btn.title+' '+c.name+' '+c.year);
 });
}
function updateCompare(){
 try{localStorage.setItem(key,JSON.stringify(group))}catch{}
 syncCompareButtons(grid);
 $('.tray').hidden=!group.length;
 $('#openCmp').innerHTML=ic('compare')+'К сравнению <b>'+group.length+'</b>';
 if(group.length&&!reduce.matches)$('#openCmp b').animate([{transform:'scale(.8)'},{transform:'scale(1.15)'},{transform:'scale(1)'}],{duration:350});
}
function toggleCar(id){
 const pos=group.indexOf(id);
 if(pos>=0)group.splice(pos,1);
 else group.push(id);
 updateCompare();
}
function clearGroup(){group.length=0;updateCompare();if(versus.open)hideBox(versus)}
$('#clear').onclick=$('#cmpReset').onclick=clearGroup;
const table=$('#comparison');
const selected=()=>group.map(id=>cars[id]);
const prevCol=$('#versus .prev'),nextCol=$('#versus .next');
function tableState(){
 prevCol.disabled=table.scrollLeft<=2;
 nextCol.disabled=table.scrollLeft+table.clientWidth>=table.scrollWidth-3;
}
function compare(){
 const list=selected(),old=table.scrollLeft;
 if(!list.length){hideBox(versus);return}
 const different=$('#different');
 if(list.length<2)different.checked=false;
 different.disabled=list.length<2;
 $('#cmpTitle').textContent='Сравнение · '+list.length;
 const cols=list.map(c=>[['Кузов',c.type],...params(c)]);
 const header=list.map(c=>'<th scope="col"><button class="remove" data-remove="'+c.id+'" aria-label="Убрать из сравнения '+c.name+'">'+ic('cross')+'</button><img src="'+photo(c)+'" alt=""><strong>'+c.name+'</strong><b>'+price(c)+'</b></th>').join('');
 table.innerHTML='<table><thead><tr><th scope="col">Прайс на<br>06.02.2026</th>'+header+'</tr></thead><tbody>'+
 cols[0].map(([title,v],i)=>{
  const same=cols.every(col=>col[i][1]===v);
  if(same&&different.checked)return '';
  return '<tr><th scope="row">'+title+'</th>'+cols.map(col=>'<td>'+col[i][1]+'</td>').join('')+'</tr>';
 }).join('')+'</tbody></table>';
 if(!versus.open){openBox(versus);table.scrollTop=0}
 table.scrollLeft=old;
 tableState();
}
table.onclick=e=>{
 const b=e.target.closest('[data-remove]');
 if(!b)return;
 toggleCar(+b.dataset.remove);compare();
};
table.onscroll=tableState;
new ResizeObserver(tableState).observe(table);
$('#different').onchange=compare;
for(const [btn,dir] of [[prevCol,-1],[nextCol,1]])btn.onclick=()=>table.scrollBy({left:dir*$('thead th:nth-child(2)',table).offsetWidth,behavior:reduce.matches?'instant':'smooth'});
$('#addMore').onclick=()=>hideBox(versus,()=>{scroll?.start();if(scroll)scroll.scrollTo('#cars');else $('#cars').scrollIntoView()});
$('#calcPair').onclick=()=>carRequest(selected());
$('#openCmp').onclick=()=>{table.scrollLeft=0;compare()};
const preloaded=new Map();
function warm(src){
 if(!preloaded.has(src)){
  const img=new Image();img.decoding='async';img.src=src;
  preloaded.set(src,img.decode().catch(()=>{}));
 }
 return preloaded.get(src);
}
function warmAlbum(id){for(let i=0;i<4;i++)warm(photo(cars[id],i))}
grid.addEventListener('pointerover',e=>{const b=e.target.closest('[data-open]');if(b)warmAlbum(+b.dataset.open)});
grid.addEventListener('touchstart',e=>{const b=e.target.closest('[data-open]');if(b)warmAlbum(+b.dataset.open)},{passive:true});

let stepPhoto;
function details(c){
 warmAlbum(c.id);
 vehicle.classList.remove('zoom');
 const thumbs=[0,1,2,3].map(i=>'<button aria-label="Фото '+(i+1)+'"><img src="'+photo(c,i)+'" alt=""></button>').join('');
 $('#detail').innerHTML=`<div class="album"><div class="stage"><img alt="`+c.name+`" tabindex="0" role="button" aria-label="Увеличить фото">
 <button class="round prev" aria-label="Предыдущее фото">`+ic('arr')+`</button><button class="round next" aria-label="Следующее фото">`+ic('arr')+`</button></div>
 <div class="thumbs">`+thumbs+`</div></div>
 <div class="spec"><h3 id="carname">`+c.name+`</h3><p>`+c.type+(c.id<17?' из Китая':'')+` · Под заказ</p>
 <div class="facts">`+params(c).map(([n,v])=>'<div><span>'+n+'</span><b>'+v+'</b></div>').join('')+`</div>
 <strong>`+price(c)+`</strong><p>Ориентир на 6 февраля 2026 года. Проверим текущую стоимость с доставкой до вашего города.</p>
 <button class="pill red" id="calcCar">Рассчитать с доставкой `+ic('out')+`</button>
 <button class="link" id="fromDetail">`+(group.includes(c.id)?'Убрать из сравнения':'Добавить к сравнению')+`</button></div>`;
 let active=0;
 const main=$('.stage img');
 stepPhoto=dir=>{
  active=(active+dir+4)%4;
  const src=photo(c,active),i=active;
  const swap=()=>{
   if(active!==i)return;
   main.src=src;main.alt=c.name+', фото '+(i+1);
   if(!reduce.matches)main.animate([{opacity:.6},{opacity:1}],{duration:320});
  };
  if(!main.hasAttribute('src'))swap();else warm(src).then(swap);
  $$('.thumbs button').forEach((el,i)=>el.setAttribute('aria-current',i===active));
 };
 stepPhoto(0);
 $('.stage .prev').onclick=()=>stepPhoto(-1);$('.stage .next').onclick=()=>stepPhoto(1);
 $$('.thumbs button').forEach((el,i)=>el.onclick=()=>stepPhoto(i-active));
 main.onclick=()=>{const big=vehicle.classList.toggle('zoom');main.setAttribute('aria-label',big?'Уменьшить фото':'Увеличить фото');vehicle.scrollTop=0};
 main.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();main.click()}};
 swipe($('.stage'),stepPhoto);
 $('#calcCar').onclick=()=>carRequest([c]);
 $('#fromDetail').onclick=()=>{toggleCar(c.id);hideBox(vehicle)};
 openBox(vehicle);
}
vehicle.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){stepPhoto(e.key==='ArrowRight'?1:-1);e.preventDefault()}};
grid.onclick=e=>{
 const b=e.target.closest('button');
 if(b?.hasAttribute('data-open'))details(cars[+b.dataset.open]);
 if(b?.hasAttribute('data-compare'))toggleCar(+b.dataset.compare);
};
const form=$('#order'),fields=form.elements;
let swapIllustration;
function illustrate(){
 const idx=fields.market.selectedIndex-1;
 $('.req-art span').textContent=idx<0?'X Auto Group':fields.market.value;
 const photo=$('.req-car'),next=lands[idx<0?market:idx].src;
 clearTimeout(swapIllustration);
 if(!request.open||reduce.matches){photo.src=next;photo.style.opacity=1;return}
 photo.style.opacity=0;
 swapIllustration=setTimeout(()=>{photo.src=next;photo.style.opacity=1},260);
}
function ask(model='',origin=0,notes='',money=''){
 fields.model.value=model;fields.market.selectedIndex=origin;
 fields.options.value=notes;if(money)fields.money.value=num(money);
 syncSelects();illustrate();openBox(request);
}
function carRequest(list){
 const models=list.map(c=>c.name+' '+c.year);
 const brief=list.length>3;
 ask(models.join(' или '),list.every(c=>c.id<17)?3:0,brief?'Сравните, пожалуйста, стоимость выбранных вариантов.':list.map(c=>c.name+' '+c.year+', '+c.trim+', '+c.motor+', '+c.drive.toLowerCase()+' привод.').join('\n'));
}
$$('[data-ask]').forEach(b=>b.onclick=()=>{
 if(b.dataset.ask==='market')ask('',market+1);
 else if(b.dataset.ask==='search')ask(query.value,0,[type.value,year.value].filter(Boolean).join(' '),limit.value);
 else ask();
});
$$('[data-like]').forEach(b=>b.onclick=()=>ask(b.dataset.like,0,'Ищу похожий автомобиль.'));
function draft(){
 return ['Здравствуйте! Рассчитайте, пожалуйста, стоимость с доставкой. Город получения: '+fields.city.value.trim()+'.',
 fields.model.value.trim()?'Интересует '+fields.model.value.trim()+'.':'Подберите, пожалуйста, варианты.',
 fields.market.selectedIndex?'Страна покупки: '+fields.market.value+'.':'',
 fields.money.value?'Бюджет до '+fields.money.value+' ₽.':'',
 fields.options.value.trim(),'Включите в расчёт выкуп, перевозку, оформление и комиссию. Какие сейчас сроки?'].filter(Boolean).join('\n');
}
fields.money.addEventListener('input',()=>{
 const raw=fields.money.value.replace(/\D/g,'').slice(0,9);
 fields.money.value=+raw?num(raw):'';
});
fields.market.onchange=illustrate;
form.onsubmit=e=>{
 e.preventDefault();hideChoices();
 const url=e.submitter?.value==='wa'?'https://wa.me/79242063771?text=':'https://t.me/XAutoGroup27khv?text=';
 window.open(url+encodeURIComponent(draft()),'_blank','noopener,noreferrer');
};
let choices=null,curr=-1;
function hideChoices(){
 if(!choices)return;
 const {control,pop}=choices;
 control.setAttribute('aria-expanded','false');control.removeAttribute('aria-activedescendant');control.removeAttribute('aria-controls');
 pop.removeAttribute('id');choices=null;
 if(reduce.matches)pop.remove();
 else{pop.style.pointerEvents='none';const outro=pop.animate([{opacity:1},{opacity:0,translate:'0 -4px'}],{duration:145});outro.onfinish=()=>pop.remove()}
}
function placeChoices(){
 if(!choices)return;
 const {control,pop}=choices,dialog=control.closest('dialog');
 const r=control.getBoundingClientRect(),base=dialog?.getBoundingClientRect()||{left:0,top:0};
 const edge=window.visualViewport?.height||innerHeight;
 const offset=window.visualViewport?.offsetTop||0;
 const room=edge+offset-r.bottom-12,above=r.top-offset-12;
 const up=room<140&&above>room;
 const width=Math.min(innerWidth-24,Math.max(r.width,199));
 Object.assign(pop.style,{position:'fixed',left:Math.max(12,Math.min(r.left,innerWidth-width-12))+'px',width:width+'px',maxHeight:Math.max(64,Math.min(235,up?above:room))+'px'});
 pop.style.top=(up?r.top-pop.offsetHeight-5:r.bottom+5)+'px';
}
function showChoices(control,rows,choose,selected=''){
 if(choices?.control===control){choices.pop.remove();choices=null}
 hideChoices();if(!rows.length){control.setAttribute('aria-expanded','false');control.removeAttribute('aria-controls');return}
 const pop=document.createElement('div');
 pop.className='options';pop.id='options';pop.setAttribute('role','listbox');pop.setAttribute('data-lenis-prevent','');
 const items=rows.map((name,i)=>{
  const li=document.createElement('button');li.type='button';li.tabIndex=-1;li.textContent=name;li.id='op'+i;
  li.setAttribute('role','option');li.setAttribute('aria-selected',name===selected);
  li.onpointerdown=e=>{if(e.pointerType==='mouse')e.preventDefault()};
  li.onclick=()=>{hideChoices();choose(name,i)};
  pop.appendChild(li);return li;
 });
 choices={control,pop,items};curr=-1;
 control.setAttribute('aria-expanded','true');control.setAttribute('aria-controls','options');
 if(pop.showPopover)pop.setAttribute('popover','manual');
 (control.closest('dialog')||document.body).append(pop);
 if(pop.showPopover)pop.showPopover();
 placeChoices();
}
function combobox(control,open){
 control.setAttribute('role','combobox');control.setAttribute('aria-expanded','false');control.setAttribute('aria-haspopup','listbox');
 control.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&choices){e.preventDefault();e.stopPropagation();hideChoices();return}
  if(e.key==='Tab'){hideChoices();return}
  if(e.key==='Enter'&&choices?.control===control&&curr>=0){e.preventDefault();choices.items[curr].click();return}
  if(!['ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();
  if(choices?.control!==control)open();
  if(!choices)return;
  const items=choices.items;
  curr=(curr+(e.key==='ArrowUp'?(curr===-1?0:-1):1)+items.length)%items.length;
  items.forEach((b,i)=>b.classList.toggle('active',i===curr));
  items[curr].scrollIntoView({block:'nearest'});control.setAttribute('aria-activedescendant',items[curr].id);
 });
}
document.addEventListener('pointerdown',e=>{if(choices&&!choices.pop.contains(e.target)&&!choices.control.contains(e.target))hideChoices()},true);
window.addEventListener('resize',placeChoices);
visualViewport?.addEventListener('resize',placeChoices);
window.addEventListener('scroll',()=>{if(choices&&!choices.control.closest('dialog'))hideChoices()},{passive:true});
const selects=new Map();
function syncSelects(){for(const [el,btn] of selects)btn.textContent=el.selectedOptions[0]?.textContent||''}
$$('select').forEach(el=>{
 const b=document.createElement('button');b.type='button';b.className='picker';
 b.setAttribute('aria-label',el.getAttribute('aria-label')||'Страна покупки');
 el.hidden=true;el.after(b);selects.set(el,b);
 function open(){
  const rows=[...el.options].map(o=>o.text);
  showChoices(b,rows,(_,i)=>{el.selectedIndex=i;syncSelects();for(const type of ['input','change'])el.dispatchEvent(new Event(type,{bubbles:true}));b.focus({preventScroll:true})},rows[el.selectedIndex]);
 }
 combobox(b,open);b.onclick=()=>choices?.control===b?hideChoices():open();
 el.addEventListener('change',syncSelects);
});
syncSelects();
const catalogNames=[...new Set(cars.map(c=>c.name))].sort();
const models=[...new Set([...catalogNames,'Toyota Sienta','Honda N-Box','Suzuki Jimny','Mazda 3','Nissan GT-R','Kia K5','Zeekr 001','Toyota Camry','Toyota Land Cruiser','Hyundai Tucson','Subaru Forester','Lexus RX','Haval H6','Geely Monjaro','Chery Tiggo 8','Suzuki Swift'])].sort();
const cities=('Хабаровск|Владивосток|Комсомольск-на-Амуре|Москва|Санкт-Петербург|Благовещенск|Биробиджан|Уссурийск|Находка|Новосибирск|Иркутск|Екатеринбург|Якутск|Южно-Сахалинск|Магадан|Петропавловск-Камчатский|Арсеньев|Артём|Советская Гавань|Чита|Улан-Удэ|Красноярск|Тюмень|Краснодар|Омск|Томск|Барнаул|Казань|Челябинск|Ростов-на-Дону|Калининград|Воронеж|Сочи|Самара|Пермь|Уфа|Волгоград|Сургут|Нижний Новгород|Ижевск|Кемерово|Белгород|Тула|Владимир|Курск|Саратов|Тверь').split('|');
const budgets=[600,800,1000,1200,1500,1800,2000,2200,2500,3000,3500,4000,4500,5000,6000,7000,8000,10000].map(n=>num(n*1000));
for(const [el,rows] of [[query,catalogNames],[fields.model,models],[fields.money,budgets],[fields.city,cities]]){
 const isMoney=el===fields.money;
 function open(){
  let search=norm(el.value.trim().replace(/^[а-яё]+/i,m=>el===fields.city?m:names[m.toLowerCase()]||m));
  let found=rows.filter(t=>isMoney?norm(t).startsWith(search):norm(t).includes(search));
  if(isMoney&&!found.length&&search.length<6&&+search)found=['000','0000','00000','000000'].map(s=>+(search+s)).filter(n=>n>=100000&&n<=99999999).map(num);
  showChoices(el,found.map(s=>s+(isMoney?' ₽':'')),(_,i)=>{
   el.value=found[i];if(el===query){render()}
   el.blur();
  });
 }
 combobox(el,open);
 el.setAttribute('aria-autocomplete','list');
 el.addEventListener('input',open);el.addEventListener('click',()=>{if(choices?.control!==el)open()});
 el.addEventListener('focus',open);
}
render();
updateCompare();

// Координаты на сфере с центром обзора в районе Японского моря.
const rad=Math.PI/180,eye=1.74,mid=40*rad,focus=130.2;
function xyz(lon,lat,r=1){
 const lambda=(lon-focus)*rad,phi=lat*rad;
 const a=Math.cos(phi)*Math.cos(lambda), b=Math.sin(phi);
 return [Math.cos(phi)*Math.sin(lambda)*r,(b*Math.cos(mid)-a*Math.sin(mid))*r,(b*Math.sin(mid)+a*Math.cos(mid))*r];
}
const land=[];
coast.forEach((spans,k)=>{
 const lat=10+k*.54,step=.54/Math.cos(lat*rad);
 for(let lon=80;lon<180;lon+=step)if(spans.some(([l,r])=>l<=lon&&lon<=r))land.push(xyz(lon,lat));
});
const office=xyz(135.078185,48.468596,1.002);
const surface=$('.globe'),origins=countries.map(c=>[c[4],c[5]]);
const routeCenter={lon:origins[0][0],lat:origins[0][1],bend:1};
const from=document.createElement('span'),to=document.createElement('span');
surface.append(from,to);from.className='origin';to.className='destination';to.textContent='Хабаровск';
const pointer={x:-300,y:-300,strength:0};
const reveal={amount:0};
const pixel=land.map(project);
const rank=pixel.map(([x,y],i)=>Math.min(.79,Math.max(0,(x+y)/3100+.14*((i*61)%97)/97)));
let points=[],frame=0;
function refreshCurve(){
 const start=xyz(routeCenter.lon,routeCenter.lat,1.002);
 points=Array.from({length:65},(_,i)=>{
  const f=i/64,p=start.map((x,j)=>x*(1-f)+office[j]*f),high=.06*Math.sin(Math.PI*f);
  p[0]+=high*routeCenter.bend;p[2]+=high*1.9;
  return p;
 });
 for(const [el,p] of [[from,start],[to,office]]){
  const [x,y]=project(p);el.style.left=x/11+'%';el.style.top=y/11+'%';
 }
 drawMap();
}
function project([x,y,z]){
 const scale=550/(Math.tan(20*rad)*(eye-z));return [550+x*scale,550-y*scale]
}
function drawMap(){
 globe?.seek(++frame);
 if($('#earth').style.visibility==='visible')return;
 const ctx=$('#paper').getContext('2d');
 ctx.clearRect(0,0,1100,1100);ctx.fillStyle='#bab6bc';
 for(const [x,y] of pixel)ctx.fillRect(x-2,y-2,4,4);
 ctx.beginPath();ctx.strokeStyle='#ff3426';ctx.lineWidth=5;
 points.map(project).forEach(([x,y])=>ctx.lineTo(x,y));ctx.stroke();
 [0,64].forEach(i=>{
  const [x,y]=project(points[i]);ctx.fillStyle=i?'#ff3225':'white';
  ctx.beginPath();ctx.arc(x,y,12,0,7);ctx.fill();
 });
}
function moveRoute(n){
 const [lon,lat]=origins[n],bend=n===0?1:-1;
 from.textContent=['Япония','Корея','Китай'][n];
 if(!window.gsap||reduce.matches||!surface.hasAttribute('data-ready')){
  Object.assign(routeCenter,{lon,lat,bend});refreshCurve();return;
 }
 gsap.to(routeCenter,{lon,lat,bend,duration:1.12,ease:'power2.inOut',overwrite:true,onUpdate:refreshCurve});
}
moveRoute(0);
function build({THREE:T,scene,camera}){
 camera.position.z=eye;
 const pos=new T.Float32BufferAttribute(land.flat(),3);
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',pos);
 geometry.setAttribute('pixel',new T.Float32BufferAttribute(pixel.flat(),2));
 geometry.setAttribute('delay',new T.Float32BufferAttribute(rank,1));
 const uniforms={progress:{value:0},mouse:{value:new T.Vector2()},power:{value:0},dpi:{value:1}};
 const dots=new T.Points(geometry,new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,
  vertexShader:[
   'attribute float delay;attribute vec2 pixel;uniform float progress,power,dpi;uniform vec2 mouse;varying float alpha,shine;',
   'void main(){float weight=power*(1.-smoothstep(0.,185.,distance(mouse,pixel)));',
   'vec3 p=position;p.z+=.058*weight;',
   'alpha=smoothstep(delay,delay+.21,progress);shine=weight;',
   'gl_PointSize=dpi*(4.7+4.*weight);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}'
  ].join('\n'),
  fragmentShader:'varying float alpha,shine;void main(){float edge=1.-smoothstep(.3,.5,distance(gl_PointCoord,vec2(.5)));gl_FragColor=vec4(mix(vec3(.74,.72,.75),vec3(1.),shine),edge*alpha);}'
 }));
 scene.add(dots);
 const positions=new T.BufferAttribute(new Float32Array(65*2*3),3);
 const route=new T.BufferGeometry();route.setAttribute('position',positions);
 const indices=[];
 for(let i=0;i<64;i++){const l=i*2;indices.push(l,l+1,l+2,l+1,l+3,l+2)}
 route.setIndex(indices);
 const line=new T.Mesh(route,new T.MeshBasicMaterial({color:0xff3528,side:T.DoubleSide,transparent:true,depthTest:false}));
 line.frustumCulled=false;line.renderOrder=1;scene.add(line);
 const markers=[0xffffff,0xff3225].map(color=>{
  const m=new T.Mesh(new T.SphereGeometry(.007,20,12),new T.MeshBasicMaterial({color,transparent:true,depthTest:false}));
  scene.add(m);m.renderOrder=2;return m;
 });
 return {
  update(){
   uniforms.progress.value=reveal.amount;
   uniforms.dpi.value=$('#earth').width/1100;
   uniforms.mouse.value.set(pointer.x,pointer.y);uniforms.power.value=pointer.strength;
   points.forEach((p,i)=>{
    const a=points[Math.max(0,i-1)],b=points[Math.min(64,i+1)];
    const theta=Math.atan2(b[1]-a[1],b[0]-a[0]);
    for(let side=0;side<2;side++){
     const d=(side-.5)*.0027;
     positions.setXYZ(i*2+side,p[0]-Math.sin(theta)*d,p[1]+Math.cos(theta)*d,p[2]);
    }
   });
   positions.needsUpdate=true;
   line.material.opacity=Math.min(1,reveal.amount*2.3);
   markers.forEach((m,i)=>{m.position.set(...points[i*64]);m.material.opacity=line.material.opacity});
  },
  dispose(){scene.children.forEach(obj=>{obj.geometry.dispose();obj.material.dispose()})}
 };
}
surface.onpointermove=e=>{
 if(!globe||e.pointerType==='touch'||reduce.matches)return;
 const r=surface.getBoundingClientRect();
 gsap.to(pointer,{x:(e.clientX-r.left)*1100/r.width,y:(e.clientY-r.top)*1100/r.height,strength:1,overwrite:true,duration:.34,ease:'power2.out',onUpdate:drawMap});
};
surface.onpointerleave=()=>{if(globe)gsap.to(pointer,{strength:0,duration:.56,overwrite:true,onUpdate:drawMap})};
window.AresMotion?.start(({gsap,ScrollTrigger,lenis})=>{
 scroll=lenis;
 const motion=gsap.timeline({scrollTrigger:{id:'ares-story',trigger:'.drive',start:'top top',end:'bottom top',scrub:.48,invalidateOnRefresh:true}});
 motion.to('.camera',{yPercent:16,ease:'none',duration:1},0)
  .to('.title',{yPercent:-45,opacity:0,ease:'power1.in',duration:.52},0);
 $$('.section h2').forEach(el=>{
  gsap.from(el,{scrollTrigger:{trigger:el,start:'top 98%',end:'top 74%',scrub:.45},
   clipPath:'inset(0% -12% 100% -12%)',y:27,ease:'none'});
 });
 $$('.steps article,.deals details,.answers details,.place,.map').forEach(el=>{
  gsap.from(el,{scrollTrigger:{trigger:el,start:'top 97%',once:true},opacity:0,y:28,duration:.8,ease:'power2.out',clearProps:'transform,opacity'});
 });
 gsap.from('.signature',{scrollTrigger:{trigger:'footer',start:'top 95%',once:true},clipPath:'inset(100% -8% 0% -8%)',yPercent:14,ease:'power3.out',duration:1.25,clearProps:'clipPath,transform'});
 globe=AresMotion.scene($('#earth'),build);
 ScrollTrigger.create({trigger:surface,start:'top 96%',once:true,onEnter:()=>{
  surface.dataset.ready='yes';
  gsap.to(reveal,{amount:1,duration:1.7,ease:'sine.inOut',onUpdate:drawMap});
 }});
 return ()=>{globe.dispose();globe=null;scroll=null;drawMap()};
});
