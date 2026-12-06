(function(){
  var doc=document.documentElement, body=document.body;
  var WA='79142032199';
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Плавная прокрутка */
  var lenis=null;
  if(window.Lenis && !reduce){
    lenis=new Lenis({duration:1.1,smoothWheel:true});
    (function raf(t){lenis.raf(t);requestAnimationFrame(raf)})(0);
  }
  function go(target){
    var hdrH=document.getElementById('hdr').offsetHeight;
    if(lenis){lenis.scrollTo(target,{offset:-hdrH+1})}
    else{var y=target.getBoundingClientRect().top+window.scrollY-hdrH+1;window.scrollTo({top:y,behavior:'smooth'})}
  }
  document.querySelectorAll('a[href^="#"]').forEach(function(a){
    a.addEventListener('click',function(e){
      var id=a.getAttribute('href');
      if(id.length<2)return;
      var t=document.querySelector(id);
      if(!t)return;
      e.preventDefault();
      closeMenu();
      setTimeout(function(){go(t)},body.classList.contains('menu-was')?250:0);
    });
  });

  /* Шапка */
  var hdr=document.getElementById('hdr');
  function onScroll(){hdr.classList.toggle('is-scrolled',window.scrollY>20)}
  window.addEventListener('scroll',onScroll,{passive:true});onScroll();

  /* Мобильное меню */
  var burger=document.getElementById('burger'), mnav=document.getElementById('mnav');
  function closeMenu(){
    if(!body.classList.contains('menu-open')){body.classList.remove('menu-was');return}
    body.classList.add('menu-was');
    body.classList.remove('menu-open');burger.setAttribute('aria-expanded','false');mnav.setAttribute('aria-hidden','true');
    if(lenis)lenis.start();
  }
  burger.addEventListener('click',function(){
    if(body.classList.contains('menu-open')){closeMenu();return}
    body.classList.add('menu-open');burger.setAttribute('aria-expanded','true');mnav.setAttribute('aria-hidden','false');
    if(lenis)lenis.stop();
  });
  document.addEventListener('keydown',function(e){if(e.key==='Escape')closeMenu()});

  /* Появление */
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.12,rootMargin:'0px 0px -40px 0px'});
  document.querySelectorAll('.reveal').forEach(function(el,i){el.style.transitionDelay=((i%3)*80)+'ms';io.observe(el)});

  /* Калькулятор */
  var KID=4300, ADULT=4000, INDIV=1500;
  var who='kid', kids=1, indivN=2;
  var age=document.getElementById('age'), ageOut=document.getElementById('ageOut'), ageHint=document.getElementById('ageHint');
  var kidRow=document.getElementById('kidRow'), kidsCount=document.getElementById('kidsCount');
  var kidsOut=document.getElementById('kids'), indiv=document.getElementById('indiv'), indivStep=document.getElementById('indivStep'), indivOut=document.getElementById('indivN');
  var lines=document.getElementById('lines'), sum=document.getElementById('sum'), per=document.getElementById('per'), waBtn=document.getElementById('waBtn');
  function fmt(n){return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g,' ')+' ₽'}
  function years(n){var a=n%10,b=n%100;if(a===1&&b!==11)return n+' год';if(a>=2&&a<=4&&(b<12||b>14))return n+' года';return n+' лет'}
  function hint(a){
    if(a<=5)return 'Начинаем с игры: ритм, осанка, координация, первые шаги в паре. Занятие проходит легко, и ребёнок ждёт следующего.';
    if(a<=7)return 'Первые фигуры стандарта и латины, ОФП и хореография. В этом возрасте уже можно готовиться к турнирам для начинающих.';
    if(a<=11)return 'Полная программа стандарта и латины, подготовка к турнирам и первые кубки. Новичков этого возраста тоже берём.';
    return 'Турнирная подготовка, разряды и книжка спортсмена. Если ребёнок начинает с нуля, тренер подберёт группу по уровню.';
  }
  function calc(){
    var a=+age.value;
    ageOut.textContent=years(a);
    age.style.setProperty('--p',((a-4)/12*100)+'%');
    ageHint.textContent=hint(a);
    var hasKid=who!=='adult', hasAdult=who!=='kid';
    kidRow.hidden=!hasKid;kidsCount.hidden=!hasKid;
    var html='', total=0, approx=false;
    if(hasKid){total+=KID*kids;html+='<li><span>Дети с 4 лет'+(kids>1?' × '+kids:'')+'<br><small>2 занятия в неделю</small></span><b>'+fmt(KID*kids)+'</b></li>'}
    if(hasAdult){total+=ADULT;html+='<li><span>Латина для взрослых<br><small>с нуля, без пары</small></span><b>'+fmt(ADULT)+'</b></li>'}
    if(indiv.checked){total+=INDIV*indivN;approx=true;html+='<li><span>Индивидуальные × '+indivN+'</span><b>от '+fmt(INDIV*indivN)+'</b></li>'}
    lines.innerHTML=html;
    sum.textContent=(approx?'от ':'')+fmt(total);
    per.textContent=hasKid?'Детское занятие выходит около '+fmt(Math.round(KID/8))+' при восьми в месяц':'Абонемент на месяц, оплата на месте';
    var t='Здравствуйте! Хочу на пробное занятие в «Фаворит».';
    if(hasKid)t+=' '+(kids>1?'Детей: '+kids+', старшему '+years(a):'Ребёнку '+years(a))+'.';
    if(hasAdult)t+=hasKid?' И мне в латину для взрослых.':' Хочу в латину для взрослых, опыта нет.';
    if(indiv.checked)t+=' Интересуют индивидуальные, '+indivN+' в месяц.';
    t+=' Подскажите расписание, пожалуйста.';
    waBtn.href='https://wa.me/'+WA+'?text='+encodeURIComponent(t);
  }
  document.querySelectorAll('#who button').forEach(function(b){
    b.addEventListener('click',function(){
      document.querySelectorAll('#who button').forEach(function(x){x.classList.toggle('on',x===b)});
      who=b.dataset.who;calc();
    });
  });
  age.addEventListener('input',calc);
  document.querySelectorAll('[data-step]').forEach(function(b){b.addEventListener('click',function(){kids=Math.min(4,Math.max(1,kids+ +b.dataset.step));kidsOut.textContent=kids;calc()})});
  document.querySelectorAll('[data-istep]').forEach(function(b){b.addEventListener('click',function(){indivN=Math.min(12,Math.max(1,indivN+ +b.dataset.istep));indivOut.textContent=indivN;calc()})});
  indiv.addEventListener('change',function(){indivStep.hidden=!indiv.checked;calc()});
  calc();

  /* Танцы */
  var D={
    st:[
      ['Медленный вальс','3/4','от 28 до 30',29,'плавный','Самый плавный танец программы: подъёмы и снижения, широкие повороты, платье летит по паркету. С него обычно начинается знакомство со стандартом.','hero-pair'],
      ['Танго','2/4','от 31 до 33',32,'резкий','Резкие остановки, отрывистые повороты головы и никакого подъёма на носки. Характер, собранность и чёткость в каждом шаге.','standard'],
      ['Венский вальс','3/4','от 58 до 60',59,'кружащийся','Быстрое вращение по кругу почти без остановок. Нужны дыхание и выносливость, поэтому у детей он появляется в программе позже.','hero-pair'],
      ['Медленный фокстрот','4/4','от 28 до 30',29,'скользящий','Самый длинный шаг стандарта: пара будто скользит над полом. Его дольше всего учатся танцевать по-настоящему красиво.','standard'],
      ['Квикстеп','4/4','от 50 до 52',51,'лёгкий','Бег, прыжки и шассе под быстрый свинг. Весёлый танец, который со стороны выглядит как игра.','hero-pair']
    ],
    la:[
      ['Самба','2/4','от 50 до 52',51,'пружинящий','Пружинящее движение и бразильский ритм карнавала. Танец, в котором работает всё тело.','latin-blue'],
      ['Ча-ча-ча','4/4','от 30 до 32',31,'задорный','Задорный танец с узнаваемым счётом «ча-ча-раз». Обычно его первым осваивают в латине и дети, и взрослые.','latin-pair'],
      ['Румба','4/4','от 25 до 27',26,'чувственный','Самый медленный танец латины. Учит владеть телом, держать паузу и не спешить.','kneel'],
      ['Пасодобль','2/4','от 60 до 62',61,'гордый','Испанский марш по мотивам корриды: партнёр в роли тореадора, партнёрша в роли его плаща. Чёткие позы и прямая спина.','latin-blue'],
      ['Джайв','4/4','от 42 до 44',43,'взрывной','Быстрые кики и прыжки под рок-н-ролльный ритм. Последний танец латины и самый энергичный.','latin-pair']
    ]
  };
  var prog='st', cur=0, beatT=null;
  var list=document.getElementById('danceList'), img=document.getElementById('danceImg'), beat=document.getElementById('beat');
  function drawList(){
    list.innerHTML=D[prog].map(function(d,i){return '<li><button type="button" data-i="'+i+'"'+(i===cur?' class="on"':'')+'>'+d[0]+'<small>'+d[1]+'</small></button></li>'}).join('');
    list.querySelectorAll('button').forEach(function(b){b.addEventListener('click',function(){cur=+b.dataset.i;show()})});
  }
  function show(){
    var d=D[prog][cur];
    list.querySelectorAll('button').forEach(function(b,i){b.classList.toggle('on',i===cur)});
    document.getElementById('dName').textContent=d[0];
    document.getElementById('dText').textContent=d[5];
    document.getElementById('dMeter').textContent=d[1];
    document.getElementById('dBars').textContent=d[2];
    document.getElementById('dMood').textContent=d[4];
    var bpm=d[3]*(+d[1][0]);
    document.getElementById('dBpm').textContent=bpm;
    var src='img/'+d[6]+'.webp';
    if(img.getAttribute('src')!==src){img.style.opacity=0;setTimeout(function(){img.src=src;img.alt=d[0]+': пара «Фаворита» на паркете';img.style.opacity=1},250)}
    clearInterval(beatT);
    if(!reduce){beatT=setInterval(function(){beat.classList.remove('pulse');void beat.offsetWidth;beat.classList.add('pulse')},60000/bpm)}
  }
  document.querySelectorAll('[data-prog]').forEach(function(b){
    b.addEventListener('click',function(){
      document.querySelectorAll('[data-prog]').forEach(function(x){x.classList.toggle('on',x===b)});
      prog=b.dataset.prog;cur=0;drawList();show();
    });
  });
  drawList();show();

  /* Галерея */
  document.querySelectorAll('#gFilter button').forEach(function(b){
    b.addEventListener('click',function(){
      document.querySelectorAll('#gFilter button').forEach(function(x){x.classList.toggle('on',x===b)});
      var f=b.dataset.f;
      document.querySelectorAll('#gal figure').forEach(function(fig){fig.classList.toggle('hide',f!=='all'&&fig.dataset.g!==f)});
      if(lenis)lenis.resize();
    });
  });

  /* Аккордеон */
  document.querySelectorAll('.acc details').forEach(function(d){
    var s=d.querySelector('summary'), b=d.querySelector('.acc__b');
    s.addEventListener('click',function(e){
      e.preventDefault();
      if(reduce){d.open=!d.open;return}
      if(d.open){
        b.style.height=b.scrollHeight+'px';
        requestAnimationFrame(function(){b.style.transition='height .45s cubic-bezier(.22,.8,.24,1)';b.style.height='0px'});
        setTimeout(function(){d.open=false;b.style.cssText=''},460);
      }else{
        d.open=true;var h=b.scrollHeight;b.style.height='0px';
        requestAnimationFrame(function(){b.style.transition='height .5s cubic-bezier(.22,.8,.24,1)';b.style.height=h+'px'});
        setTimeout(function(){b.style.cssText='';if(lenis)lenis.resize()},520);
      }
    });
  });

  /* Курсор */
  var cur2=document.querySelector('.cursor');
  if(cur2 && window.matchMedia('(hover:hover) and (pointer:fine)').matches){
    var x=0,y=0,cx=0,cy=0;
    window.addEventListener('mousemove',function(e){x=e.clientX;y=e.clientY;cur2.classList.add('on')});
    document.addEventListener('mouseleave',function(){cur2.classList.remove('on')});
    (function loop(){cx+=(x-cx)*.22;cy+=(y-cy)*.22;cur2.style.transform='translate('+cx+'px,'+cy+'px)';requestAnimationFrame(loop)})();
    document.addEventListener('mouseover',function(e){
      var t=e.target;
      cur2.classList.remove('link','photo','hide');
      if(t.closest('[data-cursor="hide"]'))cur2.classList.add('hide');
      else if(t.closest('a,button,summary,label,input'))cur2.classList.add('link');
      else if(t.closest('[data-cursor="photo"]'))cur2.classList.add('photo');
    });
  }

  /* Карта */
  var mapEl=document.getElementById('map');
  if(window.L && mapEl){
    var pos=[48.467849,135.087455];
    var map=L.map(mapEl,{attributionControl:true,center:pos,zoom:16,scrollWheelZoom:false,dragging:!L.Browser.mobile,tap:false,zoomControl:true});
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(map);
    map.attributionControl.setPrefix(false);
    var icon=L.divIcon({className:'',html:'<div class="pin"><span>Ф</span></div>',iconSize:[54,54],iconAnchor:[27,54],popupAnchor:[0,-50]});
    L.marker(pos,{icon:icon}).addTo(map).bindPopup('<b>Фаворит</b><br>Шеронова, 6, 1 этаж<br>Ежедневно с 9:00 до 20:00');
  }
})();
