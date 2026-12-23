(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const chat = text => 'https://wa.me/79144168952?text=' + encodeURIComponent('Здравствуйте! ' + text);
  const smooth = key => (motion.matches || key) ? 'instant' : 'smooth';
  const indexFor = (n, items) => (n + items.length) % items.length;
  const mast = $('.mast');
  document.addEventListener('keydown', () => document.documentElement.classList.add('keyboard'));
  document.addEventListener('pointerdown', () => document.documentElement.classList.remove('keyboard'), {passive:true});
  const setHeader = () => mast.classList.toggle('solid', window.scrollY > 12);
  addEventListener('scroll', setHeader, {passive:true});
  setHeader();

  function show(dialog, key) {
    dialog.classList.toggle('key-open', key);
    stopPointer();
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  const burger = $('[data-ares-menu]');
  const menu = $('#menu');
  burger.addEventListener('click', event => {
    burger.setAttribute('aria-expanded', 'true');
    show(menu, event.detail === 0);
  });
  menu.addEventListener('close', () => burger.setAttribute('aria-expanded', 'false'));
  let menuTimer;
  function closeMenu() {
    if (!menu.open || menu.classList.contains('closing')) return;
    if (motion.matches) { menu.close(); return; }
    menu.classList.add('closing');
    menuTimer = setTimeout(() => menu.close(),180);
  }
  menu.addEventListener('close', () => {
    clearTimeout(menuTimer);
    menu.classList.remove('closing');
  });
  menu.addEventListener('cancel', event => { event.preventDefault(); closeMenu(); });
  $('#menu .close').addEventListener('click', closeMenu);
  menu.addEventListener('click', event => {
    if (event.target.closest('a')) closeMenu();
  });
  matchMedia('(min-width:1080px)').addEventListener('change', event => {
    if (event.matches && menu.open) menu.close();
  });

  function arrowKeys(root, change) {
    root.addEventListener('keydown', e => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        change(e.key === 'ArrowLeft' ? -1 : 1, true);
      }
    });
  }
  function controls(root, change) {
    $('.prev', root).addEventListener('click', e => change(-1, e.detail === 0));
    $('.next', root).addEventListener('click', e => change(1, e.detail === 0));
    arrowKeys(root, change);
  }
  function swipe(root, change) {
    let start = null;
    root.addEventListener('touchstart', e => {
      start = e.touches.length === 1 && !e.target.closest('a,button') ? e.touches[0] : null;
    }, {passive:true});
    root.addEventListener('touchcancel', () => { start = null; }, {passive:true});
    root.addEventListener('touchend', e => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.clientX;
      const dy = e.changedTouches[0].clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)*1.5) change(dx < 0 ? 1 : -1);
    }, {passive:true});
  }

  const hero = $('.hero');
  const frames = $$('.frame', hero);
  const offers = $$('.offer', hero);
  const choices = $$('.procedures button', hero);
  const priceLink = $('.prices-link', hero);
  const booking = $('.hero-book', hero);
  const shortcuts = [$('.top-cta'), $('.menu-contact .btn')];
  const general = shortcuts[0].href;
  let current = 0;
  function updateShortcuts(inHero) {
    shortcuts.forEach(link => {
      link.href = inHero ? booking.href : general;
      link.setAttribute('aria-label', inHero ? booking.getAttribute('aria-label') : 'Записаться в WhatsApp');
    });
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => updateShortcuts(entry.isIntersecting), {
      rootMargin: '-100px 0px 0px 0px'
    }).observe(hero);
  }
  function selectOffer(index) {
    current = index;
    $('.frame-number').textContent = String(index+1).padStart(2,'0') + ' / 04';
    const choice = choices[index];
    choices.forEach((button, i) => {
      const selected = i === index;
      button.setAttribute('aria-pressed', String(selected));
      for (const element of [frames[i], offers[i]]) {
        element.classList.toggle('active', selected);
        element.setAttribute('aria-hidden', String(!selected));
      }
    });
    booking.href = choice.dataset.chat;
    booking.setAttribute('aria-label', 'Записаться в WhatsApp. ' + choice.textContent);
    updateShortcuts(true);
    priceLink.href = index === 0 ? '#services' : '#' + choice.dataset.service;
    $('span',priceLink).textContent = choice.dataset.link;
    revealService('#' + choice.dataset.service);
  }
  choices.forEach((button, i) => button.addEventListener('click', () => selectOffer(i)));
  arrowKeys($('.procedures', hero), step => {
    selectOffer(indexFor(current + step, choices));
    choices[current].focus({preventScroll:true});
  });
  controls($('.hero-controls'), step => selectOffer(indexFor(current + step, choices)));
  swipe(hero, step => selectOffer(indexFor(current + step, choices)));

  const sections = $$('.service');
  function setPicture(name) {
    $$('.service-img').forEach(img => {
      const chosen = img.dataset.name === name;
      img.classList.toggle('active', chosen);
      img.setAttribute('aria-hidden', String(!chosen));
    });
  }
  function revealService(hash) {
    const item = sections.find(d => '#' + d.id === hash);
    if (item) {
      item.open = true;
      setPicture(item.dataset.picture);
    }
  }
  sections.forEach(item => {
    $('summary',item).addEventListener('click', e => {
      item.classList.toggle('key-open', e.detail === 0);
      if (item.open) return;
      requestAnimationFrame(() => {
        if (item.getBoundingClientRect().top < mast.offsetHeight) item.scrollIntoView({block:'start',behavior:'instant'});
      });
    });
    item.addEventListener('toggle', () => {
      if (item.open) {
        sections.forEach(s => { if (s !== item) s.open = false; });
        setPicture(item.dataset.picture);
      } else if (!sections.some(s => s.open)) setPicture('room');
    });
  });
  priceLink.addEventListener('click', () => revealService('#' + choices[current].dataset.service));
  addEventListener('hashchange', () => revealService(location.hash));
  revealService(location.hash);

  const range = $('#length');
  const treatment = $('#treatment');
  const result = $('[data-ares-result]');
  const table = $$('.table-prices tbody tr');
  const rubles = new Intl.NumberFormat('ru-RU');
  function calculate() {
    const length = Number(range.value);
    const procedure = treatment.selectedOptions[0];
    const col = procedure.value === '2' ? 2 : 1;
    const row = table.find(tr => parseInt(tr.cells[0].textContent,10) === length);
    const value = Number(row.cells[col].textContent.replace(/[^0-9]/g, ''));
    const cost = rubles.format(value) + ' ₽';
    $('#length-text').textContent = length + ' см';
    range.setAttribute('aria-valuetext',length + ' см');
    result.textContent = cost;
    $('#hair-chat').href = chat('Интересует ' + procedure.textContent.toLowerCase() + ' на длину ' + length + ' см. Актуальна ли цена ' + cost + ' и когда можно записаться?');
  }
  [range, treatment].forEach(control => {
    control.addEventListener('input', calculate);
    control.addEventListener('change', calculate);
  });
  $('.reset').addEventListener('click', () => {
    range.value = range.defaultValue;
    treatment.selectedIndex = 0;
    calculate();
  });
  calculate();

  const pediPicker = $('.pedicure-picker');
  function choosePedicure() {
    const full = $('input[name="area"]:checked',pediPicker).value === 'full';
    const polish = $('input[name="polish"]:checked',pediPicker).value === 'yes';
    const price = polish ? (full ? 2400 : 2000) : (full ? 2000 : 1700);
    const title = polish ? (full ? 'Полный педикюр' : 'Мини-педикюр') : 'Гигиенический педикюр';
    const description = (full ? 'пальчики и стопы' : 'только пальчики') + (polish ? ', с покрытием' : ', без покрытия');
    $('#pedi-title').textContent = title;
    $('#pedi-price').textContent = rubles.format(price) + ' ₽';
    $('#pedi-chat').href = chat('Интересует педикюр (' + description + '). Подскажите, актуальна ли цена ' + rubles.format(price) + ' ₽ и на какое время можно записаться?');
  }
  pediPicker.addEventListener('change',choosePedicure);
  choosePedicure();
  function animateStars(card,delay) {
    if (!card || motion.matches || !Element.prototype.animate) return;
    $$('.stars .icon',card).forEach((star,i) => {
      star.getAnimations().forEach(animation => animation.cancel());
      star.animate([
        {opacity:0,transform:'scale(.42) rotate(-22deg)'},
        {opacity:1,transform:'scale(1.12) rotate(4deg)',offset:.7},
        {opacity:1,transform:'scale(1) rotate(0)'}
      ],{duration:500,delay:delay+i*75,fill:'backwards',easing:'cubic-bezier(.2,.8,.3,1)'});
    });
  }
  const reveal = 'IntersectionObserver' in window && Element.prototype.animate && !motion.matches
    ? new IntersectionObserver(entries => {
        let stagger = 0;
        for (const {target,isIntersecting} of entries) {
          if (!isIntersecting) continue;
          reveal.unobserve(target);
          target.classList.remove('awaiting-entry');
          if (motion.matches) continue;
          const delay = Math.min(stagger++ * 75,225);
          target.animate([{opacity:0,translate:'0 30px'},{opacity:1,translate:'0 0'}],{
            duration:800,delay,fill:'backwards',easing:'cubic-bezier(.22,.61,.25,1)'
          });
        }
      },{rootMargin:'0px 0px -24px 0px'}) : null;
  function observeEntry(element) {
    if (!reveal || motion.matches) return;
    element.classList.add('awaiting-entry');
    reveal.observe(element);
  }
  $$('.section h2,.service,.service-images,.pedicure h2+p,.pedicure-picker,.care h2+p,.estimate,.table-prices,.guide-title p,.guide-title .source,.visit-photo,.steps>div,.steps>.btn,#works>p,.filters,.collection .work,.reviews-title .source,.quotes,.questions details,.contact-info p,.contact-info .phone,.contact-info .service-actions,.directions,.footer-invite').forEach(observeEntry);
  document.documentElement.classList.remove('preparing-entries');
  const row = $('.collection');
  const more = $('.more-photos');
  const filters = $('.filters');
  const viewer = $('#viewer');
  const photos = window.lolaPhotos || [];
  const categories = ['Все', ...new Set(photos.map(photo => photo.category))];
  const batch = 6;
  let filtered = photos, chosen = 0, firstWork, expanded = false, resizing;
  function makeCard(photo,index) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'work';
    card.setAttribute('aria-haspopup','dialog');
    card.setAttribute('aria-controls','viewer');
    const picture = document.createElement('span');
    const img = new Image();
    img.src = photo.src;
    img.loading = 'lazy';
    img.alt = photo.title;
    const zoom = document.createElement('i');
    zoom.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-zoom"/></svg>';
    zoom.firstChild.setAttribute('viewBox','0 0 24 24');
    picture.append(img,zoom);
    const caption = document.createElement('b');
    caption.textContent = photo.title;
    card.append(picture,caption);
    card.setAttribute('aria-label','Увеличить. ' + photo.title);
    card.addEventListener('click',event => {
      chosen = index;
      firstWork = card;
      displayWork(0);
      show(viewer,event.detail === 0);
    });
    return card;
  }
  function removeAfter(count) {
    [...row.children].slice(count).forEach(card => {
      reveal?.unobserve(card);
      card.remove();
    });
  }
  function stopResize() {
    if (!resizing) return;
    cancelAnimationFrame(resizing.frame);
    resizing.listeners.abort();
    row.style.removeProperty('height');
    resizing = null;
    document.documentElement.classList.remove('gallery-resizing');
  }
  function renderGallery(open,animate) {
    const start = row.getBoundingClientRect().height;
    const buttonTop = more.getBoundingClientRect().top;
    stopResize();
    expanded = open;
    const end = open ? filtered.length : Math.min(batch,filtered.length);
    for (let i=row.childElementCount;i<end;i++) {
      const card = makeCard(filtered[i],i);
      row.append(card);
      observeEntry(card);
    }
    [...row.children].forEach((card,i) => { card.inert = i>=end; });
    more.hidden = filtered.length<=batch;
    more.textContent = open ? 'Показать меньше' : 'Показать больше фото';
    more.setAttribute('aria-expanded',String(open));
    if (!animate || !end) { removeAfter(end); return; }

    const first = row.firstElementChild;
    const bottom = Math.max(...[...row.children].slice(0,end).map(card=>card.offsetTop+card.offsetHeight));
    const height = bottom-first.offsetTop;
    document.documentElement.classList.add('gallery-resizing');
    let keepButton = !open;
    const listeners = new AbortController();
    const resize = resizing = {frame:0,listeners};
    const releaseButton = () => { keepButton = false; };
    for (const event of ['wheel','touchstart','pointerdown','keydown']) {
      window.addEventListener(event,releaseButton,{passive:true,capture:true,signal:listeners.signal});
    }
    function alignButton() {
      if (!keepButton) return;
      const delta = more.getBoundingClientRect().top - buttonTop;
      if (Math.abs(delta)>.5) window.scrollBy({top:delta,behavior:'instant'});
    }
    const finish = () => {
      removeAfter(end);
      row.style.removeProperty('height');
      alignButton();
      stopResize();
    };
    if (motion.matches || Math.abs(start-height)<1) { finish(); return; }
    const began = performance.now();
    row.style.height = start+'px';
    alignButton();
    function draw(now) {
      const t = Math.min(1,Math.max(0,(now-began)/440));
      if (t===1) { finish(); return; }
      const progress = 1-Math.pow(1-t,3);
      row.style.height = (start+(height-start)*progress)+'px';
      alignButton();
      resize.frame = requestAnimationFrame(draw);
    }
    resize.frame = requestAnimationFrame(draw);
  }
  function filterPhotos(category) {
    stopResize();
    [...filters.children].forEach(btn => btn.setAttribute('aria-pressed',String(btn.textContent===category)));
    filtered = category==='Все' ? photos : photos.filter(p => p.category===category);
    removeAfter(0);
    renderGallery(false,false);
  }
  categories.forEach(category => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = category;
    button.addEventListener('click', () => filterPhotos(category));
    filters.append(button);
  });
  more.addEventListener('click', () => renderGallery(!expanded,true));
  filterPhotos('Все');
  let loadId = 0;
  function displayWork(step) {
    chosen = indexFor(chosen + step,filtered);
    const photo = filtered[chosen];
    const request = ++loadId;
    const item = new Image();
    item.alt = photo.title;
    item.className = 'current';
    item.src = photo.src;
    const slot = $('.view-photo');
    if (!viewer.open) slot.replaceChildren(item);
    item.decode().then(() => {
      if (request !== loadId) return;
      slot.replaceChildren(item);
      if (step && !motion.matches) item.animate([{opacity:.5},{opacity:1}],{duration:160});
    }).catch(() => { if (request===loadId) slot.replaceChildren(item); });
    $('#work-count').textContent = (chosen+1) + ' / ' + filtered.length;
    $('#work-name').textContent = photo.title;
    $('#design-chat').href = chat('Интересует фото «' + photo.title + '» в альбоме вашей студии. Подскажите, пожалуйста, подробности и свободное время.');
    [-1,1].forEach(d => { const next = new Image(); next.src=filtered[indexFor(chosen+d,filtered)].src; });
  }
  controls(viewer, displayWork);
  swipe($('.view-photo'),displayWork);
  $('.close',viewer).addEventListener('click', () => viewer.close());
  viewer.addEventListener('close', () => firstWork?.focus({preventScroll:true}));

  const holder = $('.opinions');
  const reviewTemplate = $('.opinion',holder);
  if (window.lolaReviews?.length) {
    holder.replaceChildren(...window.lolaReviews.map((review,i) => {
      const card = reviewTemplate.cloneNode(true);
      card.classList.toggle('active',i===0);
      card.setAttribute('aria-hidden',String(i!==0));
      card.setAttribute('aria-label',(i+1)+' из '+window.lolaReviews.length);
      $('blockquote',card).textContent = review.text;
      $('figcaption b',card).textContent = review.name;
      const date = $('time',card);
      date.dateTime = review.date || '';
      date.textContent = review.date ? new Date(review.date+'T12:00:00').toLocaleDateString('ru-RU',{year:'numeric',month:'long',day:'numeric'}) : '';
      const stars = $('.stars',card);
      const rating = Number(review.rating);
      stars.hidden = !rating;
      stars.setAttribute('aria-label','Оценка '+rating+' из 5');
      [...stars.children].slice(rating || 0).forEach(star=>star.remove());
      return card;
    }));
  }
  const opinions = $$('.opinion');
  let selected = 0;
  if ('IntersectionObserver' in window && !motion.matches) {
    const starObserver = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) animateStars(opinions[selected],220);
    },{rootMargin:'0px 0px -24px 0px'});
    starObserver.observe(holder);
  }
  function quote(step) {
    selected = indexFor(selected+step,opinions);
    opinions.forEach((item,i) => {
      item.classList.toggle('active', i===selected);
      item.setAttribute('aria-hidden',String(i!==selected));
    });
    animateStars(opinions[selected],120);
  }
  controls($('.quotes'),quote);
  swipe($('.quotes'),quote);

  const toggle = $('#map-switch');
  const surface = $('#map');
  const message = $('#map-message');
  let map, timeout;
  function closeMap(error) {
    clearTimeout(timeout);
    if (map) { map.remove(); map = null; }
    surface.hidden = true;
    toggle.setAttribute('aria-expanded','false');
    $('span', toggle).textContent = 'Показать карту';
    message.textContent = error ? 'Не удалось загрузить карту. Адрес и маршрут доступны в 2ГИС.' : '';
  }
  function toggleMap() {
    if (map) { closeMap(false); return; }
    if (!window.L) { closeMap(true); return; }
    surface.hidden = false;
    toggle.setAttribute('aria-expanded','true');
    $('span', toggle).textContent = 'Показать фасад';
    message.textContent = 'Загружаем карту…';
    const point = [50.589518,137.05245];
    const instance = map = L.map(surface, {
      scrollWheelZoom:false, dragging:!L.Browser.mobile, minZoom:13, maxZoom:19,
      attributionControl:false
    }).setView(point,17);
    L.control.attribution({prefix:false}).addTo(instance);
    const logo = $('.mast .logo').innerHTML;
    const pin = L.divIcon({
      className:'studio-marker',iconSize:[80,52],iconAnchor:[40,59],
      html:'<div class="pin-label"><span class="logo">' + logo + '</span></div>'
    });
    L.marker(point,{icon:pin,title:'Лола, ул. Орехова, 22',interactive:false,keyboard:false}).addTo(instance);
    const layer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
      maxZoom:19, attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>'
    });
    let ready = false;
    const failed = () => {
      if (map === instance && !ready) closeMap(true);
    };
    timeout = setTimeout(failed,8000);
    layer.once('tileload', () => {
      ready = true;
      clearTimeout(timeout);
      if (map === instance) message.textContent = '';
    });
    layer.once('load', () => requestAnimationFrame(failed));
    layer.addTo(instance);
  }
  toggle.addEventListener('click',toggleMap);
  if ('IntersectionObserver' in window) {
    const mapObserver = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      mapObserver.disconnect();
      if (!map) toggleMap();
    },{rootMargin:'250px'});
    mapObserver.observe(surface.parentElement);
  }
  const pointer = $('.cursor-ring');
  const fine = matchMedia('(hover:hover) and (pointer:fine)');
  let x=0,y=0,targetX=0,targetY=0,frame=0;
  function stopPointer() {
    pointer.classList.remove('visible');
    cancelAnimationFrame(frame);
    frame = 0;
  }
  function followPointer() {
    x += (targetX-x)*.24;
    y += (targetY-y)*.24;
    pointer.style.transform = 'translate3d('+(x-11.5)+'px,'+(y-11.5)+'px,0)';
    frame = Math.abs(x-targetX)+Math.abs(y-targetY)>.3 ? requestAnimationFrame(followPointer) : 0;
  }
  document.addEventListener('pointermove',event => {
    if (!fine.matches || motion.matches || event.pointerType !== 'mouse' || document.querySelector('dialog[open]')) { stopPointer(); return; }
    targetX = event.clientX; targetY = event.clientY;
    if (!pointer.classList.contains('visible')) { x=targetX; y=targetY; pointer.classList.add('visible'); }
    if (!frame) followPointer();
  },{passive:true});
  document.addEventListener('pointerout',event => { if (!event.relatedTarget) stopPointer(); });
  addEventListener('blur',stopPointer);
  document.addEventListener('visibilitychange',stopPointer);
})();
