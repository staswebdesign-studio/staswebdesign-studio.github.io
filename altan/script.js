'use strict';

// Для каждой услуги перечислены только те типы кузова, для которых есть цена.
const groups = [
  ['Мойка', [
    ['wash', 'Трёхфазная мойка', [['Купе',1650],['Седан',1800],['Кроссовер, минивэн',2000],['Джип',2200]]],
    ['combo', 'Трёхфазная мойка с уборкой салона', [['Купе',2350],['Седан',2500],['Кроссовер, минивэн',2700],['Джип, микроавтобус',3150]], true],
    ['engine', 'Мойка двигателя с консервацией', 2700, true],
    ['bottom', 'Мойка днища', 2700, true]
  ]],
  ['Химчистка и уход за салоном', [
    ['clean', 'Химчистка с разбором салона', [['Купе',30000],['Седан, универсал',34000],['Кроссовер, минивэн',35000],['Джип, микроавтобус',38000]], true],
    ['ozone', 'Озонация салона', 2000],
    ['restore', 'Реставрация кожи и пластика', 2500, true],
    ['leather', 'Керамика для кожаных элементов', 12000]
  ]],
  ['Кузов, оптика и стёкла', [
    ['polish', 'Полировка кузова', [['Седан',18000],['Кроссовер, минивэн',22000],['Джип, микроавтобус',25000]], true],
    ['lamps', 'Полировка фар', 2500, true],
    ['metal', 'Удаление металлических вкраплений', 2500, true],
    ['glass', 'Покрытие жидким стеклом', 11000, true],
    ['ceramic', 'Покрытие керамикой', 18000, true],
    ['tint', 'Тонировка', 1500, true]
  ]]
];
const services = groups.flatMap(([,items]) => items);
const formatMoney = (price, min) =>
  (min ? 'от ' : '') + price.toLocaleString('ru-RU').replace(/\s/g, '\u00a0') + '\u00a0₽';

function getPrice(item, body) {
  const prices = item[2];
  if (typeof prices === 'number') return prices;
  return prices.find(([names]) => names.toLowerCase().split(', ').includes(body.toLowerCase()))?.[1];
}

function available(body) {
  return services.filter(item => getPrice(item,body) !== undefined);
}

function toggleChoice(chosen, key) {
  if (chosen.has(key)) {
    chosen.delete(key);
    return;
  }
  // В комплекс уже входит трёхфазная мойка.
  const other = {wash:'combo',combo:'wash'};
  if (other[key]) chosen.delete(other[key]);
  chosen.add(key);
}

function calculate(body, chosen) {
  const items = available(body).filter(([key]) => chosen.has(key));
  const total = items.reduce((sum,item) => sum + getPrice(item, body), 0);
  const amount = formatMoney(total,items.some(item => item[3]));
  const rows = items.map(item => [item[1], formatMoney(getPrice(item,body),item[3])]);
  const lines = ['Здравствуйте! Хочу записаться в «Алтан».','Тип автомобиля: ' + body + '.'];
  if (items.length) {
    lines.push(...rows.map(([name,cost]) => name + ': ' + cost));
    lines.push('По прайсу: ' + amount + '.');
  } else {
    lines.push('Помогите, пожалуйста, подобрать услуги.');
  }
  lines.push('Подскажите итоговую стоимость и свободное время.');
  const href = 'https://wa.me/79243019725?text=' + encodeURIComponent(lines.join('\n'));
  return {total, amount, rows, href};
}

const one = (selector, element=document) => element.querySelector(selector);
const all = (selector, element=document) => [...element.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const icon = name => '<svg class="icon" aria-hidden="true"><use href="#i-' + name + '"/></svg>';

function setupEstimate() {
  const type = one('#body-type');
  const catalog = one('#catalog');
  const reset = one('#clear');
  const result = one('[data-ares-result]');
  const chosen = new Set(['wash']);
  const contact = one('#discuss');
  const priceRow = (name,price,min) => '<div class="price-row"><span>' + name +
    '</span><b class="amount">' + formatMoney(price,min) + '</b></div>';

  one('#price-list').innerHTML = groups.map(([title,items]) => {
    const rows = items.map(([,name,prices,min]) => {
      if (!Array.isArray(prices)) return priceRow(name,prices,min);
      return '<h3>'+name+'</h3>' + prices.map(([body,cost])=>priceRow(body,cost,min)).join('');
    }).join('');
    return '<section><h2>'+title+'</h2>'+rows+'</section>';
  }).join('');

  function render() {
    const body = type.value;
    const {amount,rows,href} = calculate(body,chosen);
    for (const button of all('.service',catalog)) {
      button.setAttribute('aria-pressed', String(chosen.has(button.dataset.key)));
    }
    one('#car-name').textContent = body;
    one('#chosen').innerHTML = rows.map(([name,price]) =>
      '<li><span>'+name+'</span><span class="amount">'+price+'</span></li>').join('');
    if (!rows.length) {
      one('#chosen').innerHTML = '<li>Выберите услуги из списка или попросите администратора помочь с выбором.</li>';
    }
    const response = body + ', ' + amount;
    reset.disabled = !rows.length;
    result.setAttribute('aria-label',response);
    result.textContent = amount;
    one('#jump b').textContent = amount;
    contact.href = href;
    contact.innerHTML = icon('wa') + (rows.length ? ' Записаться в WhatsApp' : ' Обсудить в WhatsApp');
    one('#estimate-note').hidden = !rows.length;
  }

  function build() {
    const body = type.value;
    const filtered = available(body);
    const removed = [];
    const opened = all('details',catalog).map(group=>group.open);
    for (const item of services) {
      if (!filtered.includes(item) && chosen.delete(item[0])) removed.push(item[1]);
    }
    const missing = services.filter(s => !filtered.includes(s)).map(s => s[1]);
    const note = one('#body-note');
    note.hidden = !missing.length;
    if (missing.length) {
      note.innerHTML = (removed.length ? 'Из расчёта убрали «'+removed.join('», «')+'». ' : '') +
        'Для этого кузова в прайсе нет цен на «'+missing.join('», «')+
        '». Уточните стоимость по телефону <a href="tel:+79243019725">+7 924 301-97-25</a>.';
    }
    catalog.innerHTML = groups.map(([title,items],index) => {
      const buttons = items.filter(item=>filtered.includes(item)).map(item =>
        '<button class="service" data-key="'+item[0]+'" aria-pressed="false">'+
          '<span class="box">'+icon('check')+'</span><span>'+item[1]+'</span><strong>'+
          formatMoney(getPrice(item,body),item[3])+'</strong></button>'
      );
      return '<details'+((opened[index] ?? index===0) ? ' open' : '')+'><summary>'+title+
        icon('chevron')+'</summary><div class="services">'+buttons.join('')+'</div></details>';
    }).join('');
    render();
  }
  catalog.addEventListener('click',event=>{
    const btn = event.target.closest('[data-key]');
    if (!btn) return;
    toggleChoice(chosen, btn.dataset.key);
    render();
  });
  type.addEventListener('change',build);
  reset.addEventListener('click',()=>{
    chosen.clear();
    build();
    type.focus({preventScroll:true});
    one('#prices').scrollIntoView({behavior:'instant',block:'start'});
  });
  build();
}

function setupPhotos() {
  const scene = one('.hero');
  const shots = all('.shot',scene);
  const buttons = all('.thumb',scene);
  let current = 0;
  const change = (index, keyboard=false) => {
    const target = (index + shots.length) % shots.length;
    if (target === current) return;
    const old = current;
    current = target;
    scene.classList.toggle('instant',keyboard || reduced.matches);
    shots[old].classList.remove('shown');
    shots[old].setAttribute('aria-hidden','true');
    buttons[old].setAttribute('aria-pressed','false');
    shots[current].classList.add('shown');
    shots[current].setAttribute('aria-hidden','false');
    buttons[current].setAttribute('aria-pressed','true');
    one('#photo-state').textContent = (target+1)+' из '+shots.length+'. '+one('img',shots[target]).alt;
  };
  one('#prev').addEventListener('click',event=>change(current-1,!event.detail));
  one('#next').addEventListener('click',event=>change(current+1,!event.detail));
  buttons.forEach((button,index)=>button.addEventListener('click',event=>change(index,!event.detail)));
  one('.gallery').addEventListener('keydown',event=>{
    const step = {ArrowLeft:-1,ArrowRight:1}[event.key];
    if (!step) return;
    event.preventDefault();
    change(current+step,true);
    buttons[current].focus({preventScroll:true});
  });
  let touch = null;
  scene.addEventListener('pointerdown',event=>{
    if (!event.isPrimary) {
      touch=null;
      return;
    }
    if (event.pointerType==='mouse' || event.target.closest('a,button')) return;
    touch = {id:event.pointerId,x:event.clientX,y:event.clientY};
  });
  scene.addEventListener('pointercancel',()=>{touch=null;});
  scene.addEventListener('pointerup',event=>{
    if (!touch || touch.id!==event.pointerId) return;
    const dx=event.clientX-touch.x, dy=event.clientY-touch.y;
    touch=null;
    if (Math.abs(dx)>42 && Math.abs(dx)>Math.abs(dy)*1.6) change(current+(dx<0 ? 1:-1));
  });
}

function setupDialogs() {
  for (const popup of all('#menu, #full-price')) {
    const opener = one('[aria-controls="'+popup.id+'"]');
    let scroll=0;
    let anchor=null;
    let scrollBehavior;
    let closing = false;
    function closePopup() {
      if (closing || !popup.open) return;
      if (reduced.matches) {
        popup.close();
        return;
      }
      closing = true;
      const frame = popup.animate([{opacity:1},{opacity:0}],{duration:165,easing:'ease-in',fill:'forwards'});
      frame.onfinish = () => {
        popup.close();
        frame.cancel();
        closing = false;
      };
    }
    popup.addEventListener('cancel',event=>{
      event.preventDefault();
      closePopup();
    });
    opener.addEventListener('click',event=>{
      if (popup.open) return;
      scroll=window.scrollY;
      anchor=null;
      document.body.style.setProperty('--freeze',-scroll+'px');
      opener.setAttribute('aria-expanded','true');
      popup.showModal();
      popup.scrollTop=0;
      if (!reduced.matches) {
        const start = popup.id==='menu' ? 'translateY(-26px)' : 'translateY(12px) scale(.98)';
        popup.animate([{opacity:0,transform:start},{opacity:1,transform:'none'}],
          {duration:230,easing:'cubic-bezier(.23,1,.32,1)'});
      }
    });
    popup.addEventListener('click',event=>{
      const link=event.target.closest('a');
      if (link && link.getAttribute('href').startsWith('#')) {
        event.preventDefault();
        anchor=link.hash;
        scrollBehavior=event.detail && !reduced.matches ? 'smooth' : 'instant';
      }
      if (link || event.target.closest('[data-ares-close]')) closePopup();
      else if (event.target === popup) {
        const rect = popup.getBoundingClientRect();
        if (event.clientX<rect.left || event.clientY<rect.top ||
            event.clientX>rect.right || event.clientY>rect.bottom) closePopup();
      }
    });
    popup.addEventListener('close',()=>{
      document.body.style.removeProperty('--freeze');
      opener.setAttribute('aria-expanded','false');
      window.scrollTo({top:scroll,behavior:'instant'});
      if (anchor) {
        const target=one(anchor);
        if (location.hash!==anchor) history.pushState(null,'',anchor);
        if (!target) return;
        target.tabIndex=-1;
        target.focus({preventScroll:true});
        target.scrollIntoView({behavior:scrollBehavior});
      } else opener.focus({preventScroll:true});
    });
  }
}

function setupTour() {
  const panes=all('.tour-choices details');
  const images=all('.tour img');
  panes.forEach((pane,index)=>{
    pane.addEventListener('toggle',()=>{
      if (!pane.open) return;
      images.forEach((image,i)=>{
        image.classList.toggle('shown',index===i);
        image.setAttribute('aria-hidden',String(index!==i));
      });
    });
  });
}

// Центр карты совпадает с адресом комплекса.
function mapCenter(level) {
  const lat=48.492785*Math.PI/180;
  const scale=2**level;
  return [(135.101795+180)/360*scale,(1-Math.asinh(Math.tan(lat))/Math.PI)*scale/2];
}
function setupMap() {
  const opener=one('#show-map');
  const map=one('#map');
  const tiles=one('#tiles');
  const problem=one('.map-problem');
  const [plus,minus]=all('.zoom button',map);
  let level=16;
  let version=0;
  const switchMode = visible=>{
    map.hidden=!visible;
    opener.setAttribute('aria-expanded',String(visible));
    one('span',opener).textContent=visible?'Показать въезд':'Показать карту';
    problem.hidden=true;
  };
  async function draw() {
    if (map.hidden) return;
    const request=++version;
    if (!tiles.childElementCount) {
      map.classList.add('pending');
      one('span',opener).textContent='Загрузка карты…';
    }
    const [cx,cy]=mapCenter(level);
    const width=tiles.clientWidth,height=tiles.clientHeight;
    const startX=Math.floor(cx-width/512),startY=Math.floor(cy-height/512);
    const images=[];
    plus.disabled=level>=18;
    minus.disabled=level<=14;
    for (let y=startY;y<cy+height/512;y++) {
      for (let x=startX;x<cx+width/512;x++) {
        const image=new Image(256,256);
        image.style.left=Math.round(width/2+(x-cx)*256)+'px';
        image.style.top=Math.round(height/2+(y-cy)*256)+'px';
        image.alt='';
        image.src='https://tile.openstreetmap.org/'+level+'/'+x+'/'+y+'.png';
        images.push(image);
      }
    }
    try {
      await Promise.all(images.map(image=>image.decode()));
      if (request!==version || map.hidden) return;
      tiles.replaceChildren(...images);
      map.classList.remove('pending');
      one('span',opener).textContent='Показать въезд';
    } catch {
      if (request!==version || map.hidden) return;
      switchMode(false);
      problem.hidden=false;
    }
  }
  let observer;
  function showInitialMap() {
    observer?.disconnect();
    switchMode(true);
    draw();
  }
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(entries=>{
      if (entries.some(entry=>entry.isIntersecting)) showInitialMap();
    },{rootMargin:'480px'});
    observer.observe(one('.map-view'));
  } else showInitialMap();
  opener.addEventListener('click',()=>{
    observer?.disconnect();
    switchMode(map.hidden);
    if (!map.hidden) draw();
  });
  plus.addEventListener('click',()=>{level++;draw();});
  minus.addEventListener('click',()=>{level--;draw();});
  let timer;
  window.addEventListener('resize',()=>{
    clearTimeout(timer);
    timer=setTimeout(draw,150);
  });
}

setupEstimate();
setupPhotos();
setupDialogs();
setupTour();
setupMap();

function setupMotion() {
  const header = one('header');
  const compact = () => {
    if (!one('dialog[open]')) header.classList.toggle('compact',scrollY > 24);
  };
  compact();
  window.addEventListener('scroll',compact,{passive:true});
  if (!('IntersectionObserver' in window)) return;
  const visibility = new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      visibility.unobserve(entry.target);
    }
  },{rootMargin:'0px 0px 24px'});
  function observe(root) {
    if (root.matches('[data-reveal]')) visibility.observe(root);
    for (const item of all('[data-reveal]',root)) visibility.observe(item);
  }
  observe(document.body);
  new MutationObserver(records=>{
    for (const record of records) {
      for (const node of record.addedNodes) if (node.nodeType === 1) observe(node);
    }
  }).observe(document.body,{subtree:true,childList:true});
}

function setupPointer() {
  const enabled = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  const ring = document.createElement('span');
  ring.className = 'pointer-ring';
  ring.setAttribute('aria-hidden','true');
  document.body.append(ring);
  let lastPoint = null;
  const hide = () => {
    lastPoint = null;
    ring.classList.remove('shown');
  };
  function position(x,y,target) {
    const layer = target.closest('dialog[open]') || document.body;
    if (ring.parentNode !== layer) layer.append(ring);
    if (!ring.classList.contains('shown')) {
      ring.style.transition = 'none';
      ring.style.transform = 'translate3d('+x+'px,'+y+'px,0)';
      ring.getBoundingClientRect();
      ring.style.removeProperty('transition');
    }
    ring.style.transform = 'translate3d('+x+'px,'+y+'px,0)';
    ring.classList.add('shown');
    ring.classList.toggle('over-control',!!target.closest('a,button,summary,select,label'));
  }
  function refresh() {
    if (!lastPoint || !enabled.matches) return;
    const {x,y} = lastPoint;
    const target = document.elementFromPoint(x,y);
    if (target) position(x,y,target);
  }
  document.addEventListener('pointermove',event=>{
    if (!enabled.matches || event.pointerType === 'touch') return hide();
    lastPoint = {x:event.clientX,y:event.clientY};
    position(event.clientX,event.clientY,event.target);
  },{passive:true});
  document.addEventListener('pointerout',event=>{ if (!event.relatedTarget) hide(); });
  document.addEventListener('keydown',hide,true);
  document.addEventListener('scroll',refresh,{passive:true,capture:true});
  new MutationObserver(refresh).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
  window.addEventListener('blur',hide);
}

setupMotion();
setupPointer();

function setupSmoothScroll() {
  const desktop = matchMedia('(min-width:1001px) and (pointer:fine)');
  let scroll;
  let frame;
  function modalState() {
    if (!scroll) return;
    if (one('dialog[open]')) scroll.stop();
    else scroll.start();
  }
  function refresh() {
    cancelAnimationFrame(frame);
    scroll?.destroy();
    scroll = null;
    if (!window.Lenis || reduced.matches || !desktop.matches) return;
    scroll = new window.Lenis({
      duration:1.05,
      smoothWheel:true,
      prevent:node=>node.matches('dialog, select, textarea, [data-lenis-prevent]')
    });
    function tick(time) {
      scroll.raf(time);
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    modalState();
  }
  refresh();
  reduced.addEventListener('change',refresh);
  desktop.addEventListener('change',refresh);
  new MutationObserver(modalState).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
  document.addEventListener('click',event=>{
    if (!scroll || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]');
    if (!link || link.closest('dialog') || !link.hash) return;
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null,'',link.hash);
    if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
    target.focus({preventScroll:true});
    scroll.scrollTo(target,{offset:-70});
  });
}
setupSmoothScroll();
