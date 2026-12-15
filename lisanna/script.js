'use strict';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mobileLayout = matchMedia('(max-width: 1000px)');
// Keyboard navigation should move focus immediately, including during a transition.
const keyboard = () => document.documentElement.classList.contains('keyboard');
document.addEventListener('keydown', () => document.documentElement.classList.add('keyboard'), true);
document.addEventListener('pointerdown', () => document.documentElement.classList.remove('keyboard'), true);
const pageScroll = $('.page-scroll');
const waLink = (text) => 'https://wa.me/79146059458?text=' + encodeURIComponent(text);
const rub = (value) => Math.round(value).toLocaleString('ru-RU') + ' ₽';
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
  if (document.body.classList.contains('menu-open')) lenis.stop();
}
startScroll();
reduced.addEventListener('change', startScroll);
mobileLayout.addEventListener('change', startScroll);

const burger = $('#burger');
const menu = $('#mm');
function setMenu(open, restore = false, focusFirst = true) {
  document.body.classList.toggle('menu-open', open);
  menu.inert = !open;
  pageScroll.inert = open;
  $('.skip').inert = open;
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
  const first = $('.head .brand');
  const last = menu.querySelector('.pair a:last-child');
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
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
  scrollToSection(target);
});

function scrollToSection(target, instant = false) {
  const container = window;
  // Ignore reveal transforms when measuring the anchor's layout position.
  let top = 0;
  for (let el = target; el && el !== container; el = el.offsetParent) top += el.offsetTop;
  top = Math.max(0, top - $('.head').offsetHeight);
  instant ||= keyboard() || reduced.matches;
  if (lenis) lenis.scrollTo(top, { duration: .8, force: true, immediate: instant });
  else container.scrollTo({ top, behavior: instant ? 'instant' : 'smooth' });
}
window.addEventListener('popstate', (event) => {
  if (!menu.inert) setMenu(false);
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
  element.getAnimations().forEach(animation => animation.cancel());
  if (!reduced.matches && !keyboard()) {
    element.animate(
      [
        { opacity: 0.45, transform: 'translateY(5px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 220, easing: 'cubic-bezier(.23,1,.32,1)' },
    );
  }
}
function toggleImage(list, active) {
  list.forEach((image, index) => {
    image.classList.toggle('active', index === active);
    image.setAttribute('aria-hidden', String(index !== active));
  });
}
function setupMarkets() {
  const buttons = $$('[data-market]');
  const images = $$('[data-scenery]');
  const gallery = $('.market-images');
  function placePhotos() {
    images.forEach((image) => {
      if (mobileLayout.matches) {
        document.querySelector('#panel-' + image.dataset.scenery + ' > div').prepend(image);
      } else if (image.parentElement !== gallery) {
        gallery.append(image);
      }
    });
  }
  placePhotos();
  mobileLayout.addEventListener('change', placePhotos);
  buttons.forEach((button, index) =>
    button.addEventListener('click', event => {
      const before = button.getBoundingClientRect().top;
      const current = $('.market .active .fold');
      const shift = event.isTrusted && mobileLayout.matches && current && current.getBoundingClientRect().bottom <= before + 2 ? current.offsetHeight : 0;
      const opening = button.getAttribute('aria-expanded') !== 'true';
      buttons.forEach((other) => {
        const active = opening && other === button;
        other.closest('article').classList.toggle('active', active);
        other.setAttribute('aria-expanded', String(active));
        document.getElementById(other.getAttribute('aria-controls')).inert = !active;
      });
      toggleImage(images, index);
      if (opening && index < 2) selectLooks(index === 0 ? 'lashes' : 'brows');
      if (shift && before - shift < $('.head').offsetHeight) {
        const destination = window.scrollY + before - shift - $('.head').offsetHeight - 8;
        window.scrollTo({top: Math.max(0,destination),behavior: reduced.matches || keyboard() ? 'instant' : 'smooth'});
      }
    }),
  );
}
function setupReviewSlider() {
  const list = $('#review-list');
  const cards = [...list.children];
  const pager = $('.review-pager');
  const [previous, next] = pager.querySelectorAll('button');
  const counter = pager.querySelector('.review-index');
  const mobile = matchMedia('(max-width: 720px)');

  function step() {
    return cards[1].offsetLeft - cards[0].offsetLeft;
  }

  function index() {
    return Math.max(0, Math.min(cards.length - 1, Math.round(list.scrollLeft / step())));
  }

  function sync() {
    pager.hidden = !mobile.matches;
    list.tabIndex = mobile.matches ? 0 : -1;
    if (!mobile.matches) return;
    const active = index();
    const value = (active + 1) + ' / ' + cards.length;
    if (counter.textContent !== value) counter.textContent = value;
    previous.disabled = active === 0;
    next.disabled = active === cards.length - 1;
  }

  function go(delta) {
    list.scrollTo({ left: (index() + delta) * step(), behavior: reduced.matches || keyboard() ? 'instant' : 'smooth' });
  }

  list.addEventListener('keydown', event => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    go(event.key === 'ArrowRight' ? 1 : -1);
  });
  previous.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
  list.addEventListener('scroll', sync, { passive: true });
  new ResizeObserver(sync).observe(list);
  mobile.addEventListener('change', sync);
  sync();
}
function setupMap() {
  const guide = $('.map-guide');
  const canvas = $('#map');
  if (!window.L || navigator.onLine === false) {
    return;
  }
  const coords = [50.328899, 127.525394];
  const map = L.map('map', {
    scrollWheelZoom: false,
    dragging: !matchMedia('(pointer:coarse)').matches,
  }).setView(coords, 17);
  map.attributionControl.setPrefix(false);
  const tile = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  });
  let loaded = false;
  tile.on('tileerror', event => {
    event.tile.src = L.Util.emptyImageUrl;
  });
  tile.on('tileload', event => {
    if (event.tile.src.startsWith('data:')) return;
    loaded = true;
  });
  tile.on('load', () => {
    if (!loaded) return;
    guide.hidden = true;
    canvas.inert = false;
  });
  tile.addTo(map);
  const icon = L.divIcon({
    className: '',
    html: '<span class="pin-label">Лисанна</span>',
    iconSize: [130, 44],
    iconAnchor: [65, 51],
  });
  L.marker(coords, { icon, title: 'Лисанна' })
    .addTo(map)
    .bindPopup('Лисанна<br>Центральная, Л 42, кабинет 108');
}
setupMarkets();
setupReviewSlider();
$$('.questions button').forEach(button => {
  button.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', String(open));
    button.closest('article').classList.toggle('open', open);
    document.getElementById(button.getAttribute('aria-controls')).inert = !open;
  });
});
const mapObserver = new IntersectionObserver(entries => {
  if (entries[0].isIntersecting) {
    mapObserver.disconnect();
    setupMap();
  }
}, { rootMargin: '650px' });
mapObserver.observe($('#map'));

const updateHeader = () => document.body.classList.toggle('scrolled', scrollY > 18);
window.addEventListener('scroll', updateHeader, {passive:true});
updateHeader();

function setupPortrait() {
  const root = $('[data-ares-scene]');
  const subjects = [
    ['Ваш взгляд', 'в деталях', 'Наращивание ресниц, восстановление бровей и\u00a0волос рядом с\u00a0Благовещенском.'],
    ['Лёгкие', 'ресницы', 'Наращивание с плавным изгибом и акцентом у внешнего уголка глаза.', 'наращивание ресниц'],
    ['Линия', 'бровей', 'Обсудим восстановление бровей там, где волоски стали расти реже.', 'восстановление бровей'],
    ['Уход', 'за волосами', 'Аппаратное восстановление волос без инъекций. Начнём с консультации.', 'консультацию по восстановлению волос']
  ];
  const details = $$('.detail');
  const buttons = $$('[data-focus]');
  const back = $('.reset');
  const booking = $('.primary');
  const original = booking.href;
  const secondary = $('.intro .outline');
  const person = $('.subject');
  const bookingIcon = booking.querySelector('svg');
  function openService(index) {
    const target = $('[data-market="' + index + '"]');
    if (target.getAttribute('aria-expanded') !== 'true') target.click();
    else if (index < 3) selectLooks(index === 1 ? 'lashes' : 'brows');
  }
  secondary.addEventListener('click', () => {
    if (current) openService(current);
  });
  let current = 0;
  function show(index) {
    current = index;
    const [title, accent, text, service] = subjects[index];
    root.classList.toggle('focused', !!index);
    back.hidden = !index;
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(index === i+1)));
    toggleImage(details, index-1);
    $('h1').firstChild.nodeValue = title;
    $('h1 em').textContent = accent;
    $('.subject p').textContent = text;
    booking.href = index ? waLink('Здравствуйте! Хочу записаться на ' + service + '. Подскажите, какое время свободно?') : original;
    booking.setAttribute('aria-label', index ? 'Записаться на ' + service + ' в WhatsApp' : 'Записаться в DIKIDI');
    bookingIcon.setAttribute('class', index ? 'ic wa' : 'ic arrow');
    bookingIcon.querySelector('use').setAttribute('href', index ? '#i-wa' : '#i-arrow');
    secondary.href = index ? '#services' : '#prices';
    secondary.firstChild.nodeValue = index ? 'Об услуге' : 'Цены';
    if (index) openService(index);
    // Do not erase a visitor's own selection when previewing another photo.
    if (!billEdited) {
      $$('.bill input').forEach((input,i) => input.checked = i+1 === (index || 1));
      updateBill();
    }
    if (!reduced.matches) animateIn(person);
  }
  function restore() {
    const previous = current;
    show(0);
    buttons[previous - 1]?.focus({preventScroll:true});
  }
  buttons.forEach((button,i) => button.addEventListener('click', () => show(current === i+1 ? 0 : i+1)));
  back.addEventListener('click',restore);
  root.addEventListener('keydown', event => {
    if (event.key === 'Escape' && current) restore();
    if (!event.target.matches('[data-focus]')) return;
    if (['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(event.key)) {
      event.preventDefault();
      const next = (buttons.indexOf(event.target) + (['ArrowUp','ArrowLeft'].includes(event.key) ? 2 : 1)) % 3;
      buttons[next].focus({preventScroll:true});
      show(next+1);
    }
  });
}

function buildInquiry(choices) {
  const amount = choices.reduce((sum, input) => sum + Number(input.value), 0);
  const total = amount ? 'от ' + rub(amount) : '0 ₽';
  const message = !amount
    ? 'Здравствуйте! Помогите подобрать процедуру для первого визита.'
    : 'Здравствуйте! Хочу записаться в студию «Лисанна».\n' +
        choices.map(input => input.dataset.name).join(', ') +
        '.\nОриентир по городу ' + total +
        (choices.some(input => input.dataset.name === 'Восстановление бровей') ? ' (для бровей указана цена оформления)' : '') +
        '. Сколько стоят выбранные процедуры в студии и когда можно прийти?';
  return {total, href:waLink(message)};
}

function updateBill() {
  const selected = $$('.bill input:checked');
  const quote = buildInquiry(selected);
  const bill = $('.bill output');
  bill.textContent = quote.total;
  const link = $('.bill .btn');
  link.href = quote.href;
  link.firstChild.nodeValue = selected.length ? 'Обсудить в WhatsApp' : 'Помогите выбрать';
  animateIn(bill);
}
let billEdited = false;
$('.bill').addEventListener('change', () => {
  billEdited = true;
  updateBill();
});
window.addEventListener('pageshow', updateBill);
updateBill();
setupPortrait();

const reveal = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('in');
      reveal.unobserve(entry.target);
    }
  });
}, {rootMargin:'0px 0px -6% 0px',threshold:.06});
if (!reduced.matches) $$('.section h2,.final h2').forEach(el => reveal.observe(el));

const styleButtons = $$('[data-pick]');
function selectLooks(kind) {
  styleButtons.forEach(button => button.setAttribute('aria-pressed',String(button.dataset.pick === kind)));
  $$('[data-kind]').forEach(look => look.hidden = look.dataset.kind !== kind);
  animateIn($('.looks-grid'));
}
styleButtons.forEach(button => button.addEventListener('click', () => selectLooks(button.dataset.pick)));
