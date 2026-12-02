(function(){
'use strict';
var WA='79940634401';
var fmt=function(n){return n.toLocaleString('ru-RU').replace(/\s/g,' ')+' ₽'};

/* ---------- прайс (Dikidi для ногтей, 2ГИС для остального) ---------- */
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

var list=document.getElementById('priceList');
function renderPrices(tab){
  list.innerHTML=PRICES[tab].map(function(r,i){
    var price=r.to?('от '+fmt(r.p).replace(' ₽','')+' до '+fmt(r.to)):((r.from?'от ':'')+fmt(r.p));
    return '<div class="prow"><button class="prow__btn" type="button"'+(r.d?'':' disabled')+' aria-expanded="false">'+
      '<span class="prow__name">'+r.n+(r.s?'<small>'+r.s+'</small>':'')+'</span>'+
      '<span class="prow__time">'+(r.t||'')+'</span>'+
      '<span class="prow__price">'+price+'</span><span class="prow__pl" aria-hidden="true"></span></button>'+
      (r.d?'<div class="prow__more"><div><p>'+r.d+'</p></div></div>':'')+'</div>';
  }).join('');
  list.classList.remove('is-swap');void list.offsetWidth;list.classList.add('is-swap');
}
list.addEventListener('click',function(e){
  var b=e.target.closest('.prow__btn');if(!b||b.disabled)return;
  var row=b.parentNode,open=!row.classList.contains('is-open');
  row.classList.toggle('is-open',open);b.setAttribute('aria-expanded',open);
});
var ptabs=document.getElementById('priceTabs');
function setTab(tab){
  ptabs.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-selected',x.dataset.tab===tab)});
  renderPrices(tab);
}
ptabs.addEventListener('click',function(e){var b=e.target.closest('button');if(b)setTab(b.dataset.tab)});
document.querySelectorAll('.srv__card').forEach(function(c){c.addEventListener('click',function(){setTab(c.dataset.tab)})});
renderPrices('nails');

/* ---------- калькулятор визита ---------- */
var GROUPS=[
  {id:'hands',idx:'Н',t:'Руки',opts:[
    {n:'Не нужно',p:0},
    {n:'Без покрытия',p:1500,from:1},
    {n:'С покрытием',p:2500,from:1,design:1},
    {n:'Наращивание',p:3500,from:1,design:1,len:1},
    {n:'Коррекция',p:3000,from:1,design:1,len:1},
    {n:'Мужской',p:1700,from:1}
  ]},
  {id:'feet',idx:'П',t:'Педикюр',opts:[
    {n:'Не нужно',p:0},
    {n:'Пальчики с покрытием',p:2300,from:1},
    {n:'С обработкой стоп',p:2700}
  ]},
  {id:'lash',idx:'Р',t:'Ресницы',opts:[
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
  {id:'brow',idx:'Б',t:'Брови',opts:[
    {n:'Не нужно',p:0},
    {n:'Оформление',p:800},
    {n:'Ламинирование',p:1500},
    {n:'Оформление и ламинирование',p:1800},
    {n:'Мужское',p:700}
  ]}
];
var box=document.getElementById('calcGroups');
box.innerHTML=GROUPS.map(function(g){
  var o=g.opts.map(function(x,i){
    return '<label class="opt"><input type="radio" name="'+g.id+'" value="'+i+'"'+((g.id==='hands'?i===2:i===0)?' checked':'')+'><span>'+x.n+(x.p?' <em>'+(x.from?'от ':'')+fmt(x.p)+'</em>':'')+'</span></label>';
  }).join('');
  var ex='';
  if(g.id==='hands')ex='<div class="extras" hidden><label class="chk" data-k="design"><input type="checkbox" name="design"><span>Дизайн <em>+200…400 ₽</em></span></label><label class="chk" data-k="len"><input type="checkbox" name="len"><span>Длина больше «тройки» <em>+500 ₽</em></span></label></div>';
  if(g.id==='lash')ex='<div class="extras" hidden><label class="chk" data-k="low"><input type="checkbox" name="low"><span>Нижние ресницы <em>+800 ₽</em></span></label></div>';
  return '<div class="cg" data-g="'+g.id+'"><div class="cg__top"><span class="cg__ttl"><span class="idx">'+g.idx+'</span>'+g.t+'</span><span class="cg__sum"></span></div><div class="opts">'+o+'</div>'+ex+'</div>';
}).join('');

var billList=document.getElementById('billList'),billSum=document.getElementById('billSum'),billNote=document.getElementById('billNote'),billSend=document.getElementById('billSend'),mini=document.getElementById('calcMini');
function calc(){
  var lines=[],min=0,max=0,anyFrom=false,txt=[];
  GROUPS.forEach(function(g){
    var el=box.querySelector('[data-g="'+g.id+'"]');
    var i=+el.querySelector('input[type=radio]:checked').value,o=g.opts[i];
    var ex=el.querySelector('.extras'),gsum=el.querySelector('.cg__sum');
    if(ex){
      var showD=!!o.design,showL=!!o.len,showLow=!!o.low;
      ex.querySelectorAll('.chk').forEach(function(c){
        var k=c.dataset.k,on=(k==='design'&&showD)||(k==='len'&&showL)||(k==='low'&&showLow);
        c.style.display=on?'':'none';if(!on)c.querySelector('input').checked=false;
      });
      ex.hidden=!(showD||showL||showLow);
    }
    if(!o.p){gsum.textContent='';return}
    var lo=o.p,hi=o.p,name=g.t+': '+o.n.toLowerCase();
    if(g.id==='hands')name='Маникюр: '+o.n.toLowerCase();
    if(g.id==='feet')name='Педикюр: '+o.n.toLowerCase();
    if(g.id==='lash'&&o.n.indexOf('Ламин')!==0)name='Ресницы: '+o.n;
    if(g.id==='lash'&&o.n.indexOf('Ламин')===0)name=o.n;
    if(g.id==='brow')name='Брови: '+o.n.toLowerCase();
    if(o.from)anyFrom=true;
    lines.push([name,(o.from?'от ':'')+fmt(o.p)]);
    if(ex){
      if(ex.querySelector('[name=design]')&&ex.querySelector('[name=design]').checked){lo+=200;hi+=400;lines.push(['Дизайн','200…400 ₽'])}
      if(ex.querySelector('[name=len]')&&ex.querySelector('[name=len]').checked){lo+=500;hi+=500;lines.push(['Длина больше «тройки»','+'+fmt(500)])}
      if(ex.querySelector('[name=low]')&&ex.querySelector('[name=low]').checked){lo+=800;hi+=800;lines.push(['Нижние ресницы','+'+fmt(800)])}
    }
    gsum.textContent=(o.from||lo!==hi?'от ':'')+fmt(lo);
    min+=lo;max+=hi;
  });
  billList.innerHTML=lines.length?lines.map(function(l){return '<li><span>'+l[0]+'</span><b>'+l[1]+'</b></li>'}).join(''):'<li class="bill__empty">Пока ничего не выбрано</li>';
  var sum=!lines.length?fmt(0):(min===max?(anyFrom?'от ':'')+fmt(min):'от '+fmt(min));
  billSum.innerHTML=sum;
  billNote.textContent=!lines.length?'Выберите хотя бы одну услугу':(min!==max?'С дизайном до '+fmt(max)+'. ':'')+(anyFrom?'Цена «от» зависит от мастера, точную сумму назовут при записи.':'Цены по прайсу студии.');
  if(mini){mini.querySelector('b').innerHTML=sum;mini.classList.toggle('has',!!lines.length)}
  var msg='Здравствуйте! Хочу записаться:\n'+lines.map(function(l){return '• '+l[0]+' ('+l[1].replace(/ /g,' ')+')'}).join('\n')+'\nИтого по прайсу: '+sum.replace(/ /g,' ')+'\nПодскажите, пожалуйста, свободное время.';
  billSend.href='https://wa.me/'+WA+(lines.length?'?text='+encodeURIComponent(msg):'');
}
box.addEventListener('change',calc);
calc();

/* ---------- карты на первом экране ---------- */
var deck=document.querySelector('.hero__deck');
var hint=document.querySelector('.hero__hint');
requestAnimationFrame(function(){setTimeout(function(){deck.classList.add('is-dealt')},350)});
deck.querySelectorAll('.pcard').forEach(function(c){
  c.addEventListener('click',function(){c.classList.toggle('is-flipped');hint.style.opacity='0'});
});

/* ---------- работы: фильтр и просмотр ---------- */
var wt=document.getElementById('workTabs'),grid=document.getElementById('worksGrid');
wt.addEventListener('click',function(e){
  var b=e.target.closest('button');if(!b)return;
  wt.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-selected',x===b)});
  grid.querySelectorAll('figure').forEach(function(f){f.classList.toggle('is-hidden',b.dataset.f!=='all'&&f.dataset.c!==b.dataset.f)});
});
var lb=document.getElementById('lb'),lbImg=lb.querySelector('img');
grid.addEventListener('click',function(e){
  var im=e.target.closest('figure img');if(!im)return;
  lbImg.src=im.src;lbImg.alt=im.alt;lb.classList.add('is-open');lb.setAttribute('aria-hidden','false');
});
lb.addEventListener('click',function(){lb.classList.remove('is-open');lb.setAttribute('aria-hidden','true')});
document.addEventListener('keydown',function(e){if(e.key==='Escape'){lb.classList.remove('is-open');closeMenu()}});

/* ---------- отзывы ---------- */
var revs=document.getElementById('revs');
document.querySelectorAll('.rbtn').forEach(function(b){
  b.addEventListener('click',function(){
    var card=revs.querySelector('.rev');var step=card.getBoundingClientRect().width+20;
    revs.scrollBy({left:step*(+b.dataset.dir),behavior:'smooth'});
  });
});

/* ---------- меню ---------- */
var root=document.documentElement,burger=document.querySelector('.burger'),mm=document.querySelector('.mmenu');
function closeMenu(){root.classList.remove('menu-open');burger.setAttribute('aria-expanded','false');mm.setAttribute('aria-hidden','true');if(window.lenis)lenis.start()}
burger.addEventListener('click',function(){
  var open=!root.classList.contains('menu-open');
  if(!open){closeMenu();return}
  root.classList.add('menu-open');burger.setAttribute('aria-expanded','true');mm.setAttribute('aria-hidden','false');if(window.lenis)lenis.stop();
});
mm.querySelectorAll('a').forEach(function(a){a.addEventListener('click',closeMenu)});

/* ---------- плавная прокрутка ---------- */
var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if(window.Lenis&&!reduce){
  window.lenis=new Lenis({duration:1.1,smoothWheel:true});
  (function raf(t){lenis.raf(t);requestAnimationFrame(raf)})(0);
  document.querySelectorAll('a[href^="#"]').forEach(function(a){
    a.addEventListener('click',function(e){
      var id=a.getAttribute('href');if(id.length<2)return;var t=document.querySelector(id);if(!t)return;
      e.preventDefault();lenis.start();lenis.scrollTo(t,{offset:-76});
    });
  });
  var logo=document.querySelector('.logo');logo.addEventListener('click',function(e){e.preventDefault();lenis.scrollTo(0)});
}

/* ---------- шапка, плавающая кнопка ---------- */
var hdr=document.querySelector('.hdr'),fab=document.querySelector('.fab'),calcSec=document.getElementById('calc'),finalSec=document.querySelector('.final');
function onScroll(){
  var y=window.scrollY;
  hdr.classList.toggle('is-scrolled',y>10);
  var fr=finalSec.getBoundingClientRect();
  fab.classList.toggle('is-on',y>window.innerHeight*.8&&fr.top>window.innerHeight);
  var cr=calcSec.getBoundingClientRect();
  root.classList.toggle('calc-on',cr.top<window.innerHeight*.5&&cr.bottom>window.innerHeight*.5);
}
window.addEventListener('scroll',onScroll,{passive:true});onScroll();

/* ---------- появление ---------- */
var rv=document.querySelectorAll('.head,.honest__head,.studio__txt,.care__head,.faq__head,.contacts__txt,.final__lead');
rv.forEach(function(el){el.classList.add('rv')});
if('IntersectionObserver' in window){
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('is-in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -8% 0px'});
  rv.forEach(function(el){io.observe(el)});
}else rv.forEach(function(el){el.classList.add('is-in')});

/* ---------- курсор ---------- */
if(window.matchMedia('(hover: hover) and (pointer: fine)').matches&&!reduce){
  var cur=document.querySelector('.cursor'),x=0,y=0,cx=0,cy=0;
  root.classList.add('has-cursor');
  document.addEventListener('mousemove',function(e){x=e.clientX;y=e.clientY;if(!cur.classList.contains('is-live')){cx=x;cy=y;cur.classList.add('is-live')}});
  (function loop(){cx+=(x-cx)*.22;cy+=(y-cy)*.22;cur.style.transform='translate('+cx+'px,'+cy+'px)';requestAnimationFrame(loop)})();
  document.addEventListener('mouseover',function(e){
    var t=e.target;
    cur.classList.toggle('is-book',!!t.closest('.book,.btn--wine,#billSend'));
    cur.classList.toggle('is-img',!t.closest('.book,.btn,.pcard')&&!!t.closest('.works figure,.studio__ph'));
    cur.classList.toggle('is-link',!t.closest('.book,.btn--wine,#billSend')&&!!t.closest('a,button,label,summary'));
  });
  document.addEventListener('mouseleave',function(){root.classList.remove('has-cursor')});
  document.addEventListener('mouseenter',function(){root.classList.add('has-cursor')});
}

/* ---------- карта ---------- */
if(window.L){
  var pt=[50.544592,136.988095];
  var map=L.map('map',{scrollWheelZoom:false,zoomControl:true,attributionControl:true}).setView(pt,16);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(map);
  var icon=L.divIcon({className:'',html:'<div class="pin"><svg viewBox="0 0 40 40"><path d="M20 9l2.6 7.4 7.4 2.6-7.4 2.6L20 29l-2.6-7.4L10 19l7.4-2.6z" fill="currentColor"/></svg></div>',iconSize:[54,54],iconAnchor:[27,27]});
  L.marker(pt,{icon:icon}).addTo(map).bindPopup('<div class="pin-tip">Магия здесь<br>Чапаева, 7Б</div>');
  map.attributionControl.setPrefix(false);
}
})();
