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
function changeMarket(index) {
 const next=(index+3)%3;
 if(next===market)return;
 market=next;
 const [file,model,where,info]=countries[next];
 $$('[data-market]').forEach(el=>el.setAttribute('aria-pressed',Number(el.dataset.market)===next));
 $('.meter b').textContent='0'+(market+1);
 $('.meter').style.setProperty('--amount',(market+1)/3*100+'%');
 $('.model strong').textContent=model;
 $('.route').textContent=info;
 $('.geo .pill').innerHTML='Расчёт из '+where+' '+ic('out');
 const img=new Image();img.className='land';img.alt=model+' на закате';
 img.onload=()=>{
   if(market!==next)return;
   const cam=$('.camera');
   cam.appendChild(img);
   const removeOld=()=>{while(img.previousElementSibling)img.previousElementSibling.remove()};
   if(reduce.matches || !img.animate)return removeOld();
   img.animate([{clipPath:'inset(0 100% 0 0)',filter:'brightness(1.7)',scale:'1.1'},{clipPath:'inset(0 0% 0 0)',filter:'brightness(1)',scale:'1'}],
    {duration:710,easing:'cubic-bezier(.19,.76,.25,1)'}).onfinish=removeOld;
 };
 img.src='img/'+file+'.webp';
 paint();globe?.seek(next);
}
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
function openBox(dialog){
 const current=$('dialog[open]');
 if(current && current!==dialog)current.close();
 scroll?.stop();dialog.showModal();dialog.scrollTop=0;
}
$$('dialog').forEach(dialog=>{
 $('.close',dialog).onclick=()=>dialog.close();
 dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
 });
 dialog.addEventListener('close',()=>{
  if(dialog===panel)$('.menu').setAttribute('aria-expanded','false');
  if(!$('dialog[open]'))scroll?.start();
 });
});
$('.menu').onclick=()=>{$('.menu').setAttribute('aria-expanded','true');openBox(panel)};
$$('a',panel).forEach(a=>a.onclick=()=>{panel.close();scroll?.start()});
function refresh(){requestAnimationFrame(()=>{scroll?.resize();window.ScrollTrigger?.refresh()})}
$$('main details').forEach(el=>el.addEventListener('toggle',refresh));
const order=[7,20,1,16,22,11,9,18,6,14,2,17,5,13,21,4,10,19,0,8,24,3,12,23,15];
const query=$('#query'),type=$('#bodytype'),limit=$('#limit'),year=$('#year'),sort=$('#sort'),grid=$('.cards');
const group=[],norm=str=>str.toLowerCase().replace(/[\s().-]/g,'');
let maxResults=6;
const names={'бмв':'bmw','ауди':'audi','киа':'kia','фольксваген':'volkswagen','фольцваген':'volkswagen','тойота':'toyota','тойота тундра':'toyota tundra','ниссан':'nissan','хонда':'honda','мерседес':'mercedes','джип':'jeep','форд':'ford','митсубиси':'mitsubishi','додж':'dodge'};
function render(){
 const text=query.value.trim().toLowerCase().replace(/^[а-яё]+/,m=>names[m]||m);
 const found=order.map(id=>cars[id]).filter(c=>
  norm(c.name+c.year+c.trim).includes(norm(text))&&(!type.value||c.type===type.value)
  &&(!limit.value||c.price<=Number(limit.value))&&(!year.value||c.year==year.value));
 if(sort.value)found.sort((a,b)=>sort.value==='year'?b.year-a.year:(a.price-b.price)*Number(sort.value));
 $('#count').textContent='Найдено '+found.length+' из '+cars.length;
 $('.none').hidden=!!found.length;
 $('#more').hidden=maxResults>=found.length;
 $('.reset').hidden=![query,type,limit,year,sort].some(el=>el.value);
 grid.innerHTML=found.slice(0,maxResults).map(c=>
  `<article class="auto">
   <button class="vehicle" data-open="`+c.id+`">
   <span class="photo"><img loading="lazy" src="`+photo(c)+`" alt="`+c.name+`" width="800" height="550"></span>
   <strong>`+c.name+`</strong><span class="meta">`+c.year+' · '+num(c.km)+' км · '+c.gear+`</span>
   </button>
   <button class="round cmp" data-compare="`+c.id+`" aria-pressed="false" aria-label="Сравнить `+c.name+' '+c.year+`">`+ic('compare')+'<span>Сравнить</span>'+`</button>
   <div class="cardfoot"><b>`+price(c)+`</b><button data-open="`+c.id+`">Подробнее `+ic('out')+`</button></div>
   </article>`).join('');
 updateCompare();refresh();
}
[query,type,limit,year,sort].forEach(control=>control.addEventListener('input',()=>{maxResults=6;render()}));
$('.reset').onclick=()=>{[query,type,limit,year,sort].forEach(el=>el.value='');maxResults=6;render()};
$('#more').onclick=()=>{maxResults+=6;render();grid.children[maxResults-6]?.querySelector('button').focus({preventScroll:true})};
function updateCompare(){
 $$('.cmp').forEach(btn=>{
  const yes=group.includes(+btn.dataset.compare);
  btn.setAttribute('aria-pressed',yes);
  $('span',btn).textContent=yes?'В сравнении':'Сравнить';
  btn.title=yes?'Убрать из сравнения':group.length===2?'Заменить вторую машину':'Сравнить автомобили';
 });
 $('.tray').hidden=!group.length;
 $('#openCmp').textContent=group.length===2?'Сравнить две машины':'Выберите ещё одну машину';
 $('#openCmp').disabled=group.length!==2;
}
function toggleCar(id){
 const pos=group.indexOf(id);
 if(pos>=0)group.splice(pos,1);
 else if(group.length===2)group[1]=id;
 else group.push(id);
 updateCompare();
 if(group.length===2)compare();
}
$('#clear').onclick=()=>{group.length=0;updateCompare()};
const params=c=>[['Год выпуска',c.year],['Комплектация',c.trim],['Пробег',num(c.km)+' км'],['Двигатель',c.motor],['Коробка',c.gear],['Привод',c.drive]];
function compare(){
 const models=group.map(id=>cars[id]);
 const columns=models.map(c=>[...params(c),['По прайсу от 06.02.2026',price(c)]]);
 $('#comparison').innerHTML='<div class="comp">'+models.map(c=>'<img src="'+photo(c)+'" alt="'+c.name+'">').join('')+'</div><div class="row">'+models.map(c=>'<strong>'+c.name+'</strong>').join('')+'</div>'+
 columns[0].map(([title,v],i)=>'<div class="row"><small>'+title+'</small><span>'+v+'</span><span>'+columns[1][i][1]+'</span></div>').join('')+
 '<p>Цены для ориентира. Уточните стоимость обеих машин с доставкой в ваш город.</p><button class="pill red" id="calcPair">Рассчитать обе '+ic('out')+'</button>';
 $('#calcPair').onclick=()=>carRequest(models);
 openBox(versus);
}
$('#openCmp').onclick=compare;
let stepPhoto;
function details(c){
 vehicle.classList.remove('zoom');
 const thumbs=[0,1,2,3].map(i=>'<button aria-label="Фото '+(i+1)+'"><img src="'+photo(c,i)+'" alt=""></button>').join('');
 $('#detail').innerHTML=`<div class="album"><div class="stage"><img alt="`+c.name+`" tabindex="0" role="button" aria-label="Увеличить фото">
 <button class="round prev" aria-label="Предыдущее фото">`+ic('arr')+`</button><button class="round next" aria-label="Следующее фото">`+ic('arr')+`</button></div>
 <div class="thumbs">`+thumbs+`</div></div>
 <div class="spec"><h3 id="carname">`+c.name+`</h3><p>`+c.type+(c.id<17?' из Китая':'')+` · Под заказ</p>
 <div class="facts">`+params(c).map(([n,v])=>'<div><span>'+n+'</span><b>'+v+'</b></div>').join('')+`</div>
 <strong>`+price(c)+`</strong><p>Ориентир на 6 февраля 2026 года. Проверим текущую стоимость с доставкой до вашего города.</p>
 <button class="pill red" id="calcCar">Рассчитать с доставкой `+ic('out')+`</button>
 <button class="link" id="fromDetail">`+(group.includes(c.id)?'Убрать из сравнения':group.length===2?'Заменить вторую машину':'Добавить к сравнению')+`</button></div>`;
 let active=0;
 const main=$('.stage img');
 stepPhoto=dir=>{
  active=(active+dir+4)%4;
  main.src=photo(c,active);main.alt=c.name+', фото '+(active+1);
  $$('.thumbs button').forEach((el,i)=>el.setAttribute('aria-current',i===active));
 };
 stepPhoto(0);
 $('.stage .prev').onclick=()=>stepPhoto(-1);$('.stage .next').onclick=()=>stepPhoto(1);
 $$('.thumbs button').forEach((el,i)=>el.onclick=()=>stepPhoto(i-active));
 main.onclick=()=>{const big=vehicle.classList.toggle('zoom');main.setAttribute('aria-label',big?'Уменьшить фото':'Увеличить фото');vehicle.scrollTop=0};
 main.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();main.click()}};
 swipe($('.stage'),stepPhoto);
 $('#calcCar').onclick=()=>carRequest([c]);
 $('#fromDetail').onclick=()=>{vehicle.close();toggleCar(c.id)};
 openBox(vehicle);
}
vehicle.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){stepPhoto(e.key==='ArrowRight'?1:-1);e.preventDefault()}};
grid.onclick=e=>{
 const b=e.target.closest('button');
 if(b?.hasAttribute('data-open'))details(cars[+b.dataset.open]);
 if(b?.hasAttribute('data-compare'))toggleCar(+b.dataset.compare);
};
render();
const form=$('#order'),fields=form.elements;
function ask(model='',origin=0,notes='',money=''){
 fields.model.value=model;fields.market.selectedIndex=origin;
 fields.options.value=notes;if(money)fields.money.value=num(money);
 draft();openBox(request);
}
function carRequest(list){
 ask(list.map(c=>c.name+' '+c.year).join(' или '),list.every(c=>c.id<17)?3:0,
 list.map(c=>c.name+' '+c.year+', '+c.trim+', '+c.motor+', '+c.drive.toLowerCase()+' привод.').join('\n'));
}
$$('[data-ask]').forEach(b=>b.onclick=()=>{
 if(b.dataset.ask==='market')ask('',market+1);
 else if(b.dataset.ask==='search')ask(query.value,0,[type.value,year.value].filter(Boolean).join(' '),limit.value);
 else ask();
});
$$('[data-like]').forEach(b=>b.onclick=()=>ask(b.dataset.like,0,'Ищу похожий автомобиль.'));
function draft(){
 const message=['Здравствуйте! Рассчитайте, пожалуйста, стоимость с доставкой.'+(fields.city.value.trim()?' Город получения: '+fields.city.value.trim()+'.':''),
 fields.model.value.trim()?'Интересует '+fields.model.value.trim()+'.':'Подберите, пожалуйста, варианты.',
 fields.market.selectedIndex?'Страна покупки: '+fields.market.value+'.':'',
 fields.money.value?'Бюджет до '+fields.money.value+' ₽.':'',
 fields.options.value.trim(),'Включите в расчёт выкуп, перевозку, оформление и комиссию. Какие сейчас сроки?'].filter(Boolean).join('\n');
 $('#draft').textContent=message;
 $('#copy').textContent='Скопировать текст';
 return message;
}
form.oninput=e=>{
 if(e.target===fields.money){
  const value=fields.money.value.replace(/\D/g,'').slice(0,9);
  fields.money.value=+value?num(value):'';
 }
 draft();
};
form.onsubmit=e=>{
 e.preventDefault();
 const url=e.submitter?.value==='wa'?'https://wa.me/79242063771?text=':'https://t.me/XAutoGroup27khv?text=';
 window.open(url+encodeURIComponent(draft()),'_blank','noopener,noreferrer');
};
$('#copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(draft());$('#copy').textContent='Текст скопирован'}
 catch{window.getSelection().selectAllChildren($('#draft'));$('#copy').textContent='Скопируйте выделенный текст'}
};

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
function arc(n){
 const c=countries[n],origin=xyz(c[4],c[5],1.002);
 return Array.from({length:65},(_,i)=>{
  const f=i/64,p=origin.map((x,j)=>x*(1-f)+office[j]*f),high=.06*Math.sin(Math.PI*f);
  p[0]+=high*(n?-1:1);p[2]+=high*1.9;
  return p;
 });
}
function project([x,y,z]){
 const scale=550/(Math.tan(20*rad)*(eye-z));return [550+x*scale,550-y*scale]
}
function paint(){
 const ctx=$('#paper').getContext('2d'),points=arc(market).map(project);
 ctx.clearRect(0,0,1100,1100);ctx.fillStyle='#aaa6ac';
 for(const p of land){const [x,y]=project(p);ctx.fillRect(x-2,y-2,4,4)}
 ctx.beginPath();ctx.strokeStyle='#ff3426';ctx.lineWidth=5;
 points.forEach(([x,y])=>ctx.lineTo(x,y));ctx.stroke();
 for(const i of [0,64]){
  const [x,y]=points[i];ctx.fillStyle=i?'#ff3225':'white';
  ctx.beginPath();ctx.arc(x,y,12,0,7);ctx.fill();
 }
 const box=$('.globe');
 $$('span',box).forEach(el=>el.remove());
 for(const i of [0,64]){
  const label=document.createElement('span'),[x,y]=points[i];
  label.textContent=i?'Хабаровск':['Япония','Корея','Китай'][market];
  label.style.left=x/11+'%';label.style.top=y/11+'%';label.className=i?'destination':'origin';box.appendChild(label);
 }
}
paint();
function build({THREE:T,scene,camera}){
 camera.position.z=eye;
 const dots=new T.BufferGeometry();
 dots.setAttribute('position',new T.Float32BufferAttribute(land.flat(),3));
 const coastMesh=new T.Points(dots,new T.PointsMaterial({color:0xaaa7ac,size:.0068}));
 scene.add(coastMesh);
 const vec=p=>new T.Vector3(...p);
 const paths=countries.map((item,i)=>{
  const curve=new T.CatmullRomCurve3(arc(i).map(vec));
  const line=new T.Mesh(new T.TubeGeometry(curve,64,.00145,8,false),new T.MeshBasicMaterial({color:0xff3426}));
  scene.add(line);return line;
 });
 const markers=[0xffffff,0xff3225].map(color=>{
  const m=new T.Mesh(new T.SphereGeometry(.007,20,12),new T.MeshBasicMaterial({color}));
  scene.add(m);return m;
 });
 markers[1].position.copy(vec(office));
 return {
  update(value){
   paths.forEach((mesh,i)=>mesh.visible=value===i);
   markers[0].position.copy(vec(arc(value)[0]));
  },
  dispose(){scene.children.forEach(obj=>{obj.geometry.dispose();obj.material.dispose()})}
 };
}
window.AresMotion?.start(({gsap,ScrollTrigger,lenis})=>{
 scroll=lenis;
 const motion=gsap.timeline({scrollTrigger:{id:'ares-story',trigger:'.drive',start:'top top',end:'bottom bottom',scrub:true,invalidateOnRefresh:true}});
 motion.to('.camera',{scale:1.55,xPercent:4,yPercent:-9,ease:'power1.inOut',duration:1},0)
  .to('.title',{yPercent:-105,opacity:0,ease:'power1.in',duration:.72},0)
  .to('.dash',{yPercent:5,duration:.34},.66);
 gsap.from('.title h1',{opacity:0,y:26,duration:.78,ease:'power3.out',clearProps:'opacity,translate,transform'});
 gsap.from('.dash .pill',{y:14,opacity:0,duration:.56,stagger:.08,clearProps:'all'});
 gsap.from('.land',{scale:1.09,duration:1.3,ease:'power3.out',clearProps:'transform'});
 $$('.section h2').forEach(el=>{
  gsap.from(el,{scrollTrigger:{trigger:el,start:'top 98%',end:'top 73%',scrub:true},
  clipPath:'inset(0% 0% 100% 0%)',y:26,ease:'none'});
 });
 gsap.from('.signature',{scrollTrigger:{trigger:'footer',start:'top bottom',end:'bottom bottom',scrub:true},letterSpacing:'-.092em',opacity:.35});
 globe=AresMotion.scene($('#earth'),build);
 globe.seek(market);
 return ()=>{globe.dispose();globe=null;scroll=null};
});
