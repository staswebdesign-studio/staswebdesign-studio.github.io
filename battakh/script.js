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
  if (document.body.classList.contains('menu-open') || $('dialog').open) lenis.stop();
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

function setupPortraits() {
  const album = $('.album');
  const shots = $$('.shot');
  const looks = [
    ['Женская стрижка','от 1 000 ₽','#women'],
    ['Мужская модельная','от 700 ₽','#men'],
    ['Детская модельная','600 ₽','#child']
  ];
  let active = 0;
  let cut;
  const zoom = $('.zoom');
  function setDetail(on) {
    album.classList.toggle('detail',on);
    zoom.setAttribute('aria-pressed',String(on));
    zoom.setAttribute('aria-label',on ? 'Вернуть общий план' : 'Рассмотреть стрижку');
  }
  zoom.addEventListener('click', () => setDetail(!album.classList.contains('detail')));
  function change(by, keyboard) {
    cut?.cancel();
    setDetail(false);
    const old = shots[active];
    active = (active + by + shots.length) % shots.length;
    const current = shots[active];
    const [label, price, id] = looks[active];
    shots.forEach(shot => shot.classList.remove('leaving'));
    toggleImage(shots, active);
    $('.look').href = id;
    $('.look').setAttribute('aria-label', label + ', ' + price + '. Перейти к ценам');
    $('.look span').textContent = label;
    $('.look strong').textContent = price;
    $('.meter i').style.transform = 'translateX(' + (active * 100) + '%)';
    if (reduced.matches || keyboard) return;
    old.classList.add('leaving');
    const reveal = by > 0 ?
      ['polygon(115% 0,115% 0,100% 100%,100% 100%)','polygon(0 0,115% 0,100% 100%,-15% 100%)'] :
      ['polygon(0 0,0 0,-15% 100%,-15% 100%)','polygon(0 0,115% 0,100% 100%,-15% 100%)'];
    cut = current.animate({clipPath:reveal},{duration:285,easing:'cubic-bezier(.22,.72,.2,1)'});
    cut.onfinish = () => old.classList.remove('leaving');
    animateIn($('.look'));
  }
  $('.album .prev').addEventListener('click', e => change(-1,e.detail===0));
  $('.album .next').addEventListener('click', e => change(1,e.detail===0));
  album.addEventListener('keydown', e => {
    if (e.key === 'Escape') setDetail(false);
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      change(e.key === 'ArrowRight' ? 1 : -1,true);
    }
  });
  let drag;
  album.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || e.target.closest('button,a')) return;
    drag = [e.clientX,e.clientY,e.pointerId,e.timeStamp];
    album.setPointerCapture(e.pointerId);
  });
  album.addEventListener('pointercancel', () => drag = null);
  album.addEventListener('pointerup', e => {
    if (!drag || drag[2] !== e.pointerId) return;
    const dx = e.clientX - drag[0], dy = e.clientY - drag[1];
    const elapsed = e.timeStamp - drag[3];
    drag = null;
    if (Math.hypot(dx,dy)<7) setDetail(!album.classList.contains('detail'));
    const distance = Math.abs(dx);
    if (distance > Math.abs(dy)*1.35 && (distance > 36 || (distance > 18 && elapsed < 150))) {
      change(dx < 0 ? 1 : -1, false);
    }
  });
}
setupPortraits();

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
  $('#selection').replaceChildren(...lines.map(parts => {
    const li = document.createElement('li');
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
  $$('.head .messenger, .mm-c .pair a').forEach(a => {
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
  const error = $('.map-error');
  const show = $('#showMap');
  const fallback = () => {
    const link = document.createElement('a');
    link.href = 'https://www.openstreetmap.org/?mlat=62.026607&mlon=129.698161#map=18/62.026607/129.698161';
    link.textContent = 'Открыть в OpenStreetMap';
    link.className = 'textlink';
    link.target = '_blank';
    link.rel = 'noopener';
    show.replaceWith(link);
  };
  if (!window.L) return fallback();
  show.disabled = true;
  show.textContent = 'Загружаем карту…';
  const coords = [62.026607,129.698161];
  const map = L.map('map', {
    scrollWheelZoom:false, dragging:!matchMedia('(pointer:coarse)').matches,
    zoomAnimation:!reduced.matches,fadeAnimation:!reduced.matches,
  }).setView(coords,17);
  map.attributionControl.setPrefix(false);
  map.zoomControl.getContainer().querySelectorAll('a').forEach((a,i) => {
    a.title = i ? 'Уменьшить' : 'Увеличить';
    a.setAttribute('aria-label',a.title);
  });
  const tile = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
    maxZoom:19, attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  });
  let loaded = false;
  const timer = setTimeout(() => { if (!loaded) fallback(); },7000);
  tile.on('tileload', () => {
    loaded = true;
    clearTimeout(timer);
    error.hidden = true;
    $('#map').inert = false;
  });
  tile.on('load', () => {
    if (!loaded) { clearTimeout(timer); fallback(); }
  });
  tile.addTo(map);
  const icon = L.divIcon({
    className:'',html:'<span class="pin-label">Баттах</span>',
    iconSize:[104,42],iconAnchor:[52,45],popupAnchor:[0,-44]
  });
  L.marker(coords,{icon,title:'Баттах'}).addTo(map).bindPopup('Баттах<br>ул. Лермонтова, 94/2, 1 этаж');
}
$('#map').inert = true;
$('#showMap').addEventListener('click',setupMap,{once:true});

if (!reduced.matches && 'IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => {
    entries.forEach(({target,isIntersecting}) => {
      if (isIntersecting) {
        reveal.unobserve(target);
        animateIn(target);
      }
    });
  },{threshold:.14});
  $$('.color .wrap,.finish .wrap').forEach(el => reveal.observe(el));
}
