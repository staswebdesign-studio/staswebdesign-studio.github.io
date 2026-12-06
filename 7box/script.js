(function(){
'use strict';
var WA='79241034079', TG='https://t.me/+79142132369';
var $=function(s,c){return (c||document).querySelector(s)};
var $$=function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s))};
var fmt=function(n){return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,' ')+' ₽'};
var ic=function(id){return '<svg><use href="#i-'+id+'"/></svg>'};

/* ---------- данные прайса (2ГИС, обновлено 11.11.2025) ---------- */
var CATS=[
 {id:'hod',n:'Ходовая и рулевое',z:'Подвеска',x:77.5,y:76},
 {id:'torm',n:'Тормоза',z:'Тормоза',x:23.75,y:76},
 {id:'dvig',n:'Двигатель',z:'Двигатель',x:80,y:55},
 {id:'ohl',n:'Охлаждение',z:'Охлаждение',x:91,y:65},
 {id:'trans',n:'Коробка и кардан',z:'Коробка',x:50,y:86},
 {id:'vyhl',n:'Выхлоп',z:'Выхлоп',x:11,y:85},
 {id:'el',n:'Электрика',z:'Электрика',x:63,y:37},
 {id:'to',n:'ТО и фильтры',z:'ТО',x:39,y:61},
 {id:'kuz',n:'Кузов',z:null}
];
var W=[
 ['hod','sharovaya','Перепрессовка шаровой опоры','со снятием рычага',1200],
 ['hod','tyaga','Замена рулевой тяги или наконечника','',1000],
 ['hod','stupica','Замена ступичного подшипника','',1600],
 ['hod','privod','Замена приводного вала','',1600],
 ['hod','amort','Замена амортизатора, стойки, опоры, пыльника или пружины','',1200],
 ['hod','shrus','Замена ШРУС','',1600],
 ['hod','reika','Замена рулевой рейки','',5000],
 ['hod','link','Замена линка стабилизатора','',600],
 ['torm','kolodki-d','Замена дисковых колодок','',800],
 ['torm','kolodki-b','Замена барабанных колодок','',1500],
 ['torm','diski','Замена тормозных дисков','пара',1600],
 ['torm','tj','Замена тормозной жидкости','',1500],
 ['torm','cil','Замена тормозного цилиндра','',1200],
 ['torm','supp','Замена суппорта','',800],
 ['dvig','diag','Диагностика двигателя','',1500],
 ['dvig','kollektor','Снятие и установка впускного коллектора','',1500],
 ['ohl','antifriz','Замена охлаждающей жидкости','',800],
 ['ohl','termostat','Замена термостата','',600],
 ['ohl','vent','Замена вентилятора радиатора','',2000],
 ['ohl','radiator','Замена радиатора системы охлаждения','',1500],
 ['ohl','pompa','Замена помпы','',1500],
 ['trans','kpp','Замена КПП','',10000],
 ['trans','akpp','Замена масла АКПП, частичная','без замены фильтра',800],
 ['trans','mkpp','Замена масла МКПП','',800],
 ['trans','krest','Замена крестовины карданного вала','',1200],
 ['trans','shpric','Шприцевание карданного вала','',50,1],
 ['vyhl','vyhl-sb','Замена выхлопной системы в сборе','',2500],
 ['vyhl','gofra','Замена гофры приёмной трубы','',2500],
 ['vyhl','glush','Замена глушителя','',1500],
 ['vyhl','plamya','Установка пламегасителя','',1500],
 ['vyhl','prokl','Замена прокладки выхлопной трубы','',100],
 ['vyhl','pug','Замена пуговицы глушителя','',200,1],
 ['el','benzonasos','Замена бензонасоса','',1500],
 ['el','generator','Замена или ремонт генератора','',1500],
 ['el','starter','Замена или ремонт стартера','',1500],
 ['el','lambda','Замена кислородного датчика','лямбда‑зонд',1500],
 ['to','maslo','Замена масла и масляного фильтра','масло и фильтр покупаете у нас, без снятия защиты',1],
 ['to','vozd','Замена воздушного фильтра','',200],
 ['to','salon','Замена салонного фильтра','',300],
 ['to','toplf','Замена проточного топливного фильтра','',500],
 ['to','toplp','Замена погружного топливного фильтра','без снятия бензобака',1500],
 ['to','svechi','Замена свечей зажигания','',150],
 ['to','maslo-ngn','Моторное масло NGN 5W‑40 Gold SN/CF, 4 л','синтетика, товар',4481,1],
 ['kuz','steklo','Замена стекла двери','',1500]
].map(function(a){return {c:a[0],id:a[1],n:a[2],s:a[3],p:a[4],fix:!!a[5]}});
var byId={};W.forEach(function(w){byId[w.id]=w});
var sel=[]; // выбранные id
var diagT=$('#diagT');

function catName(id){for(var i=0;i<CATS.length;i++)if(CATS[i].id===id)return CATS[i].n}
function priceTxt(w){return (w.fix?'':'от ')+fmt(w.p)}
function total(){var t=0;sel.forEach(function(id){t+=byId[id].p});if(diagT&&diagT.checked&&sel.indexOf('diag')<0)t+=1500;return t}

/* ---------- смета ---------- */
var zonesEl=$('#zones'),worksEl=$('#works'),carEl=$('#carmap'),cur='hod';
CATS.forEach(function(c,i){
  if(!c.z)return;
  var n=i+1;
  var b=document.createElement('button');b.className='zone';b.type='button';b.dataset.z=c.id;b.setAttribute('role','tab');
  b.innerHTML='<i>'+n+'</i>'+c.n;zonesEl.appendChild(b);
  var h=document.createElement('button');h.className='hs';h.type='button';h.dataset.z=c.id;h.style.left=c.x+'%';h.style.top=c.y+'%';h.textContent=n;h.setAttribute('aria-label',c.n);
  carEl.appendChild(h);
});
function setZone(z,scroll){
  cur=z;
  $$('.zone,.hs').forEach(function(b){b.classList.toggle('is-on',b.dataset.z===z)});
  var list=W.filter(function(w){return w.c===z});
  var html='<div class="works__title"><h3>'+catName(z)+'</h3><p>'+list.length+' '+plural(list.length,['работа','работы','работ'])+'</p></div>';
  list.forEach(function(w){
    html+='<label class="work"><input type="checkbox" data-id="'+w.id+'"'+(sel.indexOf(w.id)>-1?' checked':'')+'><span class="cb">'+ic('check')+'</span><span>'+w.n+(w.s?'<small>'+w.s+'</small>':'')+'</span><span class="pr">'+priceTxt(w)+'</span></label>';
  });
  worksEl.innerHTML=html;
  if(scroll){var zb=$('.zone.is-on');if(zb&&zb.scrollIntoView&&zonesEl.scrollWidth>zonesEl.clientWidth){zonesEl.scrollTo({left:zb.offsetLeft-20,behavior:'smooth'})}}
}
function plural(n,f){var a=n%10,b=n%100;return a===1&&b!==11?f[0]:(a>=2&&a<=4&&(b<10||b>=20)?f[1]:f[2])}
zonesEl.addEventListener('click',function(e){var b=e.target.closest('.zone');if(b)setZone(b.dataset.z,true)});
carEl.addEventListener('click',function(e){var b=e.target.closest('.hs');if(b)setZone(b.dataset.z,true)});
worksEl.addEventListener('change',function(e){var i=e.target.closest('input[data-id]');if(i)toggle(i.dataset.id,i.checked)});
if(diagT)diagT.addEventListener('change',render);

function toggle(id,on){
  var k=sel.indexOf(id);
  if(on&&k<0)sel.push(id);
  if(!on&&k>-1)sel.splice(k,1);
  render();
}
function waText(){
  var t='Здравствуйте! Хочу записаться в 7 BOX.\n';
  if(sel.length||(diagT&&diagT.checked)){
    t+='Смета с сайта:\n';
    sel.forEach(function(id){var w=byId[id];t+='• '+w.n+': '+priceTxt(w).replace(/ /g,' ')+'\n'});
    if(diagT&&diagT.checked&&sel.indexOf('diag')<0)t+='• Диагностика двигателя: от 1 500 ₽\n';
    t+='Итого работа от '+fmt(total()).replace(/ /g,' ')+'\n';
  }
  t+='Машина: ';
  return t;
}
function render(){
  var ul=$('#billList');
  var n=sel.length+((diagT&&diagT.checked&&sel.indexOf('diag')<0)?1:0);
  if(!sel.length){ul.innerHTML='<li class="bill__empty" style="display:block;border:0">Пока пусто. Нажмите на узел машины и отметьте работы, или добавьте их из прайса ниже.</li>'}
  else ul.innerHTML=sel.map(function(id){var w=byId[id];return '<li><span>'+w.n+'</span><span class="p">'+priceTxt(w)+'</span><button type="button" data-rm="'+id+'" aria-label="Убрать">'+ic('x')+'</button></li>'}).join('');
  $('.js-bill-n').textContent=n+' '+plural(n,['работа','работы','работ']);
  $('#billSum').textContent=fmt(total());
  $('#billSend').href='https://wa.me/'+WA+'?text='+encodeURIComponent(waText());
  $$('#works input[data-id]').forEach(function(i){i.checked=sel.indexOf(i.dataset.id)>-1});
  $$('.add[data-id]').forEach(function(b){var on=sel.indexOf(b.dataset.id)>-1;b.classList.toggle('is-on',on);b.setAttribute('aria-label',on?'Убрать из сметы':'Добавить в смету')});
  $('#miniN').textContent=n+' '+plural(n,['работа','работы','работ']);
  $('#miniSum').textContent=fmt(total());
  miniState();
}
$('#billList').addEventListener('click',function(e){var b=e.target.closest('[data-rm]');if(b)toggle(b.dataset.rm,false)});

/* кнопки направлений ведут в смету на нужный узел */
$$('.dir[data-zone]').forEach(function(a){a.addEventListener('click',function(){setZone(a.dataset.zone)})});

/* ---------- прайс ---------- */
var plBody=$('#plBody'),plTabs=$('#plTabs'),plQ=$('#plSearch'),plCat='all';
var tabs=[{id:'all',n:'Все'}].concat(CATS);
plTabs.innerHTML=tabs.map(function(c){return '<button class="tab'+(c.id==='all'?' is-on':'')+'" type="button" data-c="'+c.id+'">'+c.n+'</button>'}).join('');
plTabs.addEventListener('click',function(e){var b=e.target.closest('.tab');if(!b)return;plCat=b.dataset.c;$$('.tab',plTabs).forEach(function(t){t.classList.toggle('is-on',t===b)});drawPL()});
plQ.addEventListener('input',drawPL);
function norm(s){return s.toLowerCase().replace(/ё/g,'е')}
function drawPL(){
  var q=norm(plQ.value.trim()),html='',cnt=0;
  CATS.forEach(function(c){
    if(plCat!=='all'&&plCat!==c.id)return;
    var list=W.filter(function(w){return w.c===c.id&&(!q||norm(w.n+' '+w.s+' '+c.n).indexOf(q)>-1)});
    if(!list.length)return;cnt+=list.length;
    html+='<div class="pl__grp"><h3><span>'+c.n+'</span><span>'+list.length+'</span></h3>';
    list.forEach(function(w){html+='<div class="pl__row"><span>'+w.n+(w.s?'<small>'+w.s+'</small>':'')+'</span><span class="p">'+(w.fix?'':'<em>от </em>')+fmt(w.p)+'</span><button class="add" type="button" data-id="'+w.id+'">'+ic('plus')+'</button></div>'});
    html+='</div>';
  });
  plBody.innerHTML=html||'<div class="pl__empty">Такой работы нет в прайсе. Позвоните, скажем цену: <a href="tel:+74217345900"><b>+7 (4217) 345‑900</b></a></div>';
  $('#plCount').textContent=cnt+' '+plural(cnt,['работа','работы','работ']);
  render();
}
plBody.addEventListener('click',function(e){var b=e.target.closest('.add');if(b)toggle(b.dataset.id,sel.indexOf(b.dataset.id)<0)});

/* мини‑смета снизу, когда раздел сметы не виден */
var mini=$('#miniBill'),smetaVis=true,fab=$('.fab');
function miniState(){var on=sel.length>0&&!smetaVis;mini.classList.toggle('is-on',on);if(fab)fab.classList.toggle('is-hidden',on)}
if('IntersectionObserver' in window){new IntersectionObserver(function(en){smetaVis=en[0].isIntersecting;miniState()},{threshold:0.05}).observe($('#smeta'))}

/* ---------- марки ---------- */
var BR=[['Toyota','тойота'],['Nissan','ниссан'],['Honda','хонда'],['Mazda','мазда'],['Mitsubishi','мицубиси митсубиси мицубиши'],['Subaru','субару'],['Lexus','лексус'],['Suzuki','сузуки судзуки'],['Daihatsu','дайхатсу'],['Infiniti','инфинити'],['Acura','акура'],['Isuzu','исузу'],['Kia','киа кия'],['Hyundai','хендай хундай хёндай хендэ хюндай'],['SsangYong','ссангйонг санйонг саньенг'],['Daewoo','дэу деу'],['Haval','хавал хавейл'],['Renault','рено дастер duster логан logan'],['Peugeot','пежо'],['Citroen','ситроен'],['Volkswagen','фольксваген vw'],['Volvo','вольво'],['Ford','форд'],['Chevrolet','шевроле шеви нива'],['Chrysler','крайслер'],['Dodge','додж'],['Jeep','джип'],['GMC','джиэмси'],['Lincoln','линкольн'],['Lada (ВАЗ)','лада ваз жигули приора гранта веста калина нива'],['УАЗ','uaz уаз патриот буханка'],['ТагАЗ','tagaz тагаз']];
var PARTS_ONLY=[['Audi','ауди'],['BMW','бмв бэха'],['Opel','опель'],['Skoda','шкода'],['Datsun','датсун']];
var bList=$('#bList'),bIn=$('#bInput'),bRes=$('#bRes');
bList.innerHTML=BR.map(function(b){return '<span>'+b[0]+'</span>'}).join('');
var bSpans=$$('span',bList);
bIn.addEventListener('input',function(){
  var q=norm(bIn.value.trim());
  bRes.className='bres';
  if(!q){bSpans.forEach(function(s){s.classList.remove('hit','dim')});bRes.textContent='32 марки в работе. Начните вводить название.';return}
  var hits=[];
  BR.forEach(function(b,i){var ok=norm(b[0]+' '+b[1]).split(/[\s()]+/).some(function(w){return w.indexOf(q)===0});bSpans[i].classList.toggle('hit',ok);bSpans[i].classList.toggle('dim',!ok);if(ok)hits.push(b[0])});
  if(hits.length){bRes.className='bres ok';bRes.innerHTML='Да, '+hits.slice(0,3).join(', ')+(hits.length>3?' и ещё '+(hits.length-3):'')+' в нашем списке. <a href="#zapis">Записаться на осмотр</a>'}
  else{
    var p=PARTS_ONLY.filter(function(b){return norm(b[0]+' '+b[1]).split(/\s+/).some(function(w){return w.indexOf(q)===0})});
    if(p.length){bRes.className='bres no';bRes.innerHTML='Запчасти на '+p[0][0]+' возим под заказ. По ремонту позвоните, скажем честно, возьмёмся ли: <a href="tel:+74217345900">345‑900</a>'}
    else if(q.length>1){bRes.className='bres no';bRes.innerHTML='Такой марки нет в нашем списке. Позвоните, подскажем: <a href="tel:+74217345900">345‑900</a>'}
  }
});

/* ---------- форма записи ---------- */
var form=$('#bookForm'),whenSel=$('#fWhen'),whenVal='В ближайшие дни';
whenSel.querySelector('button').addEventListener('click',function(e){e.stopPropagation();whenSel.classList.toggle('is-open')});
$$('li',whenSel).forEach(function(li){li.addEventListener('click',function(){whenVal=li.textContent;$$('li',whenSel).forEach(function(x){x.classList.toggle('is-on',x===li)});whenSel.querySelector('button span').textContent=whenVal;whenSel.classList.remove('is-open')})});
document.addEventListener('click',function(){whenSel.classList.remove('is-open')});
function fillWhat(){
  var f=$('#fWhat');if(f.value.trim())return;
  var a=sel.map(function(id){return byId[id].n});
  if(diagT&&diagT.checked&&sel.indexOf('diag')<0)a.push('Диагностика двигателя');
  if(a.length)f.value='Из сметы: '+a.join(', ');
}
$('#billForm').addEventListener('click',fillWhat);
$$('[data-preset]').forEach(function(a){a.addEventListener('click',function(){var f=$('#fWhat');if(!f.value.trim())f.value=a.dataset.preset})});
form.addEventListener('submit',function(e){
  e.preventDefault();
  var ph=$('#fPhone');
  if(ph.value.replace(/\D/g,'').length<10){ph.classList.add('err');ph.focus();return}
  ph.classList.remove('err');
  var t='Здравствуйте! Заявка с сайта 7 BOX.\n';
  if($('#fName').value.trim())t+='Имя: '+$('#fName').value.trim()+'\n';
  t+='Телефон: '+ph.value.trim()+'\n';
  if($('#fCar').value.trim())t+='Машина: '+$('#fCar').value.trim()+'\n';
  if($('#fWhat').value.trim())t+='Что беспокоит: '+$('#fWhat').value.trim()+'\n';
  t+='Когда удобно: '+whenVal;
  var ch=(form.querySelector('input[name=ch]:checked')||{}).value;
  if(ch==='tg'){
    if(navigator.clipboard)navigator.clipboard.writeText(t).catch(function(){});
    window.open(TG,'_blank','noopener');
    toast('Текст заявки скопирован. Вставьте его в чат Telegram.');
  }else window.open('https://wa.me/'+WA+'?text='+encodeURIComponent(t),'_blank','noopener');
});
$('#fPhone').addEventListener('input',function(){this.classList.remove('err')});
function toast(m){var d=document.createElement('div');d.textContent=m;d.style.cssText='position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:90;background:#1C1D1F;color:#fff;padding:14px 20px;border-radius:14px;font-size:14.5px;max-width:90vw;box-shadow:0 14px 30px -10px rgba(0,0,0,.5)';document.body.appendChild(d);setTimeout(function(){d.style.transition='opacity .4s';d.style.opacity='0'},3200);setTimeout(function(){d.remove()},3700)}

/* ---------- открыто сейчас (Владивостокское время) ---------- */
(function(){
  try{
    var parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Vladivostok',weekday:'short',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(new Date());
    var o={};parts.forEach(function(p){o[p.type]=p.value});
    var d=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(o.weekday),m=parseInt(o.hour,10)*60+parseInt(o.minute,10);
    var close=d===0?0:(d===6?18*60:19*60),open=d!==0&&m>=9*60&&m<close;
    var dot=$('.js-open-dot'),txt=$('.js-open-txt');
    if(open){txt.textContent='открыто до '+(close/60)+':00'}else{dot.classList.add('off');txt.textContent=(d===6&&m>=close)||d===0?'откроемся в пн в 9:00':(m<9*60?'откроемся в 9:00':'откроемся завтра в 9:00');if(d===5&&m>=close)txt.textContent='откроемся в сб в 9:00'}
    var key=d===0?'0':(d===6?'6':'1');
    $$('#hours [data-d]').forEach(function(s){if(s.dataset.d===key){s.classList.add('today');s.nextElementSibling.classList.add('today')}});
  }catch(e){}
})();

/* ---------- меню ---------- */
var burger=$('.burger'),mnav=$('.mnav');
var tc=document.querySelector('meta[name=theme-color]'),tc0=tc?tc.content:'';function setTc(o){if(tc)tc.content=o?'#1C1D1F':tc0}
burger.addEventListener('click',function(){var o=document.body.classList.toggle('menu-open');setTc(o);burger.setAttribute('aria-expanded',o);mnav.setAttribute('aria-hidden',!o);if(lenis){o?lenis.stop():lenis.start()}});
$$('.mnav a').forEach(function(a){a.addEventListener('click',function(){document.body.classList.remove('menu-open');setTc(false);burger.setAttribute('aria-expanded',false);mnav.setAttribute('aria-hidden',true);if(lenis)lenis.start()})});
var hdr=$('.hdr');
function onSc(){hdr.classList.toggle('is-scrolled',window.scrollY>10);if(fab)fab.classList.toggle('is-top',window.scrollY<innerHeight*.6)}
window.addEventListener('scroll',onSc,{passive:true});onSc();

/* ---------- плавная прокрутка ---------- */
var lenis=null;
if(window.Lenis&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  lenis=new Lenis({duration:1.1,smoothWheel:true,syncTouch:false});
  (function raf(t){lenis.raf(t);requestAnimationFrame(raf)})(0);
}
$$('a[href^="#"]').forEach(function(a){a.addEventListener('click',function(e){
  var id=a.getAttribute('href');if(id.length<2&&id!=='#')return;
  var t=id==='#top'?document.body:$(id);if(!t)return;
  e.preventDefault();var off=-(hdr.offsetHeight+8);
  if(lenis)lenis.scrollTo(id==='#top'?0:t,{offset:off});else window.scrollTo({top:id==='#top'?0:t.getBoundingClientRect().top+scrollY+off,behavior:'smooth'});
})});

/* ---------- ворота поднимаются ---------- */
var box=$('#box');
function openBox(){box.classList.add('is-open')}
if(document.readyState==='complete')setTimeout(openBox,150);else window.addEventListener('load',function(){setTimeout(openBox,150)});
setTimeout(openBox,1500);

/* ---------- появление ---------- */
if('IntersectionObserver' in window){
  var io=new IntersectionObserver(function(en){en.forEach(function(x){if(x.isIntersecting){x.target.classList.add('is-in');io.unobserve(x.target)}})},{rootMargin:'0px 0px -8% 0px',threshold:0.06});
  $$('.rv').forEach(function(el){io.observe(el)});
}else $$('.rv').forEach(function(el){el.classList.add('is-in')});

/* ---------- галерея ---------- */
var galF=$('#galF');
galF.addEventListener('click',function(e){var b=e.target.closest('.tab');if(!b)return;$$('.tab',galF).forEach(function(t){t.classList.toggle('is-on',t===b)});var f=b.dataset.f;$$('#gal figure').forEach(function(fg){var show=f==='all'||fg.dataset.c===f;fg.classList.toggle('is-hide',!show);if(show)fg.classList.add('is-in')})});

/* ---------- отзывы ---------- */
var revs=$('#revs');
function step(){var c=revs.querySelector('.rev');return c?c.offsetWidth+16:400}
$('#rvPrev').addEventListener('click',function(){revs.scrollBy({left:-step(),behavior:'smooth'})});
$('#rvNext').addEventListener('click',function(){revs.scrollBy({left:step(),behavior:'smooth'})});

/* ---------- аккордеон плавно ---------- */
$$('.acc details').forEach(function(d){
  var s=d.querySelector('summary'),b=d.querySelector('.acc__body');
  s.addEventListener('click',function(e){
    e.preventDefault();
    if(d.open){b.style.height=b.scrollHeight+'px';requestAnimationFrame(function(){b.style.height='0px'});setTimeout(function(){d.open=false;b.style.height=''},450)}
    else{d.open=true;var h=b.scrollHeight;b.style.height='0px';requestAnimationFrame(function(){b.style.height=h+'px'});setTimeout(function(){b.style.height=''},460)}
  });
});

/* ---------- карта ---------- */
if(window.L&&$('#map')){
  var pt=[50.557954,137.003473];
  var map=L.map('map',{scrollWheelZoom:false,zoomControl:true,attributionControl:true}).setView(pt,16);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(map);
  L.marker(pt,{icon:L.divIcon({className:'pin',html:'<svg><use href="#l-badge"/></svg>',iconSize:[56,64],iconAnchor:[28,62]})}).addTo(map);
  map.on('click',function(){map.scrollWheelZoom.enable()});
}

/* ---------- курсор ---------- */
if(matchMedia('(hover:hover) and (pointer:fine)').matches){
  var cu=$('.cur'),cd=$('.cur-dot'),mx=-100,my=-100,cx=-100,cy=-100;
  document.body.classList.add('has-cur');
  document.addEventListener('mousemove',function(e){mx=e.clientX;my=e.clientY;cu.classList.add('is-on');cd.classList.add('is-on');cd.style.transform='translate('+mx+'px,'+my+'px)'});
  document.addEventListener('mouseleave',function(){cu.classList.remove('is-on');cd.classList.remove('is-on')});
  (function loop(){cx+=(mx-cx)*.2;cy+=(my-cy)*.2;cu.style.transform='translate('+cx+'px,'+cy+'px)';requestAnimationFrame(loop)})();
  document.addEventListener('mouseover',function(e){
    var t=e.target;
    var link=t.closest('a,button,label,summary,.work,input,textarea');
    var img=!link&&t.closest('.gal figure,.trust__img,.box__door,.dir__img,.find img,.winter__q');
    var dark=t.closest('.sec--dark,.final,.foot,.ticker,.bill,.oil,.mnav,.find');
    cu.classList.toggle('is-link',!!link);cu.classList.toggle('is-img',!!img);cu.classList.toggle('is-dark',!!dark&&!img);
  });
}

setZone('hod');drawPL();
})();
