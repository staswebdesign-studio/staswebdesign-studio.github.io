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
  $('#menu .close').addEventListener('click', () => menu.close());
  menu.addEventListener('click', event => {
    if (event.target.closest('a')) menu.close();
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

  const row = $('.collection');
  const works = $$('.work',row);
  const gallery = $('#works');
  const viewer = $('#viewer');
  let chosen = 0, firstWork;
  function galleryButtons() {
    $('.prev',gallery).disabled = row.scrollLeft <= 1;
    $('.next',gallery).disabled = row.scrollLeft >= row.scrollWidth - row.clientWidth - 2;
  }
  function moveGallery(direction, key) {
    // When navigating the photos themselves, Enter must open the focused design.
    const focused = works.indexOf(document.activeElement);
    if (key && focused !== -1) {
      const next = works[focused + direction];
      if (next) {
        next.focus({preventScroll:true});
        next.scrollIntoView({block:'nearest', inline:'nearest', behavior:'instant'});
      }
      return;
    }
    const step = works[1].offsetLeft - works[0].offsetLeft;
    const target = direction > 0 ? Math.floor((row.scrollLeft + 2)/step)+1 : Math.ceil((row.scrollLeft - 2)/step)-1;
    row.scrollTo({left:target * step, behavior:smooth(key)});
  }
  row.addEventListener('scroll',galleryButtons,{passive:true});
  addEventListener('resize',galleryButtons,{passive:true});
  controls(gallery,moveGallery);
  galleryButtons();
  function displayWork(step) {
    chosen = indexFor(chosen + step,works);
    const original = $('img',works[chosen]);
    const item = original.cloneNode(false);
    item.loading = 'eager';
    item.className = 'current';
    $('.view-photo').replaceChildren(item);
    $('#work-count').textContent = (chosen+1) + ' / ' + works.length;
    $('#work-name').textContent = original.alt;
    $('#design-chat').href = chat('Хочу записаться на маникюр. Понравилась работа «' + original.alt + '» на вашем сайте. Сколько будет стоить такой дизайн?');
    [-1,1].forEach(d => {
      const next = $('img',works[indexFor(chosen+d,works)]);
      next.loading = 'eager';
      next.decode().catch(() => {});
    });
  }
  works.forEach((work,i) => work.addEventListener('click', e => {
    firstWork = work;
    chosen = i;
    displayWork(0);
    show(viewer,e.detail === 0);
  }));
  controls(viewer, displayWork);
  swipe($('.view-photo'),displayWork);
  $('.close',viewer).addEventListener('click', () => viewer.close());
  viewer.addEventListener('close', () => firstWork?.focus({preventScroll:true}));

  const opinions = $$('.opinion');
  let selected = 0;
  function quote(step) {
    selected = indexFor(selected+step,opinions);
    opinions.forEach((item,i) => {
      item.classList.toggle('active', i===selected);
      item.setAttribute('aria-hidden',String(i!==selected));
    });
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
  toggle.addEventListener('click', () => {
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
      className:'studio-marker',iconSize:[1,1],iconAnchor:[0,10],
      html:'<div class="pin-label"><span class="logo">' + logo + '</span>Орехова, 22</div>'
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
  });
})();
