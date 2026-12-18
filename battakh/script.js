'use strict';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mobileLayout = matchMedia('(max-width: 1000px)');
const pageScroll = $('.page-scroll');
const waLink = (text) => 'https://wa.me/79050948059?text=' + encodeURIComponent(text);
const rub = (value) => String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " ₽";
let lenis;
let frame;

function startScroll() {
  cancelAnimationFrame(frame);
  lenis?.destroy();
  lenis =
    !reduced.matches && !mobileLayout.matches && window.Lenis
      ? new Lenis({ duration: 1.1, smoothWheel: true })
      : null;
  if (!lenis) return;
  function tick(time) {
    lenis.raf(time);
    frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
  if (document.body.classList.contains('menu-open') || $('dialog[open]')) lenis.stop();
}
startScroll();
reduced.addEventListener('change', startScroll);
mobileLayout.addEventListener('change', startScroll);

const burger = $('#burger');
const menu = $('#mm');
// Keyboard navigation should reach the new state immediately.
document.addEventListener('keydown', () => document.body.classList.add('keyboard'), true);
document.addEventListener('pointerdown', () => document.body.classList.remove('keyboard'), true);
function setMenu(open, restore = false, focusFirst = true) {
  document.body.classList.toggle('menu-open', open);
  menu.inert = !open;
  pageScroll.inert = open;
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  if (open) {
    menu.scrollTop = 0;
    lenis?.stop();
    if (focusFirst) menu.querySelector('a').focus({ preventScroll: true });
  } else {
    lenis?.start();
    if (restore) burger.focus({ preventScroll: true });
  }
}
burger.addEventListener('click', (event) => setMenu(menu.inert, true, event.detail === 0));
matchMedia('(min-width:1001px)').addEventListener('change', (event) => {
  if (event.matches && !menu.inert) setMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (menu.inert) return;
  if (event.key === 'Escape') setMenu(false, true);
  if (event.key !== 'Tab') return;
  const last = menu.querySelector('.pair a:last-child');
  if (event.shiftKey && document.activeElement === burger) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    burger.focus();
  }
});
document.addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  if (!menu.inert) setMenu(false);
  const id = link.getAttribute('href');
  if (!id?.startsWith('#') || id.length < 2) return;
  const target = document.getElementById(id.slice(1));
  if (!target) return;
  event.preventDefault();
  if (location.hash !== id) {
    if (mobileLayout.matches) {
      history.replaceState({ ...history.state, pageTop: window.scrollY }, '');
    }
    history.pushState(null, '', id);
  }
  target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
  scrollToSection(target, event.detail === 0);
});

function scrollToSection(target, instant = false) {
  const container = window;
  // Ignore reveal transforms when measuring the anchor's layout position.
  let top = 0;
  for (let el = target; el && el !== container; el = el.offsetParent) top += el.offsetTop;
  top = Math.max(0, top - $('.head').offsetHeight - (target.matches('.rates article, .bill') ? 16 : 0));
  if (lenis) lenis.scrollTo(top, { duration: .78, force: true, immediate:instant });
  else container.scrollTo({ top, behavior: instant || reduced.matches ? 'instant' : 'smooth' });
}
window.addEventListener('popstate', (event) => {
  if (!mobileLayout.matches) return;
  // The browser restores its fragment after popstate dispatch.
  requestAnimationFrame(() => {
    if (Number.isFinite(event.state?.pageTop)) {
      window.scrollTo({ top: event.state.pageTop, behavior: 'instant' });
      return;
    }
    const target = document.getElementById(location.hash.slice(1) || 'top');
    if (target) scrollToSection(target, true);
  });
});

function animateIn(element) {
  if (!reduced.matches && !document.body.classList.contains('keyboard')) {
    element.getAnimations?.().forEach(animation => animation.cancel());
    element.animate(
      [
        { opacity: 0.45, transform: 'translateY(5px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 200, easing: 'cubic-bezier(.23,1,.32,1)' },
    );
  }
}
function toggleImage(list, active) {
  list.forEach((image, index) => {
    image.classList.toggle('active', index === active);
    image.setAttribute('aria-hidden', String(index !== active));
  });
}

const dialog = $('dialog');
$$('.book').forEach(button => button.addEventListener('click', () => {
  if (!menu.inert) setMenu(false);
  dialog.showModal();
  lenis?.stop();
}));
$('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => lenis?.start());
dialog.addEventListener('click', e => {
  if (e.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
});

function swipe(element, navigate) {
  let drag;
  element.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || e.target.closest('button,a')) return;
    drag = [e.clientX, e.clientY, e.pointerId, e.timeStamp];
    element.setPointerCapture(e.pointerId);
  });
  element.addEventListener('pointercancel', () => drag = null);
  element.addEventListener('pointerup', e => {
    if (!drag || drag[2] !== e.pointerId) return;
    const dx = e.clientX - drag[0], dy = e.clientY - drag[1];
    const elapsed = e.timeStamp - drag[3];
    drag = null;
    const distance = Math.abs(dx);
    if (distance > Math.abs(dy) * 1.35 && (distance > 36 || (distance > 18 && elapsed < 150))) {
      navigate(dx < 0 ? 1 : -1);
    }
  });
}

function setupPortraits() {
  const shots = $$('.shot');
  const looks = [
    ['Женская стрижка','от 1 000 ₽','#women'],
    ['Мужская модельная','от 700 ₽','#men'],
    ['Детская модельная','600 ₽','#child']
  ];
  let active = 0, requested = 0, changing = false;
  async function change(by) {
    requested = (requested + by + shots.length) % shots.length;
    if (changing) return;
    changing = true;
    // Keep the previous image fully opaque until the new frame covers it.
    while (active !== requested) {
      const next = requested;
      const old = shots[active], current = shots[next];
      const image = current.querySelector('img');
      try { await image.decode(); } catch {
        if (!image.naturalWidth) {
          requested = active;
          break;
        }
      }
      if (next !== requested) continue;
      active = next;
      const [label, price, id] = looks[active];
      old.classList.add('leaving');
      toggleImage(shots, active);
      $('.look').href = id;
      $('.look').setAttribute('aria-label', label + ', ' + price + '. Перейти к ценам');
      $('.look span').textContent = label;
      $('.look strong').textContent = price;
      $('.meter i').style.transform = 'translateX(' + (active * 100) + '%)';
      if (!reduced.matches && current.animate) {
        animateIn($('.look'));
        current.querySelector('img').animate([{scale:1.07}, {scale:1}], {
          duration:900, easing:'cubic-bezier(.2,.8,.2,1)'
        });
        const fade = current.animate({opacity: [0, 1]}, {
          duration: 550, easing: 'cubic-bezier(.37,0,.22,1)'
        });
        await fade.finished.catch(() => {});
      }
      old.classList.remove('leaving');
    }
    changing = false;
  }
  $('.album .prev').addEventListener('click', () => change(-1));
  $('.album .next').addEventListener('click', () => change(1));
  $('.album').addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      change(e.key === 'ArrowRight' ? 1 : -1);
    }
  });
  swipe($('.album'), change);
}
setupPortraits();

const entrances = setupEntrances();

function setupPhotos() {
  const viewer = $('#viewer');
  const works = $$('.work');
  const filters = $$('.filters button');
  const more = $('#galleryMore');
  const pageSize = 8;
  let matching = works;
  let shown = pageSize;

  function renderGallery() {
    works.forEach(button => {
      const position = matching.indexOf(button);
      const visible = position >= 0 && position < shown;
      const wasVisible = !button.hidden;
      if (visible === wasVisible) return;
      button.hidden = !visible;
      if (visible) entrances?.observe(button);
    });
    const expanded = shown >= matching.length;
    more.hidden = matching.length <= pageSize;
    more.textContent = expanded ? 'Свернуть' : 'Показать ещё';
    more.setAttribute('aria-expanded', String(expanded));
    lenis?.resize();
  }

  filters.forEach(filter => filter.addEventListener('click', () => {
    if (filter.getAttribute('aria-pressed') === 'true') return;
    filters.forEach(option => option.setAttribute('aria-pressed', String(option === filter)));
    const category = filter.dataset.filter;
    matching = works.filter(button => category === 'all' || button.dataset.category === category);
    shown = pageSize;
    renderGallery();
  }));
  more.addEventListener('click', () => {
    const collapse = shown >= matching.length;
    shown = collapse ? pageSize : shown + pageSize;
    renderGallery();
    if (collapse) scrollToSection($('#gallery'));
  });
  const frame = viewer.querySelector('.frame');
  const caption = viewer.querySelector('p');
  const counter = viewer.querySelector('small');
  const prepared = new Map();
  let index = 0;
  let request = 0;

  function prepare(button) {
    if (!prepared.has(button)) {
      const source = button.querySelector('img');
      const image = new Image();
      image.draggable = false;
      image.alt = source.alt;
      image.src = source.src;
      prepared.set(button, image.decode().then(() => image, () => null));
    }
    return prepared.get(button);
  }

  async function display(step) {
    const current = ++request;
    const count = matching.length;
    index = (index + step + count) % count;
    const target = matching[index];
    const ready = prepare(target);
    // Keep only this frame and its neighbours decoded, including across the album boundary.
    const neighbours = [matching[(index + 1) % count], matching[(index + count - 1) % count]];
    for (const button of prepared.keys()) {
      if (button !== target && !neighbours.includes(button)) prepared.delete(button);
    }
    neighbours.forEach(prepare);

    const image = await ready;
    if (current !== request || !viewer.open) return;
    if (!image) {
      prepared.delete(target);
      frame.replaceChildren();
      caption.textContent = 'Не удалось загрузить фото';
    } else {
      frame.replaceChildren(image);
      caption.textContent = image.alt;
      if (!reduced.matches) image.animate([{opacity:.82}, {opacity:1}], {duration:160, easing:'ease-out'});
    }
    counter.textContent = (index + 1) + ' из ' + count;
  }
  works.forEach(button => button.addEventListener('click', () => {
    index = matching.indexOf(button);
    viewer.showModal();
    lenis?.stop();
    display(0);
  }));
  viewer.querySelector('.prev').addEventListener('click', () => display(-1));
  viewer.querySelector('.next').addEventListener('click', () => display(1));
  viewer.querySelector('.dismiss').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener('close', () => {
    request++;
    prepared.clear();
    frame.replaceChildren();
    caption.textContent = counter.textContent = '';
    lenis?.start();
  });
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      display(event.key === 'ArrowRight' ? 1 : -1);
    }
  });
  swipe(frame, display);
}
setupPhotos();

function setupShades() {
  const options = $$('.shades button');
  const link = $('#color .btn');
  const label = link.querySelector('span');
  const preview = $('.shade-preview');
  const originalLabel = label.textContent;
  const originalAlt = preview.alt;
  const original = link.href;
  const message = new URL(original).searchParams.get('text');
  options.forEach(button => button.addEventListener('click', () => {
    const selected = button.getAttribute('aria-pressed') !== 'true';
    options.forEach(el => el.setAttribute('aria-pressed', String(el === button && selected)));
    const shade = button.textContent.toLowerCase();
    preview.dataset.shade = selected ? button.dataset.shade : '';
    preview.alt = selected ? 'Пример окрашивания в ' + shade + ' оттенок' : originalAlt;
    label.textContent = selected ? 'Обсудить ' + shade + ' оттенок' : originalLabel;
    link.href = selected ? waLink(message + ' Мне нравится оттенок «' + button.textContent + '».') : original;
  }));
}
setupShades();

function calculate(items) {
  let minimum = false, total = 0;
  const lines = [];
  for (const item of items) {
    if (!item.qty) continue;
    const amount = item.cost * item.qty;
    total += amount;
    minimum ||= item.minimum;
    lines.push([item.name + (item.qty > 1 ? ' × ' + item.qty : ''), (item.minimum ? 'от ' : '') + rub(amount)]);
  }
  const price = (minimum ? 'от ' : '') + rub(total);
  const message = lines.length
    ? 'Здравствуйте! Хочу записаться в «Баттах».\n' + lines.map(line => line.join(' ')).join('\n') +
      '\nИтого по прайсу ' + price + '. Подскажите, когда можно подойти?'
    : 'Здравствуйте! Хочу записаться в «Баттах». Подскажите, когда можно подойти?';
  return {lines, price, message};
}
const items = $$('.item').map(row => ({
  row, qty:0, cost:Number(row.dataset.cost), minimum:row.dataset.min==='1', name:row.dataset.name
}));
const bookingText = $('#bookingInfo').textContent;
function updateBill() {
  items.forEach(({row,qty}) => {
    row.querySelector('.step span').textContent = qty;
    row.querySelector('.minus').disabled = !qty;
    row.classList.toggle('chosen', !!qty);
  });
  const {lines,price,message} = calculate(items);
  const selected = items.filter(item => item.qty);
  $('#selection').replaceChildren(...lines.map((parts, index) => {
    const li = document.createElement('li');
    li.append(selected[index].row.querySelector('.cut').cloneNode(true));
    for (const part of parts) {
      const span = document.createElement('span');
      span.textContent = part;
      li.append(span);
    }
    return li;
  }));
  $('#empty').hidden = !!lines.length;
  $('#clear').hidden = !lines.length;
  $('#total').textContent = $('.mini strong').textContent = price;
  const whatsapp = waLink(message);
  const telegram = 'https://t.me/+79050948059?text=' + encodeURIComponent(message);
  $$('.send, .finish .pair a:last-child').forEach(a => a.href = whatsapp);
  $$('dialog .tg,.finish .pair a:first-child').forEach(a => a.href = telegram);
  $$('.head .messenger, .mm-c .pair a, .contact-links a').forEach(a => {
    a.href = a.hostname === 'wa.me' ? whatsapp : telegram;
  });
  $('#bookingInfo').textContent = lines.length ?
    'Сумма за выбранные стрижки ' + price + '. Мы добавили ваш выбор в текст для чата. Подтвердите время у мастера.' : bookingText;
  onScroll();
}
items.forEach(item => item.row.querySelectorAll('button').forEach(button => {
  button.addEventListener('click', e => {
    item.qty = Math.max(0,item.qty + (button.classList.contains('plus') ? 1 : -1));
    updateBill();
    if (!item.qty && e.detail===0) item.row.querySelector('.plus').focus({preventScroll:true});
    if (e.detail) animateIn($('#total'));
  });
}));
$('#clear').addEventListener('click', () => {
  items.forEach(item => item.qty = 0);
  updateBill();
  $('.bill .send').focus({preventScroll:true});
});
function onScroll() {
  document.body.classList.toggle('scrolled',window.scrollY > 12);
  $('.mini').hidden = !($('#empty').hidden && $('#prices').getBoundingClientRect().top < 100 &&
    $('#bill').getBoundingClientRect().top > innerHeight-32);
}
window.addEventListener('scroll',onScroll,{passive:true});
window.addEventListener('resize',onScroll);
updateBill();

function setupReviewSlider() {
  const list = $('.track');
  const cards = [...list.children];
  const pager = $('.reviews .arrows');
  const [previous, next] = pager.querySelectorAll('button');
  const counter = $('#counter');

  function step() {
    return cards[1].offsetLeft - cards[0].offsetLeft;
  }

  function index() {
    return Math.max(0, Math.min(cards.length - 1, Math.round(list.scrollLeft / step())));
  }

  function sync() {
    const active = index();
    const visible = Math.max(1,Math.round(list.clientWidth / step()));
    const value = (active + 1) + (visible > 1 ? '…' + (active + visible) : '') + ' из ' + cards.length;
    if (counter.textContent !== value) counter.textContent = value;
    previous.disabled = active === 0;
    next.disabled = active + visible >= cards.length;
  }

  function go(delta, keyboard) {
    list.scrollTo({ left: (index() + delta) * step(), behavior: reduced.matches || keyboard ? 'instant' : 'smooth' });
  }

  previous.addEventListener('click', e => go(-1, e.detail === 0));
  next.addEventListener('click', e => go(1, e.detail === 0));
  list.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    go(e.key === 'ArrowRight' ? 1 : -1, true);
  });
  list.addEventListener('scroll', sync, { passive: true });
  new ResizeObserver(sync).observe(list);
  sync();
}
setupReviewSlider();
  $$('.questions button').forEach((button) =>
    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') !== 'true';
      button.setAttribute('aria-expanded', String(open));
      button.closest('article').classList.toggle('open', open);
      document.getElementById(button.getAttribute('aria-controls')).inert = !open;
    }),
  );

function setupMap() {
  if (!window.L) return;
  const coords = [62.026608,129.698142];
  const map = L.map('map', {
    scrollWheelZoom:false, dragging:!matchMedia('(pointer:coarse)').matches,
    zoomAnimation:!reduced.matches,fadeAnimation:!reduced.matches
  }).setView(coords,17);
  map.attributionControl.setPrefix(false);
  map.zoomControl.getContainer().querySelectorAll('a').forEach((a,i) => {
    a.title = i ? 'Уменьшить' : 'Увеличить';
    a.setAttribute('aria-label',a.title);
  });
  const tile = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
    maxZoom:19, attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  });
  // The local area plan stays visible even if the tile server is offline.
  const area = $('.area');
  $('#map').inert = true;
  tile.once('tileload', () => {
    area.hidden = true;
    $('#map').inert = false;
  });
  tile.addTo(map);
  const icon = L.divIcon({
    className:'brand-pin',html:'<span class="pin-label"><img src="favicon.svg?v=2" alt="Баттах"></span>',
    iconSize:[66,66],iconAnchor:[33,72],popupAnchor:[0,-68]
  });
  L.marker(coords,{icon,title:'Баттах'}).addTo(map).bindPopup('Баттах<br>ул. Лермонтова, 94/2, 1 этаж');
  new ResizeObserver(() => map.invalidateSize({pan:false})).observe($('#map'));
}
setupMap();

const ribbon = $('.marquee__track');
const services = Array.from(ribbon.children);
for (let copy = 0; copy < 3; copy++) {
  ribbon.append(...services.map(span => span.cloneNode(true)));
}

function setupPointer() {
  const cursor = $('.cursor');
  const enabled = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  let x, y, left, top, pending;
  function follow() {
    left += (x - left) * .22;
    top += (y - top) * .22;
    cursor.style.transform = 'translate(' + left + 'px,' + top + 'px)';
    pending = Math.hypot(x - left, y - top) > .3 ? requestAnimationFrame(follow) : null;
  }
  window.addEventListener('mousemove', event => {
    if (!enabled.matches) return;
    x = event.clientX;
    y = event.clientY;
    if (!cursor.classList.contains('on')) {
      left = x;
      top = y;
      cursor.classList.add('on');
    }
    if (!pending) follow();
  });
  document.addEventListener('mouseover', event => {
    cursor.classList.toggle('link', !!event.target.closest('a,button'));
  });
  document.addEventListener('mouseleave', () => cursor.classList.remove('on'));
}
setupPointer();

function setupEntrances() {
  if (!window.IntersectionObserver || !Element.prototype.animate || reduced.matches) return;

  const observer = new IntersectionObserver(entries => {
    let stagger = 0;
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting || target.hidden) continue;
      observer.unobserve(target);
      target.classList.remove('awaiting-entry');
      if (reduced.matches || document.body.classList.contains('keyboard')) continue;

      const delay = Math.min(stagger * 70, 210);
      stagger++;
      target.animate([
        {opacity:0, translate:'0 38px'},
        {opacity:1, translate:'0 0'}
      ], {
        id:'entrance', duration:880, delay, fill:'backwards',
        easing:'cubic-bezier(.22,.61,.25,1)'
      });
      target.querySelectorAll('.star').forEach((star, i) => {
        star.animate([
          {transform:'scale(.45) rotate(-25deg)', opacity:0},
          {transform:'scale(1) rotate(0)', opacity:1}
        ], {
          duration:480, delay:delay + 240 + i * 75, fill:'backwards',
          easing:'cubic-bezier(.2,.8,.3,1)'
        });
      });
    }
  }, {rootMargin:'0px 0px -24px 0px'});

  // Keep the resting layout for anchors, and hide each card before its first visible frame.
  function observe(element) {
    if (reduced.matches) return;
    if (element.matches('.work') && !element.classList.contains('awaiting-entry')) {
      element.getAnimations().find(animation => animation.id === 'entrance')?.cancel();
    }
    element.classList.add('awaiting-entry');
    observer.observe(element);
  }

  const targets = [
    '#ideas .row', '.photos article', '#prices h2', '.lead', '.rates article', '.bill',
    '.color-sample', '.color h2', '.color-steps li', '.color .btn',
    '.kid-art', '.kids h2', '.kid-tips li', '.kids .btn',
    '#gallery .row', '.filters', '.work:not([hidden])', '#about h2', '.reasons article',
    '.reviews .row', '.track figure', '.faq .split > div:first-child', '.questions article',
    '#contacts > div', '.finish h2', '.finish p', '.finish .pair', '.big'
  ];
  $$(targets.join(',')).forEach(observe);
  return {observe};
}
