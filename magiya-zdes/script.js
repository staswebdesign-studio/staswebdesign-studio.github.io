(function(){
'use strict';
var WA='79940634401';
var D=document,W=window,html=D.documentElement,revRows=[];
var RM=W.matchMedia('(prefers-reduced-motion: reduce)').matches;
var FINE=W.matchMedia('(hover: hover) and (pointer: fine)').matches;
var fmt=function(n){return n.toLocaleString('ru-RU').replace(/\s/g,' ')+' ₽'};
var $=function(s,c){return (c||D).querySelector(s)},$$=function(s,c){return Array.prototype.slice.call((c||D).querySelectorAll(s))};

/* ---------- плавная прокрутка ---------- */
var lenis=null;
if(W.Lenis&&!RM){
  lenis=new Lenis({duration:1.15,easing:function(t){return Math.min(1,1.001-Math.pow(2,-10*t))},smoothWheel:true});
  (function raf(t){lenis.raf(t);requestAnimationFrame(raf)})(0);
}
function goTo(id){
  var el=id==='#top'?D.body:$(id);if(!el)return;
  if(lenis)lenis.scrollTo(id==='#top'?0:el,{offset:-70,duration:1.6});
  else el.scrollIntoView({behavior:'smooth'});
}
D.addEventListener('click',function(e){
  var a=e.target.closest('a[href^="#"]');if(!a)return;
  var id=a.getAttribute('href');if(id.length<2)return;
  e.preventDefault();closeMenu();
  if(a.dataset.tab)setTab(a.dataset.tab);
  goTo(id);
});

/* ---------- шапка ---------- */
var hdr=$('#hdr'),lastY=0;
function onScroll(){
  var y=W.scrollY;
  hdr.classList.toggle('is-solid',y>40);
  hdr.classList.toggle('is-hidden',y>lastY&&y>500&&!html.classList.contains('menu-open'));
  lastY=y;
  fab.classList.toggle('is-show',y>W.innerHeight*.7);
  scrollFx();
}

/* ---------- меню ---------- */
var burger=$('.burger'),menu=$('#menu'),fab=$('#fab');
function closeMenu(){html.classList.remove('menu-open');burger.setAttribute('aria-expanded','false');menu.setAttribute('aria-hidden','true');if(lenis)lenis.start()}
burger.addEventListener('click',function(){
  var open=!html.classList.contains('menu-open');
  if(!open)return closeMenu();
  html.classList.add('menu-open');burger.setAttribute('aria-expanded','true');menu.setAttribute('aria-hidden','false');if(lenis)lenis.stop();
});
D.addEventListener('keydown',function(e){if(e.key==='Escape'){closeMenu();closeLb()}});

/* ---------- деление заголовков на слова ---------- */
$$('[data-split]').forEach(function(h){
  var walk=function(node){
    $$('*',node);
    Array.prototype.slice.call(node.childNodes).forEach(function(n){
      if(n.nodeType===3){
        var parts=n.textContent.split(/( )/),frag=D.createDocumentFragment();
        parts.forEach(function(p){
          if(p===' '){frag.appendChild(D.createTextNode(' '));return}
          if(!p)return;
          var w=D.createElement('span');w.className='w';var s=D.createElement('span');s.textContent=p;w.appendChild(s);frag.appendChild(w);
        });
        n.parentNode.replaceChild(frag,n);
      }else if(n.nodeType===1&&n.tagName!=='BR'){walk(n)}
    });
  };
  walk(h);
  $$('.w>span',h).forEach(function(s,i){s.style.transitionDelay=(i*0.06)+'s'});
});

/* ---------- появление при прокрутке ---------- */
var io=new IntersectionObserver(function(es){
  es.forEach(function(e){
    if(!e.isIntersecting)return;
    var el=e.target;
    el.classList.add('is-vis');io.unobserve(el);
    if(el.classList.contains('studio__ph'))$$('.sp',el).forEach(function(x){x.classList.add('is-vis')});
  });
},{rootMargin:'0px 0px -12% 0px',threshold:0.01});
function observe(root){$$('[data-r],[data-split],.dir,.studio__ph,.biglogo,.phases li',root).forEach(function(el){if(!el.classList.contains('is-vis'))io.observe(el)})}
// задержки в сетках
$$('.dirs .dir').forEach(function(d,i){d.style.transitionDelay=(i*0.12)+'s';$('.dir__ph',d).style.transitionDelay=(i*0.12)+'s'});
$$('.phases li').forEach(function(d,i){d.style.transitionDelay=(i*0.1)+'s'});
$$('.sp').forEach(function(d,i){d.style.transitionDelay=(i*0.18)+'s'});
observe(D);

/* ---------- неон ---------- */
function neonOn(el){
  if(RM){el.classList.add('is-lit');return}
  el.classList.add('is-on');
  setTimeout(function(){el.classList.remove('is-on');el.classList.add('is-lit')},2300);
}

/* ---------- первый экран: луна ---------- */
W.addEventListener('load',function(){setTimeout(function(){html.classList.add('is-in')},80)});
setTimeout(function(){html.classList.add('is-in')},1500);
var phs=$$('.moon__ph'),pi=0,tag=$('#moonTag'),mName=$('#moonName'),mPrice=$('#moonPrice');
function nextMoon(){
  var cur=phs[pi];pi=(pi+1)%phs.length;var nx=phs[pi];
  phs.forEach(function(p){p.classList.remove('is-prev')});
  cur.classList.remove('is-on');cur.classList.add('is-prev');
  nx.classList.add('is-on');
  tag.classList.add('is-swap');
  setTimeout(function(){mName.textContent=nx.dataset.name;mPrice.textContent=nx.dataset.price;tag.dataset.tab=nx.dataset.k;tag.classList.remove('is-swap')},380);
}
tag.dataset.tab='nails';
tag.addEventListener('click',function(){setTab(tag.dataset.tab)});
if(!RM)setInterval(function(){if(!D.hidden)nextMoon()},4200);

var moon=$('#moon'),heroEl=$('.hero');
if(FINE&&!RM){
  heroEl.addEventListener('mousemove',function(e){
    var r=heroEl.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
    moon.style.transform='translate3d('+(x*-18)+'px,'+(y*-14)+'px,0)';
    $('.moon__cres').style.translate=(x*26)+'px '+(y*20)+'px';
  });
  moon.style.transition='transform 1.2s cubic-bezier(.22,1,.36,1)';
}

/* ---------- звёздное небо ---------- */
function starfield(cv,count){
  if(!cv)return;
  var ctx=cv.getContext('2d'),st=[],w,h,dpr=Math.min(W.devicePixelRatio||1,2),vis=true;
  function size(){w=cv.offsetWidth;h=cv.offsetHeight;cv.width=w*dpr;cv.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
    st=[];var n=Math.round(count*(w*h)/(1440*900));for(var i=0;i<n;i++){var yy=Math.random()*h;st.push({x:Math.random()*w,y:yy,r:Math.random()*1.3+.3,p:Math.random()*6.28,s:Math.random()*.02+.006,big:yy>150&&Math.random()<.07})}}
  function star4(x,y,r){ctx.beginPath();ctx.moveTo(x,y-r*4);ctx.quadraticCurveTo(x,y,x+r*4,y);ctx.quadraticCurveTo(x,y,x,y+r*4);ctx.quadraticCurveTo(x,y,x-r*4,y);ctx.quadraticCurveTo(x,y,x,y-r*4);ctx.fill()}
  function draw(){
    if(vis){ctx.clearRect(0,0,w,h);
    st.forEach(function(s){s.p+=s.s;var a=.25+.75*Math.abs(Math.sin(s.p));ctx.fillStyle='rgba(240,214,180,'+a.toFixed(3)+')';
      if(s.big)star4(s.x,s.y,s.r*1.4);else{ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,6.283);ctx.fill()}});}
    requestAnimationFrame(draw);
  }
  new IntersectionObserver(function(es){vis=es[0].isIntersecting}).observe(cv);
  size();W.addEventListener('resize',size);
  if(RM){vis=true;draw=function(){};st.forEach(function(s){ctx.fillStyle='rgba(240,214,180,.6)';ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,6.283);ctx.fill()})}
  requestAnimationFrame(draw);
}
starfield($('.hero__stars'),140);
starfield($('.final__stars'),110);

/* ---------- эффекты прокрутки ---------- */
var shade=$('.moon__shade'),ribs=$$('.rib__track'),ribX=[0,0],lastS=W.scrollY,vel=0;
var spEls=$$('[data-speed]'),phasesEl=$('#phases');
function scrollFx(){
  var y=W.scrollY,vh=W.innerHeight;
  // затмение луны при уходе с первого экрана
  var p=Math.min(1,Math.max(0,y/(vh*.9)));
  if(shade)shade.style.setProperty('--shade',(120-p*85)+'%');
  // параллакс
  spEls.forEach(function(el){var r=el.parentNode.getBoundingClientRect(),c=r.top+r.height/2-vh/2;if(Math.abs(c)>vh*1.5)return;var v=Math.max(-90,Math.min(90,c*parseFloat(el.dataset.speed)));el.style.transform='translate3d(0,'+v.toFixed(1)+'px,0)'});
  // линия этапов
  if(phasesEl){var r=phasesEl.getBoundingClientRect(),pp=Math.min(1,Math.max(0,(vh*.75-r.top)/(r.height+vh*.1)));phasesEl.style.setProperty('--p',pp.toFixed(3))}
}
// ленты с ускорением от скорости прокрутки
(function loop(){
  var y=W.scrollY;vel+=((y-lastS)-vel)*.15;lastS=y;
  ribs.forEach(function(t,i){
    var dir=+t.dataset.dir,half=t.scrollWidth/2;
    ribX[i]+=dir*(0.6+Math.min(12,Math.abs(vel)*0.35));
    if(ribX[i]<-half)ribX[i]+=half;if(ribX[i]>0)ribX[i]-=half;
    t.style.transform='translate3d('+ribX[i].toFixed(1)+'px,0,0)';
  });
  revRows.forEach(function(r){
    if(r.paused)return;var half=r.el.scrollWidth/2;
    r.x+=r.dir*(0.45+Math.min(6,Math.abs(vel)*0.15));
    if(r.x<-half)r.x+=half;if(r.x>0)r.x-=half;
    r.el.style.transform='translate3d('+r.x.toFixed(1)+'px,0,0)';
  });
  if(!RM)requestAnimationFrame(loop);
})();
ribs.forEach(function(t){t.innerHTML+=t.innerHTML+t.innerHTML;});

/* ---------- прайс ---------- */
var PRICES={
  nails:[
    {n:'Маникюр без покрытия',t:'45 мин',p:1500,from:1,d:'Комбинированная техника: аппарат и ножницы.'},
    {n:'Маникюр с покрытием',s:'с гелевым укреплением',t:'1 ч 30 мин',p:2500,from:1,d:'Входит: снятие покрытия, укрепление твёрдым гелем, комбинированный маникюр, покрытие цветом, топы с эффектами. Дизайн отдельно, от 200 до 400 ₽.'},
    {n:'Наращивание ногтей',s:'длина до «тройки»',t:'2 ч 30 мин',p:3500,from:1,d:'Входит: снятие покрытия, наращивание до «тройки», комбинированный маникюр, покрытие цветом, топы с эффектами. Длина больше «тройки» +500 ₽, дизайн от 200 до 400 ₽.'},
    {n:'Коррекция нарощенных ногтей',t:'1 ч 30 мин',p:3000,from:1,d:'Входит: снятие покрытия, комбинированный маникюр, архитектура и укрепление, ремонт до четырёх ногтей, покрытие цветом, топы с эффектами. Длина больше «тройки» +500 ₽, дизайн от 200 до 400 ₽.'},
    {n:'Мужской маникюр',t:'1 ч',p:1700,from:1},
    {n:'Дизайн',s:'к любому покрытию',p:200,to:400,d:'Стоимость зависит от сложности: от 200 до 400 ₽.'}
  ],
  pedi:[
    {n:'Педикюр с покрытием',s:'только пальчики',p:2300,from:1,d:'Входит: снятие покрытия, обработка пальчиков, покрытие цветом. Процедура в удобном кресле-реклайнере.'},
    {n:'Педикюр с покрытием и обработкой стоп',s:'стопы обрабатываются дисками',p:2700,d:'Входит: снятие покрытия, обработка пальчиков, обработка стоп дисками, покрытие цветом.'}
  ],
  lash:[
    {n:'Наращивание: уголки',p:1600,from:1,d:'Длина, цвет и изгиб на стоимость не влияют. Цена зависит от мастера.'},
    {n:'Мокрый эффект',p:2000,from:1,d:'Длина, цвет и изгиб на стоимость не влияют.'},
    {n:'Объём 2Д',p:2000,from:1,d:'Длина, цвет и изгиб на стоимость не влияют.'},
    {n:'Объём 3Д',p:2100,from:1,d:'Длина, цвет и изгиб на стоимость не влияют.'},
    {n:'Трендовые эффекты',p:2400,from:1,d:'Длина, цвет и изгиб на стоимость не влияют.'},
    {n:'Аниме-наращивание',p:2600},
    {n:'Hollywood',p:2600,from:1},
    {n:'Наращивание нижних ресниц',p:800},
    {n:'Ламинирование ресниц',p:1800},
    {n:'Ламинирование верхних и нижних ресниц',p:2300}
  ],
  brow:[
    {n:'Оформление бровей',p:800},
    {n:'Ламинирование бровей',p:1500},
    {n:'Оформление и ламинирование бровей',p:1800},
    {n:'Мужское оформление бровей',p:700}
  ]
};
var list=$('#priceList'),ptabs=$('#priceTabs'),ink=$('.ptabs__ink'),curTab='nails';
function priceStr(r){return r.to?('от '+fmt(r.p).replace(' ₽','')+' до '+fmt(r.to)):((r.from?'от ':'')+fmt(r.p))}
function renderPrices(tab){
  list.innerHTML=PRICES[tab].map(function(r,i){
    return '<div class="prow" style="animation-delay:'+(i*0.05)+'s"><button class="prow__btn" type="button"'+(r.d?'':' disabled')+' aria-expanded="false">'+
      '<span class="prow__name">'+r.n+(r.s?'<small>'+r.s+'</small>':'')+'</span>'+
      '<span class="prow__time">'+(r.t||'')+'</span>'+
      '<span class="prow__price">'+priceStr(r)+'</span><span class="prow__pl" aria-hidden="true"></span></button>'+
      (r.d?'<div class="prow__more"><div><p>'+r.d+'</p></div></div>':'')+'</div>';
  }).join('');
}
function moveInk(){var b=$('[aria-selected=true]',ptabs);if(!b)return;ink.style.width=b.offsetWidth+'px';ink.style.transform='translateX('+b.offsetLeft+'px)'}
var swapT;
function setTab(tab){
  if(!PRICES[tab])return;
  $$('button',ptabs).forEach(function(x){x.setAttribute('aria-selected',x.dataset.tab===tab)});
  moveInk();
  if(tab===curTab&&list.children.length)return;
  curTab=tab;clearTimeout(swapT);
  list.classList.add('is-out');
  swapT=setTimeout(function(){renderPrices(tab);list.classList.remove('is-out')},320);
}
list.addEventListener('click',function(e){
  var b=e.target.closest('.prow__btn');if(!b||b.disabled)return;
  var row=b.parentNode,open=!row.classList.contains('is-open');
  row.classList.toggle('is-open',open);b.setAttribute('aria-expanded',open);
});
ptabs.addEventListener('click',function(e){var b=e.target.closest('button');if(b)setTab(b.dataset.tab)});
renderPrices('nails');
W.addEventListener('resize',moveInk);
if(D.fonts)D.fonts.ready.then(moveInk);
setTimeout(moveInk,300);

/* ---------- калькулятор визита ---------- */
var GROUPS=[
  {id:'hands',t:'Маникюр',opts:[
    {n:'Не нужно',p:0},
    {n:'Без покрытия',p:1500,from:1},
    {n:'С покрытием',p:2500,from:1,design:1},
    {n:'Наращивание',p:3500,from:1,design:1,len:1},
    {n:'Коррекция',p:3000,from:1,design:1,len:1},
    {n:'Мужской',p:1700,from:1}
  ]},
  {id:'feet',t:'Педикюр',opts:[
    {n:'Не нужно',p:0},
    {n:'Пальчики с покрытием',p:2300,from:1},
    {n:'С обработкой стоп',p:2700}
  ]},
  {id:'lash',t:'Ресницы',opts:[
    {n:'Не нужно',p:0},
    {n:'Уголки',p:1600,from:1,low:1},
    {n:'Мокрый эффект',p:2000,from:1,low:1},
    {n:'2Д',p:2000,from:1,low:1},
    {n:'3Д',p:2100,from:1,low:1},
    {n:'Трендовые',p:2400,from:1,low:1},
    {n:'Аниме',p:2600,low:1},
    {n:'Hollywood',p:2600,from:1,low:1},
    {n:'Ламинирование',p:1800},
    {n:'Ламинирование верх и низ',p:2300}
  ]},
  {id:'brow',t:'Брови',opts:[
    {n:'Не нужно',p:0},
    {n:'Оформление',p:800},
    {n:'Ламинирование',p:1500},
    {n:'Оформление и ламинирование',p:1800},
    {n:'Мужское',p:700}
  ]}
];
var box=$('#calcGroups');
box.innerHTML=GROUPS.map(function(g,gi){
  var o=g.opts.map(function(x,i){
    return '<label class="opt"><input type="radio" name="'+g.id+'" value="'+i+'"'+((g.id==='hands'?i===2:i===0)?' checked':'')+'><span>'+x.n+(x.p?' <em>'+(x.from?'от ':'')+fmt(x.p)+'</em>':'')+'</span></label>';
  }).join('');
  var ex='';
  if(g.id==='hands')ex='<div class="extras"><div><label class="chk" data-k="design"><input type="checkbox" name="design"><span>Дизайн <em>+200…400 ₽</em></span></label><label class="chk" data-k="len"><input type="checkbox" name="len"><span>Длина больше «тройки» <em>+500 ₽</em></span></label></div></div>';
  if(g.id==='lash')ex='<div class="extras"><div><label class="chk" data-k="low"><input type="checkbox" name="low"><span>Нижние ресницы <em>+800 ₽</em></span></label></div></div>';
  return '<div class="cg" data-g="'+g.id+'" data-r style="transition-delay:'+(gi*0.08)+'s"><div class="cg__top"><span class="cg__ttl"><svg><use href="#i-star"/></svg>'+g.t+'</span><span class="cg__sum"></span></div><div class="opts">'+o+'</div>'+ex+'</div>';
}).join('');
observe(box);
var billList=$('#billList'),billSum=$('#billSum'),billNote=$('#billNote'),billSend=$('#billSend'),billPhase=$('#billPhase'),shadeC=$('#phaseShade');
var PH=['Новолуние','Растущий месяц','Первая четверть','Почти полнолуние','Полнолуние: всё за один визит'];
var lastSum='';
function calc(){
  var lines=[],min=0,max=0,anyFrom=false,count=0;
  GROUPS.forEach(function(g){
    var el=box.querySelector('[data-g="'+g.id+'"]');
    var i=+el.querySelector('input[type=radio]:checked').value,o=g.opts[i];
    var ex=el.querySelector('.extras'),gsum=el.querySelector('.cg__sum');
    if(ex){
      var any=false;
      $$('.chk',ex).forEach(function(c){
        var k=c.dataset.k,on=(k==='design'&&o.design)||(k==='len'&&o.len)||(k==='low'&&o.low);
        c.hidden=!on;if(!on)c.querySelector('input').checked=false;if(on)any=true;
      });
      ex.classList.toggle('is-open',any);
    }
    el.classList.toggle('has',!!o.p);
    if(!o.p){gsum.textContent='';return}
    count++;
    var lo=o.p,hi=o.p,name;
    if(g.id==='hands')name='Маникюр: '+o.n.toLowerCase();
    else if(g.id==='feet')name='Педикюр: '+o.n.toLowerCase();
    else if(g.id==='lash')name=o.n.indexOf('Ламин')===0?o.n:'Ресницы: '+o.n;
    else name='Брови: '+o.n.toLowerCase();
    if(o.from)anyFrom=true;
    lines.push([name,(o.from?'от ':'')+fmt(o.p)]);
    if(ex){
      var d=ex.querySelector('[name=design]'),l=ex.querySelector('[name=len]'),w=ex.querySelector('[name=low]');
      if(d&&d.checked){lo+=200;hi+=400;lines.push(['Дизайн','200…400 ₽'])}
      if(l&&l.checked){lo+=500;hi+=500;lines.push(['Длина больше «тройки»','+'+fmt(500)])}
      if(w&&w.checked){lo+=800;hi+=800;lines.push(['Нижние ресницы','+'+fmt(800)])}
    }
    gsum.textContent=(o.from||lo!==hi?'от ':'')+fmt(lo);
    min+=lo;max+=hi;
  });
  billList.innerHTML=lines.length?lines.map(function(l){return '<li><span>'+l[0]+'</span><b>'+l[1]+'</b></li>'}).join(''):'<li class="bill__empty">Пока ничего не выбрано</li>';
  var sum=!lines.length?fmt(0):(min===max&&!anyFrom?fmt(min):'от '+fmt(min));
  if(sum!==lastSum){billSum.innerHTML=sum;billSum.classList.remove('bump');void billSum.offsetWidth;billSum.classList.add('bump');lastSum=sum}
  billNote.textContent=!lines.length?'Выберите хотя бы одну услугу':(min!==max?'С дизайном до '+fmt(max)+'. ':'')+(anyFrom?'Цена «от» зависит от мастера, точную сумму назовут при записи.':'Цены по прайсу студии.');
  billPhase.textContent=PH[count];
  // фаза луны: тень уходит вправо с каждой услугой
  shadeC.setAttribute('cx',[100,62,30,-8,-60][count]);
  var msg='Здравствуйте! Хочу записаться:\n'+lines.map(function(l){return '• '+l[0]+' ('+l[1].replace(/ /g,' ')+')'}).join('\n')+'\nИтого по прайсу: '+sum.replace(/ /g,' ')+'\nПодскажите, пожалуйста, свободное время.';
  billSend.href='https://wa.me/'+WA+(lines.length?'?text='+encodeURIComponent(msg):'');
}
box.addEventListener('change',calc);
calc();

/* ---------- работы ---------- */
var WORKS=[
  ['w-nails-01','nails','Маникюр'],['w-lash-01','lash','Ресницы'],['w-pedi-01','pedi','Педикюр'],['w-brow-01','brow','Брови'],
  ['w-nails-04','nails','Маникюр'],['w-lash-02','lash','Ресницы'],['w-nails-02','nails','Маникюр'],['w-brow-04','brow','Брови'],
  ['w-pedi-02','pedi','Педикюр'],['w-nails-05','nails','Маникюр'],['w-lash-03','lash','Ресницы'],['w-nails-06','nails','Маникюр'],
  ['w-brow-02','brow','Брови'],['w-nails-03','nails','Маникюр'],['w-pedi-03','pedi','Педикюр'],['w-lash-04','lash','Ресницы'],
  ['w-nails-07','nails','Маникюр'],['w-brow-03','brow','Брови'],['w-nails-08','nails','Маникюр'],['w-pedi-04','pedi','Педикюр']
];
if(W.MAGIYA_WORKS)WORKS=W.MAGIYA_WORKS;
var worksEl=$('#works'),moreBtn=$('#worksMore'),chips=$('#workChips'),filt='all',expanded=false;
function step(){return W.innerWidth<=760?4:8}
function cur(){return WORKS.filter(function(w){return filt==='all'||w[1]===filt})}
function renderWorks(anim){
  var items=cur(),lim=expanded?items.length:Math.min(items.length,step());
  // полные ряды: на компьютере по 4, на телефоне по 2
  var cols=W.innerWidth<=760?2:4;
  if(!expanded)lim=Math.max(cols,lim-lim%cols);
  worksEl.innerHTML=items.slice(0,lim).map(function(w,i){
    return '<figure class="work" data-i="'+WORKS.indexOf(w)+'" style="animation-delay:'+((anim?i%8:i%4)*0.07)+'s" data-cur="Смотреть"><img src="img/'+w[0]+'.webp" alt="'+w[2]+' в студии «Магия»" loading="lazy" width="600" height="750"><figcaption class="work__tag">'+w[2]+'</figcaption></figure>';
  }).join('');
  var hasMore=items.length>step();
  moreBtn.parentNode.querySelector('.btn').style.display=hasMore?'':'none';
  moreBtn.classList.toggle('is-less',expanded);
  $('span',moreBtn).textContent=expanded?'Свернуть':'Показать ещё';
  bindCursor(worksEl);
}
chips.addEventListener('click',function(e){
  var b=e.target.closest('button');if(!b||b.classList.contains('is-on'))return;
  $$('button',chips).forEach(function(x){x.classList.toggle('is-on',x===b)});
  filt=b.dataset.f;expanded=false;
  worksEl.classList.add('is-out');
  setTimeout(function(){renderWorks(true);worksEl.classList.remove('is-out')},380);
});
moreBtn.addEventListener('click',function(){
  if(expanded){
    expanded=false;
    goTo('#raboty');
    setTimeout(function(){worksEl.classList.add('is-out');setTimeout(function(){renderWorks();worksEl.classList.remove('is-out')},350)},500);
  }else{expanded=true;var n=worksEl.children.length;renderWorks();$$('.work',worksEl).forEach(function(w,i){if(i<n)w.style.animation='none';else w.style.animationDelay=((i-n)%8*0.07)+'s'})}
});
var rw,lastCols=W.innerWidth<=760?2:4;W.addEventListener('resize',function(){clearTimeout(rw);rw=setTimeout(function(){var c=W.innerWidth<=760?2:4;if(c!==lastCols&&!expanded){lastCols=c;renderWorks()}},200)});
renderWorks();

/* ---------- лайтбокс ---------- */
var lb=$('#lb'),lbImg=$('img',lb),lbCap=$('figcaption',lb),lbList=[],lbI=0;
function openLb(i){lbList=cur();lbI=lbList.indexOf(WORKS[i]);showLb();lb.classList.add('is-open');lb.setAttribute('aria-hidden','false');if(lenis)lenis.stop()}
function showLb(){var w=lbList[lbI];lbImg.style.opacity=0;setTimeout(function(){lbImg.src='img/'+w[0]+'.webp';lbImg.alt=w[2];lbCap.textContent=w[2]+' · работа мастеров студии';lbImg.onload=function(){lbImg.style.opacity=1}},180)}
function closeLb(){if(!lb.classList.contains('is-open'))return;lb.classList.remove('is-open');lb.setAttribute('aria-hidden','true');if(lenis)lenis.start()}
worksEl.addEventListener('click',function(e){var f=e.target.closest('.work');if(f)openLb(+f.dataset.i)});
$('.lb__x',lb).addEventListener('click',closeLb);
lb.addEventListener('click',function(e){if(e.target===lb)closeLb()});
$('.lb__prev',lb).addEventListener('click',function(){lbI=(lbI-1+lbList.length)%lbList.length;showLb()});
$('.lb__next',lb).addEventListener('click',function(){lbI=(lbI+1)%lbList.length;showLb()});
D.addEventListener('keydown',function(e){if(!lb.classList.contains('is-open'))return;if(e.key==='ArrowLeft')$('.lb__prev',lb).click();if(e.key==='ArrowRight')$('.lb__next',lb).click()});

/* ---------- аккордеоны ---------- */
$$('.acc').forEach(function(acc){
  acc.addEventListener('click',function(e){
    var b=e.target.closest('.acc__i>button');if(!b)return;
    var it=b.parentNode,open=!it.classList.contains('is-open');
    $$('.acc__i.is-open',acc).forEach(function(x){if(x!==it){x.classList.remove('is-open');$('button',x).setAttribute('aria-expanded','false')}});
    it.classList.toggle('is-open',open);b.setAttribute('aria-expanded',open);
  });
});

/* ---------- отзывы ---------- */
var REVS=[
  ['Екатерина','ресницы','Хожу в данную студию на протяжении 4х лет, к мастерам по ресницам. Девочки всегда качественно и быстро делают свою работу, реснички носятся отлично, смотрятся очень натурально, и клей на глазах даже не ощущается.'],
  ['Кристина','маникюр','Понравилось оформление, зонирование: просторный ресепшен, отдельные комнаты для ресниц и ногтей, зона педикюра отделяется ширмой. Предлагают чай, кофе. Мастер уложилась за 1:20 не вопреки качеству!'],
  ['Ольга','ресницы','Очень качественно сделано, аккуратно, чётко. После её работы очень комфортно, ничего не мешает, как будто родные ресницы.'],
  ['Анастасия','ресницы','Долгая носка, ресницы не осыпаются, результат всегда оправдывает ожидания. Для меня было важно, что есть разные оттенки ресниц и можно подобрать именно под свой цвет волос.'],
  ['Милана','маникюр','Понравилось всё! От доброжелательности администратора до профессионализма мастера. Угостили чаем, дали зарядку и постелили подушку. Мастер учла все пожелания и сделала лучше референса.'],
  ['Гостья студии','маникюр','Приветливый, опрятный администратор, мастер действительно мастер своего дела, сделала красивый, очень ровный маникюр, заметно, что мастер перфекционист. Салоном осталась довольна, 10/10.'],
  ['Аня','ресницы','Мастер по наращиванию ресниц просто чудо. Быстро и бережно нарастила ресницы, учла все пожелания. В студии красиво и чисто, администратор приветливая. И очень удобная онлайн-запись.'],
  ['Марина','ресницы','Чай, кофе с конфеткой как комплимент! Мастер выполняет реснички за час, и мокрый эффект, и пучки. И держатся больше пяти недель.']
];
var stars5='<div class="rev__st">'+Array(6).join('<svg><use href="#i-star"/></svg>')+'</div>';
function revHtml(r){return '<article class="rev">'+stars5+'<p>'+r[2]+'</p><footer><b>'+r[0]+'</b><span>'+r[1]+', 2ГИС</span></footer></article>'}
$$('.revs__row').forEach(function(row,ri){
  var part=ri===0?REVS.slice(0,4):REVS.slice(4);
  var h=part.map(revHtml).join('');
  row.innerHTML=h+h+h+h;
  var o={el:row,dir:+row.dataset.dir,x:ri?-row.scrollWidth/4:0,paused:false,hover:false,drag:false};
  row.addEventListener('mouseenter',function(){o.hover=true;o.paused=true});
  row.addEventListener('mouseleave',function(){o.hover=false;if(!o.drag)o.paused=false});
  // перетаскивание мышью и пальцем
  var sx=0,sy=0,startX=0,moved=false,axis='';
  row.addEventListener('pointerdown',function(e){if(e.button&&e.button!==0)return;o.drag=true;o.paused=true;moved=false;axis='';sx=e.clientX;sy=e.clientY;startX=o.x;row.classList.add('is-drag');try{row.setPointerCapture(e.pointerId)}catch(_){}} );
  row.addEventListener('pointermove',function(e){
    if(!o.drag)return;var dx=e.clientX-sx,dy=e.clientY-sy;
    if(!axis){if(Math.abs(dx)<6&&Math.abs(dy)<6)return;axis=Math.abs(dx)>Math.abs(dy)?'x':'y';if(axis==='y'){endDrag();return}}
    moved=true;var half=row.scrollWidth/2;o.x=startX+dx;
    while(o.x<-half)o.x+=half;while(o.x>0)o.x-=half;
    row.style.transform='translate3d('+o.x.toFixed(1)+'px,0,0)';
  });
  function endDrag(){if(!o.drag)return;o.drag=false;row.classList.remove('is-drag');if(!o.hover)o.paused=false}
  row.addEventListener('pointerup',endDrag);row.addEventListener('pointercancel',endDrag);
  row.addEventListener('click',function(e){if(moved){e.preventDefault();e.stopPropagation()}},true);
  revRows.push(o);
});
if(RM)revRows.forEach(function(r){r.el.style.flexWrap='wrap'});

/* ---------- карта ---------- */
if(W.L){
  var pt=[50.544592,136.988095];
  var map=L.map('map',{scrollWheelZoom:false,zoomControl:true,attributionControl:true}).setView(pt,16);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
  map.attributionControl.setPrefix(false);
  var icon=L.divIcon({className:'',html:'<div class="pin"><span><svg viewBox="0 0 272 264"><use href="#i-mark"/></svg></span></div>',iconSize:[64,64],iconAnchor:[32,32]});
  L.marker(pt,{icon:icon}).addTo(map);
  var card=D.createElement('div');card.className='map__card';card.innerHTML='<b>Магия</b>Чапаева, 7Б<br>с 8:00 до 20:00';
  $('.map').appendChild(card);
  if(W.innerWidth<=760)map.dragging.disable();
}

/* ---------- курсор и звёздная пыль ---------- */
var cursor=$('.cursor'),ring=$('.cursor__ring'),label=$('.cursor__ring i'),dot=$('.cursor__dot');
function bindCursor(root){
  if(!FINE)return;
  $$('[data-cur]',root).forEach(function(el){
    el.addEventListener('mouseenter',function(){cursor.classList.add('is-ph');label.textContent=el.dataset.cur});
    el.addEventListener('mouseleave',function(){cursor.classList.remove('is-ph')});
  });
}
if(FINE&&!RM){
  D.body.classList.add('has-cur');
  var mx=-100,my=-100,rx=-100,ry=-100;
  var dust=$('.dust'),dctx=dust.getContext('2d'),parts=[],dpr=Math.min(W.devicePixelRatio||1,2);
  function ds(){dust.width=innerWidth*dpr;dust.height=innerHeight*dpr;dctx.setTransform(dpr,0,0,dpr,0,0)}ds();W.addEventListener('resize',ds);
  var lx=0,ly=0;
  D.addEventListener('mousemove',function(e){
    mx=e.clientX;my=e.clientY;
    var d=Math.hypot(mx-lx,my-ly);
    if(d>14&&!cursor.classList.contains('is-ph')){lx=mx;ly=my;parts.push({x:mx,y:my,vx:(Math.random()-.5)*.6,vy:Math.random()*.6+.2,r:Math.random()*2.2+1.2,l:1,rot:Math.random()*3})}
    if(parts.length>40)parts.shift();
  });
  D.addEventListener('mouseleave',function(){cursor.classList.add('is-hide')});
  D.addEventListener('mouseenter',function(){cursor.classList.remove('is-hide')});
  $$('a,button,label').forEach(function(el){
    if(el.closest('[data-cur]'))return;
    el.addEventListener('mouseenter',function(){cursor.classList.add('is-btn')});
    el.addEventListener('mouseleave',function(){cursor.classList.remove('is-btn')});
  });
  box.addEventListener('mouseover',function(e){if(e.target.closest('label'))cursor.classList.add('is-btn')});
  box.addEventListener('mouseout',function(e){if(e.target.closest('label'))cursor.classList.remove('is-btn')});
  list.addEventListener('mouseover',function(e){if(e.target.closest('button'))cursor.classList.add('is-btn')});
  list.addEventListener('mouseout',function(e){if(e.target.closest('button'))cursor.classList.remove('is-btn')});
  bindCursor(D);
  (function tick(){
    rx+=(mx-rx)*.18;ry+=(my-ry)*.18;
    dot.style.transform='translate3d('+mx+'px,'+my+'px,0)';
    ring.style.transform='translate3d('+rx+'px,'+ry+'px,0)';
    dctx.clearRect(0,0,innerWidth,innerHeight);
    for(var i=parts.length-1;i>=0;i--){var p=parts[i];p.x+=p.vx;p.y+=p.vy;p.l-=.022;p.rot+=.05;
      if(p.l<=0){parts.splice(i,1);continue}
      dctx.save();dctx.translate(p.x,p.y);dctx.rotate(p.rot);dctx.globalAlpha=p.l;dctx.fillStyle='#e7c59a';
      var r=p.r*p.l*1.6;dctx.beginPath();dctx.moveTo(0,-r*2);dctx.quadraticCurveTo(0,0,r*2,0);dctx.quadraticCurveTo(0,0,0,r*2);dctx.quadraticCurveTo(0,0,-r*2,0);dctx.quadraticCurveTo(0,0,0,-r*2);dctx.fill();dctx.restore()}
    requestAnimationFrame(tick);
  })();
  // магнитные кнопки
  $$('.btn--berry,.ico').forEach(function(b){
    b.addEventListener('mousemove',function(e){var r=b.getBoundingClientRect();b.style.transform='translate('+((e.clientX-r.left-r.width/2)*.18)+'px,'+((e.clientY-r.top-r.height/2)*.25)+'px)'});
    b.addEventListener('mouseleave',function(){b.style.transform=''});
  });
}

/* ---------- активный пункт меню ---------- */
var navA=$$('.nav a');
var so=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){navA.forEach(function(a){a.classList.toggle('is-on',a.getAttribute('href')==='#'+e.target.id)})}})},{rootMargin:'-45% 0px -50% 0px'});
navA.forEach(function(a){var s=$(a.getAttribute('href'));if(s)so.observe(s)});

W.addEventListener('scroll',onScroll,{passive:true});
onScroll();
})();
