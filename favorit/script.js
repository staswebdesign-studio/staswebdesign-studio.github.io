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
    else{var y=target.getBoundingClientRect().top+window.scrollY-hdrH+1;window.scrollTo({top:y,behavior:reduce?'auto':'smooth'})}
  }
  document.querySelectorAll('a[href^="#"]').forEach(function(a){
    a.addEventListener('click',function(e){
      var id=a.getAttribute('href');
      if(id.length<2)return;
      var t=document.querySelector(id);
      if(!t)return;
      e.preventDefault();
      closeMenu();
      setTimeout(function(){go(t)},!reduce && body.classList.contains('menu-was')?250:0);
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
    mnav.inert=true;doc.classList.remove('locked');body.classList.remove('menu-open');burger.setAttribute('aria-expanded','false');burger.setAttribute('aria-label','Открыть меню');mnav.setAttribute('aria-hidden','true');
    if(lenis)lenis.start();
  }
  burger.addEventListener('click',function(){
    if(body.classList.contains('menu-open')){closeMenu();return}
    mnav.inert=false;mnav.scrollTop=0;doc.classList.add('locked');body.classList.add('menu-open');burger.setAttribute('aria-expanded','true');burger.setAttribute('aria-label','Закрыть меню');mnav.setAttribute('aria-hidden','false');
    if(lenis)lenis.stop();
  });
  document.addEventListener('keydown',function(e){
    if(!body.classList.contains('menu-open'))return;
    if(e.key==='Escape'){closeMenu();burger.focus();return}
    if(e.key!=='Tab')return;
    var last=mnav.querySelector('.mnav__soc a:last-child');
    if(e.shiftKey && document.activeElement===burger){e.preventDefault();last.focus()}
    if(!e.shiftKey && document.activeElement===last){e.preventDefault();burger.focus()}
  });
  window.matchMedia('(min-width:1181px)').addEventListener('change',function(e){if(e.matches)closeMenu()});

  /* Появление */
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.12,rootMargin:'0px 0px -40px 0px'});
  document.querySelectorAll('.reveal').forEach(function(el,i){el.style.transitionDelay=((i%3)*80)+'ms';io.observe(el)});

  function animateChange(element, frames, duration){
    if(reduce || !element.animate)return;
    element.getAnimations().filter(function(a){return a.id==='change'}).forEach(function(a){a.cancel()});
    return element.animate(frames,{id:'change',duration:duration,easing:'cubic-bezier(.22,.8,.24,1)'});
  }
  function appear(element){
    animateChange(element,[{opacity:.5,transform:'translateY(4px)'},{opacity:1,transform:'none'}],250);
  }
  function resizeAfter(element, update){
    var before=element.getBoundingClientRect().height;
    element.getAnimations().filter(function(a){return a.id==='change'}).forEach(function(a){a.cancel()});
    update();
    var after=element.getBoundingClientRect().height;
    if(Math.abs(after-before)>1)animateChange(element,[{height:before+'px'},{height:after+'px'}],320);
  }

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
      document.querySelectorAll('#who button').forEach(function(x){x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',String(x===b))});
      if(who===b.dataset.who)return;
      who=b.dataset.who;
      resizeAfter(document.querySelector('.calc__form'),calc);
      if(!kidRow.hidden)appear(kidRow);
      appear(lines);appear(sum);
    });
  });
  age.addEventListener('input',calc);
  document.querySelectorAll('[data-step]').forEach(function(b){b.addEventListener('click',function(){kids=Math.min(4,Math.max(1,kids+ +b.dataset.step));kidsOut.textContent=kids;calc();appear(sum)})});
  document.querySelectorAll('[data-istep]').forEach(function(b){b.addEventListener('click',function(){indivN=Math.min(12,Math.max(1,indivN+ +b.dataset.istep));indivOut.textContent=indivN;calc();appear(sum)})});
  indiv.addEventListener('change',function(){resizeAfter(document.querySelector('.calc__form'),function(){indivStep.hidden=!indiv.checked;calc()});appear(lines)});
  calc();

  /* Танцы */
  var D={
    st:[
      ['Медленный вальс','3/4','от 28 до 30',29,'плавный','Самый плавный танец программы: подъёмы и снижения, широкие повороты, платье летит по паркету. С него обычно начинается знакомство со стандартом.','dance-waltz'],
      ['Танго','2/4','от 31 до 33',32,'резкий','Резкие остановки, отрывистые повороты головы и никакого подъёма на носки. Характер, собранность и чёткость в каждом шаге.','dance-tango'],
      ['Венский вальс','3/4','от 58 до 60',59,'кружащийся','Быстрое вращение по кругу почти без остановок. Нужны дыхание и выносливость, поэтому у детей он появляется в программе позже.','dance-vienna'],
      ['Медленный фокстрот','4/4','от 28 до 30',29,'скользящий','Самый длинный шаг стандарта: пара будто скользит над полом. Его дольше всего учатся танцевать по-настоящему красиво.','dance-foxtrot'],
      ['Квикстеп','4/4','от 50 до 52',51,'лёгкий','Бег, прыжки и шассе под быстрый свинг. Весёлый танец, который со стороны выглядит как игра.','dance-quickstep']
    ],
    la:[
      ['Самба','2/4','от 50 до 52',51,'пружинящий','Пружинящее движение и бразильский ритм карнавала. Танец, в котором работает всё тело.','dance-samba'],
      ['Ча-ча-ча','4/4','от 30 до 32',31,'задорный','Задорный танец с узнаваемым счётом «ча-ча-раз». Обычно его первым осваивают в латине и дети, и взрослые.','dance-cha'],
      ['Румба','4/4','от 25 до 27',26,'чувственный','Самый медленный танец латины. Учит владеть телом, держать паузу и не спешить.','dance-rumba'],
      ['Пасодобль','2/4','от 60 до 62',61,'гордый','Испанский марш по мотивам корриды: партнёр в роли тореадора, партнёрша в роли его плаща. Чёткие позы и прямая спина.','dance-paso'],
      ['Джайв','4/4','от 42 до 44',43,'взрывной','Быстрые кики и прыжки под рок-н-ролльный ритм. Последний танец латины и самый энергичный.','dance-jive']
    ]
  };
  var prog='st', cur=0, beatT=null;
  var list=document.getElementById('danceList'), img=document.getElementById('danceImg'), beat=document.getElementById('beat');
  var photoFocus={st:[24,22,18,24,18],la:[39,16,30,20,25]};
  var dancePhotos=new Map(), danceRequest=0;
  function prepareDance(name){
    if(!dancePhotos.has(name)){
      var image=new Image();
      image.src='img/'+name+'.webp';
      dancePhotos.set(name,image.decode().then(function(){return image}).catch(function(){dancePhotos.delete(name);return null}));
    }
    return dancePhotos.get(name);
  }
  function warmDancePhotos(){Object.values(D).flat().forEach(function(d){prepareDance(d[6])})}
  var danceObserver=new IntersectionObserver(function(entries){
    if(entries.some(function(entry){return entry.isIntersecting})){warmDancePhotos();danceObserver.disconnect()}
  },{rootMargin:'1400px'});
  danceObserver.observe(list);
  window.addEventListener('load',function(){
    if('requestIdleCallback' in window)window.requestIdleCallback(warmDancePhotos,{timeout:1500});
    else setTimeout(warmDancePhotos,250);
  },{once:true});
  function drawList(){
    list.innerHTML=D[prog].map(function(d,i){return '<li><button type="button" data-i="'+i+'"'+(i===cur?' class="on"':'')+'>'+d[0]+'<small>'+d[1]+'</small></button></li>'}).join('');
    list.querySelectorAll('button').forEach(function(b){b.addEventListener('click',function(){if(cur!==+b.dataset.i){cur=+b.dataset.i;show()}})});
  }
  function show(){
    var d=D[prog][cur];
    list.querySelectorAll('button').forEach(function(b,i){b.classList.toggle('on',i===cur);b.setAttribute('aria-pressed',String(i===cur))});
    var bpm=d[3]*(+d[1][0]);
    resizeAfter(document.querySelector('.dance__card'),function(){
      document.getElementById('dName').textContent=d[0];
      document.getElementById('dText').textContent=d[5];
      document.getElementById('dMeter').textContent=d[1];
      document.getElementById('dBars').textContent=d[2];
      document.getElementById('dMood').textContent=d[4];
      document.getElementById('dBpm').textContent=bpm;
    });
    var request=++danceRequest;
    if(img.getAttribute('src')!=='img/'+d[6]+'.webp'){
      prepareDance(d[6]).then(function(next){
        if(!next || request!==danceRequest)return;
        var old=img, frame=old.parentElement;
        old.getAnimations().forEach(function(animation){animation.cancel()});
        frame.replaceChildren(old);
        next.alt=d[0]+' на паркете';
        next.style.objectPosition='50% '+photoFocus[prog][cur]+'%';
        old.removeAttribute('id');
        next.id='danceImg';
        frame.append(next);
        img=next;
        var fade=animateChange(next,[{opacity:0},{opacity:1}],220);
        function cleanup(){if(old!==img)old.remove()}
        if(fade)fade.finished.then(cleanup,cleanup);else cleanup();
      });
    }
    appear(document.querySelector('.dance__info'));
    clearInterval(beatT);
    if(!reduce){beatT=setInterval(function(){beat.classList.remove('pulse');void beat.offsetWidth;beat.classList.add('pulse')},60000/bpm)}
  }
  document.querySelectorAll('[data-prog]').forEach(function(b){
    b.addEventListener('click',function(){
      document.querySelectorAll('[data-prog]').forEach(function(x){x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',String(x===b))});
      if(prog===b.dataset.prog)return;
      prog=b.dataset.prog;cur=0;
      drawList();list.scrollLeft=0;
      appear(list);show();
    });
  });
  drawList();show();

  /* Галерея */
  var gallery=document.getElementById('gal');
  var figures=Array.from(gallery.querySelectorAll('figure'));
  var filter='all', pageSize=8, shown=pageSize, matching=[];
  var more=document.getElementById('galleryMore');
  var viewer=document.getElementById('viewer'), stage=viewer.querySelector('.viewer__stage');
  var index=0, slideRequest=0, opener=null, swipe=null;
  function renderGallery(animate,refilter){
    matching=figures.filter(function(fig){return filter==='all'||fig.dataset.g===filter});
    function update(){
      figures.forEach(function(fig){
        var position=matching.indexOf(fig);
        var visible=position>=0 && position<shown;
        if(!visible || refilter)fig.classList.remove('in');
        fig.hidden=!visible;
        if(!visible)io.unobserve(fig);
        else if(!fig.classList.contains('in')){
          fig.style.transitionDelay=(position%4)*45+'ms';
          io.observe(fig);
        }
      });
      more.hidden=matching.length<=pageSize;
      more.textContent=shown>=matching.length?'Свернуть':'Показать ещё';
    }
    if(animate)resizeAfter(gallery,update);else update();
    if(lenis)lenis.resize();
  }
  figures.forEach(function(fig){
    fig.classList.add('reveal');
    var button=document.createElement('button');
    var image=fig.querySelector('img');
    button.type='button';
    button.setAttribute('aria-label','Открыть фото: '+image.alt);
    fig.append(button);
    button.append(image);
    button.addEventListener('click',function(){
      opener=button;
      index=matching.indexOf(fig);
      viewer.showModal();
      doc.classList.add('locked');
      if(lenis)lenis.stop();
      displaySlide(0);
    });
  });
  document.querySelectorAll('#gFilter button').forEach(function(b){
    b.addEventListener('click',function(){
      if(filter===b.dataset.f)return;
      document.querySelectorAll('#gFilter button').forEach(function(x){x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',String(x===b))});
      filter=b.dataset.f;shown=pageSize;renderGallery(true,true);
    });
  });
  more.addEventListener('click',function(){
    var collapse=shown>=matching.length;
    shown=collapse?pageSize:shown+pageSize;
    renderGallery(true);
    if(collapse)go(document.getElementById('foto'));
  });
  renderGallery(false);
  function displaySlide(direction){
    var request=++slideRequest;
    index=(index+direction+matching.length)%matching.length;
    var source=matching[index].querySelector('img');
    var next=new Image();
    next.src=source.src;
    next.alt=source.alt;
    function display(){
      if(!viewer.open || request!==slideRequest)return;
      var old=stage.lastElementChild;
      stage.replaceChildren();
      if(old)stage.append(old);
      stage.append(next);
      viewer.querySelector('.viewer__caption').textContent=(index+1)+' / '+matching.length+' · '+next.alt;
      var distance=direction*Math.round(stage.clientWidth*.3);
      var animation=animateChange(next,[{opacity:0,transform:'translateX('+distance+'px)'},{opacity:1,transform:'none'}],300);
      if(old){
        animateChange(old,[{opacity:1,transform:'none'},{opacity:0,transform:'translateX('+(-distance)+'px)'}],300);
        if(animation)animation.finished.then(function(){old.remove()},function(){old.remove()});else old.remove();
      }
      [-1,1].forEach(function(offset){
        var neighbor=matching[(index+offset+matching.length)%matching.length].querySelector('img');
        neighbor.loading='eager';
      });
    }
    next.decode().then(display,display);
  }
  viewer.querySelector('.viewer__prev').onclick=function(){displaySlide(-1)};
  viewer.querySelector('.viewer__next').onclick=function(){displaySlide(1)};
  viewer.querySelector('.viewer__close').onclick=function(){viewer.close()};
  viewer.addEventListener('close',function(){
    ++slideRequest;stage.replaceChildren();doc.classList.remove('locked');
    if(lenis)lenis.start();
    if(opener)opener.focus({preventScroll:true});
  });
  viewer.addEventListener('keydown',function(e){
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();displaySlide(e.key==='ArrowRight'?1:-1)}
  });
  stage.addEventListener('pointerdown',function(e){swipe=[e.clientX,e.clientY];stage.setPointerCapture(e.pointerId)});
  stage.addEventListener('pointercancel',function(){swipe=null});
  stage.addEventListener('pointerup',function(e){
    if(!swipe)return;
    var dx=e.clientX-swipe[0],dy=e.clientY-swipe[1];swipe=null;
    if(Math.abs(dx)>40 && Math.abs(dx)>Math.abs(dy))displaySlide(dx>0?-1:1);
  });

  /* Аккордеон */
  document.querySelectorAll('.acc details').forEach(function(details){
    var content=details.querySelector('.acc__b'), expanded=details.open, animation=null;
    details.querySelector('summary').addEventListener('click',function(e){
      e.preventDefault();
      var from=details.open?content.getBoundingClientRect().height:0;
      expanded=!expanded;
      if(animation){animation.onfinish=null;animation.cancel()}
      details.open=true;
      animation=animateChange(content,[{height:from+'px'},{height:(expanded?content.scrollHeight:0)+'px'}],310);
      function finish(){details.open=expanded;if(lenis)lenis.resize()}
      if(animation)animation.onfinish=finish;else finish();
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
    var icon=L.divIcon({className:'',html:'<div class="pin"><img src="img/dancers.svg" alt=""></div>',iconSize:[54,54],iconAnchor:[27,54],popupAnchor:[0,-50]});
    L.marker(pos,{icon:icon}).addTo(map).bindPopup('<b>Фаворит</b><br>Шеронова, 6, 1 этаж<br>Ежедневно с 9:00 до 20:00');
  }
})();
