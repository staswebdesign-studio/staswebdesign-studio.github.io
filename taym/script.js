'use strict';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

// Wait for the browser to position an anchor or restore history before arming
// already-rendered content. Freshly inserted catalogue items can enter immediately.
let initialEntrances = [];
function armEntrance(target, prepare, clip) {
  if (initialEntrances) {
    initialEntrances.push(anchorTop => {
      const rect = target.getBoundingClientRect();
      const bounds = clip?.getBoundingClientRect();
      const inCurrentView = rect.bottom > 0 && rect.top < innerHeight;
      const atAnchor = anchorTop != null && rect.bottom > anchorTop && rect.top < anchorTop+innerHeight;
      if ((inCurrentView || atAnchor) && rect.right > Math.max(0,bounds?.left ?? 0) && rect.left < Math.min(innerWidth,bounds?.right ?? innerWidth)) return;
      if (!reduced.matches && !target.matches(':focus-within')) prepare();
    });
  } else if (!reduced.matches && !target.matches(':focus-within')) prepare();
}
function finishInitialLayout() {
  const pending = initialEntrances;
  initialEntrances = null;
  const anchor = document.getElementById(location.hash.slice(1));
  const anchorTop = anchor ? anchor.getBoundingClientRect().top - ($('.head')?.offsetHeight || 0) : null;
  pending.forEach(prepare => prepare(anchorTop));
}

const entryClasses = ['section-pending','review-pending','awaiting-entry'];
const entranceIds = ['section-entry','review-entry','review-star','catalogue-entry'];
function finishEntrance(target) {
  target.classList.remove(...entryClasses);
  target.getAnimations().filter(animation => entranceIds.includes(animation.id)).forEach(animation => animation.cancel());
}
document.addEventListener('focusin',event => {
  for (let target = event.target; target instanceof Element; target = target.parentElement) finishEntrance(target);
});
reduced.addEventListener('change',event => {
  if (!event.matches) return;
  document.querySelectorAll('.section-pending,.review-pending,.awaiting-entry').forEach(finishEntrance);
  document.getAnimations().filter(animation => entranceIds.includes(animation.id)).forEach(animation => animation.cancel());
});

function prepareSectionEntrances() {
  if (reduced.matches || !('IntersectionObserver' in window) || !Element.prototype.animate) return;
  const selector = [
    '#prices h2','.length > div','#works .section-head','#works .gallery-footer',
    '.about-copy > *','.family-copy','.family-art','#reviews .section-head','.review-links',
    '#faq h2','#faq .item','#contacts .split > div:first-child > *','#contacts .map-box',
    '.finish .wrap > *','footer .fine','.policy > *'
  ].join(',');
  const observer = new IntersectionObserver(entries => {
    let order = 0;
    for (const {target,isIntersecting} of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (!target.classList.contains('section-pending')) continue;
      target.classList.remove('section-pending');
      if (reduced.matches || target.matches(':focus-within')) continue;
      target.animate([{opacity:.42,translate:'0 7px'},{opacity:1,translate:'none'}], {
        id:'section-entry',duration:450,delay:Math.min(order++ * 35,105),
        easing:'cubic-bezier(.2,.7,.25,1)',fill:'backwards'
      });
    }
  },{rootMargin:'0px 0px 0px 0px'});
  $$(selector).forEach(target => armEntrance(target,() => {
    target.classList.add('section-pending');
    observer.observe(target);
  }));
}
prepareSectionEntrances();

if ($('#top')) setupSalon();
else if ($('.policy-head')) {
  const policyHead = $('.policy-head');
  const compact = () => policyHead.classList.toggle('solid',window.scrollY > 24);
  window.addEventListener('scroll',compact,{passive:true});
  compact();
}
if ((location.hash || performance.getEntriesByType('navigation')[0]?.type !== 'navigate') && document.readyState !== 'complete') {
  window.addEventListener('pageshow',() => setTimeout(finishInitialLayout,0),{once:true});
} else finishInitialLayout();

function setupSalon() {
const mobileLayout = matchMedia('(max-width: 1000px)');
const pageScroll = $('.page-scroll');
const waLink = (text) => 'https://wa.me/79142725680?text=' + encodeURIComponent(text);
const rub = (value) => Math.round(value).toLocaleString('ru-RU') + ' ₽';
let lenis;
let frame;

function startScroll() {
  cancelAnimationFrame(frame);
  lenis?.destroy();
  lenis =
    !reduced.matches && !mobileLayout.matches && window.Lenis
      ? new Lenis({ duration: 1.1, smoothWheel: true, prevent: node => node.classList?.contains("bill") && node.scrollHeight > node.clientHeight })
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
document.addEventListener('keydown', () => document.body.classList.add('keyboard'));
document.addEventListener('pointerdown', () => document.body.classList.remove('keyboard'), {passive:true});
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
  scheduleRotation();
}
burger.addEventListener('click', (event) => setMenu(menu.inert, true, event.detail === 0));
matchMedia('(min-width:1001px)').addEventListener('change', (event) => {
  if (event.matches && !menu.inert) setMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (menu.inert) return;
  if (event.key === 'Escape') setMenu(false, true);
  if (event.key !== 'Tab') return;
  const first = $('.brand');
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
  if (link.dataset.price) selectCategory(+link.dataset.price);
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
  scrollToSection(target,event.detail === 0);
});

function scrollToSection(target, instant = false) {
  const container = window;

  const offset = target.classList.contains('row') ? 16 : 0;
  const headerHeight = mobileLayout.matches ? head.offsetHeight : parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--compact-header'));
  const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - headerHeight - offset);
  if (lenis) lenis.scrollTo(top, { duration: 1.05, force: true, immediate:instant });
  else container.scrollTo({ top, behavior: instant || reduced.matches ? 'instant' : 'smooth' });
}
window.addEventListener('popstate', (event) => {
  if (!mobileLayout.matches) return;

  requestAnimationFrame(() => {
    if (Number.isFinite(event.state?.pageTop)) {
      window.scrollTo({ top: event.state.pageTop, behavior: 'instant' });
      return;
    }
    const target = document.getElementById(location.hash.slice(1) || 'top');
    if (target) scrollToSection(target, true);
  });
});

const head = $('.head');
const hero = $('.hero');
const photos = $('.photos');
const frames = $$('.photos > img');
const scenes = [
  ['В салоне «Тайм»', 'about'],
  ['Креативная', 'svc0-0'],
  ['До плеч', 'svc1-1'],
  ['Короткая', 'svc1-0']
];
const place = $('.hero .place');
function fitHeroPhoto() {
  const edge = place.getBoundingClientRect().top - hero.getBoundingClientRect().top;
  photos.style.setProperty('--edge', Math.round(edge) + 'px');
}
fitHeroPhoto();
window.addEventListener('resize', fitHeroPhoto);
if ('ResizeObserver' in window) {
  const sizing = new ResizeObserver(fitHeroPhoto);
  sizing.observe($('.hero .intro'));
  sizing.observe($('.hero .cover'));
}

const readyFrames = frames.map(image => image.decode().then(() => true, () => false));
let shownFrame = 0;
let requestedFrame = 0;
let changingFrame = false;
function showSceneInfo(index) {
  const [title, target] = scenes[index];
  const price = index ? ' · ' + document.getElementById(target).querySelector('strong').textContent : '';
  const detail = $('#detail');
  detail.textContent = title + price;
  detail.href = '#' + target;
  detail.dataset.price = index ? target[3] : '';
  detail.setAttribute('aria-label',(index+1)+' из '+frames.length+'. '+title+price+(index ? '. Перейти к цене' : '. О салоне'));
  $('.award').hidden = index !== 0;
  $('#number').textContent = '0' + (index + 1);
  $('.track i').style.transform = 'scaleX(' + ((index+1)/frames.length) + ')';
}
async function changeFrame(step, automatic = false) {
  requestedFrame = (requestedFrame + step + frames.length) % frames.length;
  if (changingFrame) return;
  changingFrame = true;
  try {
    // Coalesce new input during a fade so only one pair of photographs can be visible.
    while (requestedFrame !== shownFrame) {
      const index = requestedFrame;
      const ready = await readyFrames[index];
      if (index !== requestedFrame) continue;
      const next = frames[index];
      if (!ready && !(next.complete && next.naturalWidth)) {
        requestedFrame = shownFrame;
        break;
      }
      const previous = frames[shownFrame];
      previous.classList.remove('current');
      previous.setAttribute('aria-hidden','true');
      next.classList.add('current');
      next.setAttribute('aria-hidden','false');
      shownFrame = index;
      showSceneInfo(index);
      if (!reduced.matches && next.animate) {
        const timing = {duration:automatic ? 600 : 185,easing:'ease-in-out'};
        const incoming = next.animate([{opacity:0},{opacity:1}],timing);
        const outgoing = previous.animate([{opacity:1},{opacity:0}],timing);
        await Promise.allSettled([incoming.finished,outgoing.finished]);
      }
    }
  } finally {
    changingFrame = false;
  }
}
function arrows(box, act) {
  box.querySelector('.prev').addEventListener('click', e => act(-1,e.detail === 0));
  box.querySelector('.next').addEventListener('click', e => act(1,e.detail === 0));
  box.addEventListener('keydown', e => {
    if (!['ArrowRight','ArrowLeft'].includes(e.key)) return;
    e.preventDefault();
    act(e.key === 'ArrowRight' ? 1 : -1,true);
  });
}
function swipe(box, act) {
  let start;
  box.addEventListener('touchstart', e => {
    start = e.touches.length === 1 ? e.touches[0] : null;
  }, {passive:true});
  box.addEventListener('touchcancel', () => start=null);
  box.addEventListener('touchend', e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy)*1.3) act(dx < 0 ? 1 : -1);
  }, {passive:true});
}
const rotationToggle = $('.rotation-toggle');
const detailLink = $('#detail');
const frameInfo = $('.frame-info');
let rotationTimer;
let rotationGeneration = 0;
let manuallyPaused = false;
let heroInView = hero.getBoundingClientRect().bottom > head.offsetHeight;
let linkPressed = false;
const protectedLinks = [detailLink,$('.award')];
function canRotate() {
  const linkActive = protectedLinks.some(link => !link.hidden && (
    link === document.activeElement || (matchMedia('(hover:hover)').matches && link.matches(':hover'))
  ));
  return heroInView && !document.hidden && !reduced.matches && !manuallyPaused &&
    menu.inert && !document.querySelector('dialog[open]') && !linkActive && !linkPressed;
}
function scheduleRotation() {
  clearTimeout(rotationTimer);
  const generation = ++rotationGeneration;
  const enabled = canRotate();
  rotationToggle.hidden = reduced.matches;
  frameInfo.setAttribute('aria-live',enabled ? 'off' : 'polite');
  if (!enabled) return;
  rotationTimer = setTimeout(async () => {
    const next = (shownFrame+1)%frames.length;
    const ready = await readyFrames[next];
    if (generation !== rotationGeneration || !canRotate()) return;
    if (ready && !changingFrame) changeFrame(1,true);
    scheduleRotation();
  },7500);
}
function manualStep(step) {
  changeFrame(step);
  scheduleRotation();
}
arrows(hero,manualStep);
swipe(hero,manualStep);
rotationToggle.addEventListener('click',() => {
  manuallyPaused = !manuallyPaused;
  rotationToggle.toggleAttribute('data-paused',manuallyPaused);
  rotationToggle.setAttribute('aria-label',manuallyPaused ? 'Возобновить автолистание фотографий' : 'Приостановить автолистание фотографий');
  scheduleRotation();
});
protectedLinks.forEach(link => {
  link.addEventListener('pointerenter',scheduleRotation);
  link.addEventListener('pointerleave',scheduleRotation);
  link.addEventListener('focus',scheduleRotation);
  link.addEventListener('blur',() => queueMicrotask(scheduleRotation));
  link.addEventListener('pointerdown',() => { linkPressed = true; scheduleRotation(); });
});
function releaseLink() {
  if (!linkPressed) return;
  linkPressed = false;
  scheduleRotation();
}
window.addEventListener('pointerup',releaseLink);
window.addEventListener('pointercancel',releaseLink);
document.addEventListener('visibilitychange',scheduleRotation);
reduced.addEventListener('change',scheduleRotation);
window.addEventListener('pageshow',event => { if (event.persisted) scheduleRotation(); });
window.addEventListener('pagehide',() => {
  clearTimeout(rotationTimer);
  ++rotationGeneration;
});
if ('IntersectionObserver' in window) {
  const visibility = new IntersectionObserver(([entry]) => {
    if (heroInView === entry.isIntersecting) return;
    heroInView = entry.isIntersecting;
    scheduleRotation();
  },{rootMargin:'-64px 0px 0px'});
  visibility.observe(hero);
} else {
  window.addEventListener('scroll',() => {
    const visible = hero.getBoundingClientRect().bottom > head.offsetHeight;
    if (visible === heroInView) return;
    heroInView = visible;
    scheduleRotation();
  },{passive:true});
}
scheduleRotation();

const neat = s => s.toLowerCase().replaceAll('ё','е').trim();
const groups = $$('.group');
const rows = $$('.row');
const search = $('.search input');
const categories = $$('[data-cat]');
const selected = new Map();
const mini = $('.mini');
const service = new Map(rows.map(row => {
  const category = row.closest('.group').querySelector('h3').textContent;
  const name = row.querySelector('.name span').textContent;
  return [row.id, {category, name, low:+row.dataset.lo, high:+row.dataset.hi, row}];
}));
let category = 0;
function switchTab(buttons, index) {
  buttons.forEach((b,i) => b.setAttribute('aria-pressed',String(i === index)));
}
const entranceObserver = 'IntersectionObserver' in window && Element.prototype.animate
  ? new IntersectionObserver(entries => {
    let order = 0;
    for (const {target,isIntersecting} of entries) {
      if (!isIntersecting || !target.classList.contains('awaiting-entry')) continue;
      entranceObserver.unobserve(target);
      target.classList.remove('awaiting-entry');
      if (reduced.matches || target.matches(':focus-within')) continue;
      target.animate([{opacity:0,translate:'0 38px'},{opacity:1,translate:'0 0'}],{
        id:'catalogue-entry', duration:880, delay:Math.min(order++ * 70,210),
        easing:'cubic-bezier(.22,.61,.25,1)', fill:'backwards'
      });
    }
  },{rootMargin:'0px 0px -24px 0px'})
  : null;
function observeEntrance(target) {
  if (!entranceObserver || reduced.matches) return;
  armEntrance(target,() => {
    target.getAnimations().find(animation => animation.id === 'catalogue-entry')?.cancel();
    entranceObserver.unobserve(target);
    target.classList.add('awaiting-entry');
    entranceObserver.observe(target);
  });
}
$$('#prices .search, #prices .tabs, #prices .bill, #prices .update').forEach(observeEntrance);
function renderList(replay = false) {
  const term = neat(search.value);
  const tokens = term.split(/\s+/);
  $('#list').classList.toggle('searching',!!term);
  switchTab(categories,term ? -1 : category);
  groups.forEach((group,i) => {
    const previouslyShown = !group.hidden;
    const words = group.querySelector('h3').textContent + (i<3 ? ' стрижка' : '');
    group.querySelectorAll('.row').forEach(row => {
      const label = neat(words+' '+row.textContent);
      const wasHidden = row.hidden;
      row.hidden = !!term && !tokens.every(t => label.includes(t));
      if (!row.hidden && (term || category === i) && (replay || wasHidden || !previouslyShown)) observeEntrance(row);
    });
    group.hidden = term ? !group.querySelector('.row:not([hidden])') : category !== i;
    if (!group.hidden && (replay || !previouslyShown)) {
      [...group.querySelectorAll('h3,.note')].forEach(observeEntrance);
    }
  });
  $('.empty').hidden = groups.some(g => !g.hidden);
  updatePage();
}
function selectCategory(i) {
  const replay = category !== i || Boolean(search.value);
  category = i;
  search.value = '';
  renderList(replay);
}
categories.forEach((button,i) => button.addEventListener('click',() => selectCategory(i)));
search.addEventListener('input',() => renderList());
$('#reset').addEventListener('click',() => { selectCategory(category); search.focus(); });
function restoreCategory() {
  const group = location.hash.match(/^#svc(\d)-/);
  if (group) selectCategory(+group[1]);
}
renderList(true);
restoreCategory();
window.addEventListener('popstate',restoreCategory);

function totalFor(cart, catalogue) {
  let low = 0, high = 0, fixedLimit = true;
  const lines = [];
  for (const [key, count] of cart) {
    const item = catalogue.get(key);
    low += item.low*count;
    high += item.high*count;
    if (!item.high) fixedLimit = false;
    lines.push(item.category + ' / ' + item.name + ' × ' + count);
  }
  const sum = !fixedLimit ? 'от '+rub(low) : high === low ? rub(low) : 'от '+rub(low).replace(' ₽','')+' до '+rub(high);
  const msg = ['Здравствуйте! Хочу записаться в «Тайм» на Лермонтова, 24.',...lines,'Сумма по прайсу '+sum+'.','Подскажите свободное время и подтвердите, пожалуйста, стоимость.'].join('\n');
  return {sum, url:waLink(msg)};
}
const defaultWA = $('#send').href;
const basket = $('#basket');
const bookingTrigger = 'a.btn[href*="yclients.ru"]';
const booking = document.createElement('dialog');
booking.id = 'booking';
booking.dataset.lenisPrevent = '';
booking.setAttribute('aria-labelledby','booking-title');
booking.innerHTML = `
  <header class="book-head"><div><p>Тайм · Лермонтова, 24</p><h2 id="booking-title">Запись в салон</h2></div>
    <button class="book-close round" type="button" aria-label="Закрыть окно записи" autofocus>×</button></header>
  <div class="book-body"><div class="book-picker"><h3>Выберите услугу</h3>
    <label>Категория<select id="book-category"></select></label>
    <label>Услуга<select id="book-service"></select></label>
    <p id="book-detail"></p><button class="btn book-add" type="button"><svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>Добавить в визит</button>
  </div><div class="book-visit"><h3>Ваш визит</h3><p class="book-empty">Добавьте услуги или спросите о свободном времени.</p>
    <div id="book-basket"></div><div class="book-total"><span>Итого по прайсу</span><strong aria-live="polite">0 ₽</strong></div>
    <p class="book-note">Мастер уточнит стоимость и время в переписке.</p>
    <div class="book-links"><a class="btn book-wa" target="_blank" rel="noopener"><svg class="icon" aria-hidden="true"><use href="#i-wa"/></svg>WhatsApp</a>
      <a class="btn book-tg" target="_blank" rel="noopener"><svg class="icon" aria-hidden="true"><use href="#i-tg"/></svg>Telegram</a></div>
    <a class="book-direct" target="_blank" rel="noopener">Выбрать время в YClients <svg class="icon" aria-hidden="true"><use href="#i-out"/></svg></a>
    <p class="book-note">В YClients выберите филиал на Лермонтова, 24 и услуги из прайса.</p>
  </div></div>`;
document.body.append(booking);
const bookCategory = $('#book-category');
const bookService = $('#book-service');
const tgContact = $('a.social[href^="https://t.me/"]').href;
const bookingIcons = {
  scissors:'<circle cx="6" cy="7" r="3"/><circle cx="6" cy="17" r="3"/><path d="m8.5 8.7 12 9.3M8.5 15.3l12-10"/>',
  comb:'<path d="M3 6h18v5H3zM4 11v7m3-7v6m3-6v7m3-7v6m3-6v7m3-7v6"/>',
  tint:'<path d="M5 4h13v6a4 4 0 0 1-4 4h-1l-1 6a1.5 1.5 0 0 1-3 0l-1-6a4 4 0 0 1-3-4zM5 9h13M9 4v5m4-5v5"/>',
  dryer:'<path d="m4 8 11-2a4 4 0 1 1 0 8L4 12zM10 13l1 7h3l-1-6M3 7v6"/><circle cx="16" cy="10" r="1.5"/>'
};
function visitIcon(item) {
  const shape = ['scissors','scissors','comb','tint','dryer'][groups.indexOf(item.row.closest('.group'))];
  return '<svg class="visit-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+bookingIcons[shape]+'</svg>';
}
function quantityButton(id, delta) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'round';
  btn.setAttribute('aria-label',(delta === 1 ? 'Добавить, ' : 'Убрать, ')+service.get(id).name);
  btn.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-'+(delta === 1 ? 'plus' : 'minus')+'"/></svg>';
  btn.addEventListener('click',() => changeItem(id,delta));
  return btn;
}
function syncLine(container, id, count, fallback) {
  const item = service.get(id);
  let line = container.querySelector('[data-service="'+id+'"]');
  if (!count) {
    if (line && line.contains(document.activeElement)) {
      const neighbor = line.nextElementSibling || line.previousElementSibling;
      (neighbor?.querySelector('button') || fallback).focus({preventScroll:true});
    }
    line?.remove();
    return;
  }
  if (!line) {
    line = document.createElement('div');
    line.dataset.service = id;
    line.className = 'line';
    line.innerHTML = '<p>'+visitIcon(item)+'<span></span></p><div><span><b></b></span><strong></strong></div>';
    line.querySelector('p span').textContent = item.category+' · '+item.name;
    line.querySelector('b').before(quantityButton(id,-1));
    line.querySelector('b').after(quantityButton(id,1));
    container.append(line);
  }
  line.querySelector('b').textContent = count;
  line.querySelector('strong').textContent = totalFor([[id,count]],service).sum;
}
function syncVisit() {
  const {sum, url} = totalFor(selected,service);
  const wa = selected.size ? url : defaultWA;
  const tg = new URL(tgContact);
  tg.searchParams.set('text',new URL(wa).searchParams.get('text'));
  $('#hint').hidden = !!selected.size;
  $('.book-empty').hidden = !!selected.size;
  $('.booking-note').textContent = 'Выберите способ записи и согласуйте удобное время.';
  $('#visit output').textContent = sum;
  $('.book-total strong').textContent = sum;
  $('#send').href = wa;
  $('.book-wa').href = wa;
  $('.book-tg').href = tg.href;
  $('.mini span').textContent = sum;
  updatePage();
}
function changeItem(id,delta) {
  const count = Math.max(0,(selected.get(id) || 0)+delta);
  if (count) selected.set(id,count);
  else selected.delete(id);
  const item = service.get(id);
  const add = item.row.querySelector('.add');
  const minus = item.row.querySelector('.row-minus');
  if (!count && document.activeElement === minus) add.focus({preventScroll:true});
  minus.hidden = !count;
  add.classList.toggle('added',count>0);
  add.dataset.count = count;
  add.setAttribute('aria-label','Добавить в визит, '+item.name+'. Выбрано '+count);
  syncLine(basket,id,count,$('#send'));
  syncLine($('#book-basket'),id,count,$('.book-add'));
  syncVisit();
}
rows.forEach(row => {
  const controls = document.createElement('span');
  controls.className = 'price-controls';
  const add = row.querySelector('.add');
  const minus = quantityButton(row.id,-1);
  minus.classList.add('row-minus');
  minus.hidden = true;
  add.before(controls);
  controls.append(minus,add);
  add.addEventListener('click',() => changeItem(row.id,1));
});
groups.forEach((group,i) => bookCategory.add(new Option(group.querySelector('h3').textContent,i)));
function setBookDetail() {
  const item = service.get(bookService.value);
  const detail = item.row.querySelector('small')?.textContent;
  $('#book-detail').textContent = [item.row.querySelector('strong').textContent, detail].filter(Boolean).join(' · ');
}
function fillBookingServices() {
  bookService.replaceChildren();
  groups[bookCategory.value].querySelectorAll('.row').forEach(row => {
    bookService.add(new Option(service.get(row.id).name,row.id));
  });
  setBookDetail();
}
bookCategory.addEventListener('change',fillBookingServices);
bookService.addEventListener('change',setBookDetail);
$('.book-add').addEventListener('click',() => changeItem(bookService.value,1));
$('.book-close').addEventListener('click',() => booking.close());
booking.addEventListener('click',event => {
  if (event.target !== booking) return;
  const box = booking.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) booking.close();
});
let bookingOpener;
$$(bookingTrigger).forEach(link => {
  link.setAttribute('aria-haspopup','dialog');
  link.setAttribute('aria-controls',booking.id);
});
document.addEventListener('click',event => {
  const link = event.target.closest(bookingTrigger);
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  bookingOpener = link.closest('#mm') ? burger : link;
  $('.book-direct').href = link.href;
  bookCategory.value = category;
  fillBookingServices();
  booking.showModal();
  scheduleRotation();
  booking.scrollTop = 0;
  lenis?.stop();
});
booking.addEventListener('close',() => {
  scheduleRotation();
  lenis?.start();
  bookingOpener?.focus({preventScroll:true});
});
syncVisit();
// Restore the visit on Back even when the browser discards this document.
document.addEventListener('click', event => {
  if (event.target.closest('a')?.getAttribute('href') !== 'politika.html') return;
  const visit = { items: [...selected], category, query: search.value };
  history.replaceState({ ...history.state, visit }, '');
});
if (history.state?.visit) {
  const visit = history.state.visit;
  category = visit.category;
  search.value = visit.query;
  renderList();
  for (const [id, count] of visit.items) {
    if (service.has(id)) changeItem(id,count);
  }
}

const lengths = $$('[data-length]');
lengths.forEach((button,i) => button.addEventListener('click',() => {
  switchTab(lengths,i);
  $$('.length-photo img').forEach((img,k) => {
    img.classList.toggle('selected',i===k);
    img.setAttribute('aria-hidden',String(i!==k));
    if (k===i) img.loading='eager';
  });
  const cut = 'svc1-'+i;
  const color = 'svc3-'+(6+i);
  $$('.quote b').forEach((b,k) => b.textContent = service.get(k ? color : cut).row.querySelector('strong').textContent);
  $('#pick').href = '#'+cut;
}));

const filters = $$('[data-filter]');
const workCards = $$('#gal figure');
const galleryWindow = $('.gallery-window');
const galleryToggle = $('#gallery-more');
const compactGallery = matchMedia('(max-width:700px)');
let activeWorkFilter = 0;
let expandedWorks = false;
let galleryFrame = 0;
let galleryNear = false;
let galleryStatusTimer;
const thumbnailStates = new WeakMap();
function matchingWorks() {
  return workCards.filter(card => !activeWorkFilter || +card.dataset.kind === activeWorkFilter);
}
function reportGalleryLoad() {
  if (!expandedWorks) return;
  const loading = matchingWorks().some(card => thumbnailStates.get(card) === 'loading');
  if (!loading) {
    clearTimeout(galleryStatusTimer);
    galleryToggle.querySelector('span').textContent = 'Свернуть';
  }
}
function prepareThumbnail(card,priority) {
  const img = card.querySelector('img');
  if (priority === 'high' || img.fetchPriority !== 'high') img.fetchPriority = priority;
  if (thumbnailStates.has(card)) return;
  thumbnailStates.set(card,'loading');
  if (!img.complete || !img.naturalWidth) card.classList.add('thumb-pending');
  img.loading = 'eager';
  img.decode().then(() => {
    thumbnailStates.set(card,'ready');
    card.classList.remove('thumb-pending');
  },() => {
    thumbnailStates.delete(card);
    card.classList.remove('thumb-pending');
  }).finally(reportGalleryLoad);
}
function warmGallery() {
  galleryNear = true;
  const limit = compactGallery.matches ? 4 : 8;
  const firstRow = compactGallery.matches ? 2 : 4;
  matchingWorks().forEach((card,index) => {
    const priority = index < firstRow || (index >= limit && index < limit+firstRow)
      ? 'high' : index < limit ? 'auto' : 'low';
    prepareThumbnail(card,priority);
  });
}
galleryToggle.addEventListener('pointerenter',warmGallery);
galleryToggle.addEventListener('focus',warmGallery);
if ('IntersectionObserver' in window) {
  const warmup = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    warmGallery();
    warmup.disconnect();
  },{rootMargin:'650px 0px'});
  warmup.observe($('#works'));
}
function workCount(n) {
  if (n % 10 === 1 && n % 100 !== 11) return 'работу';
  if ([2,3,4].includes(n % 10) && ![12,13,14].includes(n % 100)) return 'работы';
  return 'работ';
}
function displayWorks(animate = false, keyboard = false, replay = false) {
  clearTimeout(galleryStatusTimer);
  cancelAnimationFrame(galleryFrame);
  const start = galleryWindow.getBoundingClientRect().height;
  const toggleTop = galleryToggle.getBoundingClientRect().top;
  const preserve = animate && !expandedWorks && toggleTop >= 0 && toggleTop < innerHeight;
  const limit = compactGallery.matches ? 4 : 8;
  const matches = matchingWorks();
  const visible = expandedWorks ? matches : matches.slice(0,limit);
  const extra = matches.length - limit;
  galleryToggle.hidden = extra <= 0;
  galleryToggle.setAttribute('aria-expanded',String(expandedWorks));
  galleryToggle.querySelector('span').textContent = expandedWorks ? 'Свернуть' : 'Показать ещё '+extra+' '+workCount(extra);
  galleryToggle.querySelector('use').setAttribute('href',expandedWorks ? '#i-minus' : '#i-plus');
  if (galleryNear || expandedWorks) warmGallery();
  if (expandedWorks) {
    galleryStatusTimer = setTimeout(() => {
      if (matchingWorks().some(card => thumbnailStates.get(card) === 'loading')) {
        galleryToggle.querySelector('span').textContent = 'Свернуть · загрузка фото…';
      }
    },650);
  }
  galleryWindow.style.height = '';
  for (const card of workCards) {
    const entering = card.hidden || card.inert || replay;
    card.hidden = !visible.includes(card);
    if (!card.hidden && entering) observeEntrance(card);
    card.inert = card.hidden;
  }
  const end = galleryWindow.getBoundingClientRect().height;
  function keepToggle() {
    if (!preserve) return;
    const top = window.scrollY + galleryToggle.getBoundingClientRect().top - toggleTop;
    if (lenis) lenis.scrollTo(top,{immediate:true,force:true});
    else window.scrollTo({top,behavior:'instant'});
  }
  function finish() {
    galleryWindow.style.height = '';
    for (const card of workCards) card.hidden = !visible.includes(card);
    keepToggle();
    document.documentElement.classList.remove('animating-works');
    if (keyboard && expandedWorks) matches[limit]?.querySelector('button').focus({preventScroll:true});
  }
  if (!animate || reduced.matches || Math.abs(start-end)<1) {
    finish();
    return;
  }
  document.documentElement.classList.add('animating-works');
  matches.forEach(card => card.hidden = false);
  galleryWindow.style.height = start+'px';
  const began = performance.now();
  function tick(now) {
    const t = Math.min(1,(now-began)/440);
    galleryWindow.style.height = (end+(start-end)*Math.pow(1-t,3))+'px';
    keepToggle();
    if (t < 1) galleryFrame = requestAnimationFrame(tick);
    else finish();
  }
  galleryFrame = requestAnimationFrame(tick);
}
filters.forEach((button,i) => button.addEventListener('click',() => {
  if (i === activeWorkFilter) return;
  activeWorkFilter = i;
  expandedWorks = false;
  switchTab(filters,i);
  displayWorks(false,false,true);
}));
galleryToggle.addEventListener('click',event => {
  expandedWorks = !expandedWorks;
  displayWorks(true,event.detail === 0);
});
compactGallery.addEventListener('change',() => displayWorks());
displayWorks(false,false,true);
const lb = $('#lb');
const stage = $('.stage');
let galleryItems = [], galleryIndex = 0, photoRequest = 0;
const preparedPhotos = new Map();
function preparePhoto(card) {
  if (!preparedPhotos.has(card)) {
    const source = card.querySelector('img');
    const next = new Image();
    next.draggable = false;
    next.alt = source.alt;
    next.src = source.dataset.full;
    preparedPhotos.set(card,next.decode().then(() => next,() => null));
  }
  return preparedPhotos.get(card);
}
async function showPhoto(index, direction = 0, instant = false) {
  const request = ++photoRequest;
  const count = galleryItems.length;
  galleryIndex = (index + count) % count;
  const card = galleryItems[galleryIndex];
  const nearby = [-1,0,1].map(step => galleryItems[(galleryIndex+step+count)%count]);
  for (const key of preparedPhotos.keys()) {
    if (!nearby.includes(key)) preparedPhotos.delete(key);
  }
  const full = preparePhoto(card);
  nearby.forEach(preparePhoto);
  const thumb = card.querySelector('img');
  const preview = new Image();
  preview.alt = thumb.alt;
  preview.src = thumb.complete && thumb.naturalWidth ? thumb.currentSrc || thumb.src
    : card.querySelector('button').style.backgroundImage.slice(4,-1).replace(/^["']|["']$/g,'');
  await preview.decode().catch(() => {});
  if (request !== photoRequest) return;
  if (!lb.open) {
    if (card.hidden || card.inert || document.querySelector('dialog[open]')) return;
    lb.showModal();
    scheduleRotation();
    lenis?.stop();
  }
  stage.replaceChildren(preview);
  $('.viewer-bar span').textContent = (galleryIndex+1) + ' / ' + count + ' · ' + thumb.alt;
  const next = await full;
  if (request !== photoRequest || !lb.open) return;
  if (!next) {
    preparedPhotos.delete(card);
    return;
  }
  stage.replaceChildren(next);
  if (!reduced.matches && !instant) {
    next.animate([{translate:direction*14+'px 0',opacity:.65},{translate:'0 0',opacity:1}],{duration:240,easing:'ease-out'});
  }
}
workCards.forEach(card => {
  const button = card.querySelector('button');
  button.addEventListener('click',() => {
    galleryItems = workCards.filter(item => !item.hidden && !item.inert);
    showPhoto(galleryItems.indexOf(card));
  });
});
const stepPhoto = (step,instant) => showPhoto(galleryIndex+step,step,instant);
swipe(stage,stepPhoto);
arrows(lb,stepPhoto);
$('.close').addEventListener('click',() => lb.close());
lb.addEventListener('click',e => { if (e.target === lb) lb.close(); });
lb.addEventListener('close',() => {
  scheduleRotation();
  ++photoRequest;
  preparedPhotos.clear();
  stage.replaceChildren();
  lenis?.start();
});
const reviews = $('.reviews');
const studio = $('.studio-gallery');
const studioFrames = $('.studio-frames');
const studioImages = $$('.studio-frames img');
// Each frame has a tiny preview of the same photograph behind the full image.
const studioReady = new WeakMap();
function prepareStudioImage(index) {
  const img = studioImages[(index+studioImages.length)%studioImages.length];
  if (studioReady.has(img)) return;
  img.loading = 'eager';
  const decoding = img.decode ? img.decode() : Promise.resolve();
  studioReady.set(img,decoding);
  decoding.then(() => img.classList.remove('decoding')).catch(() => {
    if (img.naturalWidth) img.classList.remove('decoding');
    else img.addEventListener('load',() => img.classList.remove('decoding'),{once:true});
  });
}
studioImages.forEach(img => {
  if (!img.complete || !img.naturalWidth) img.classList.add('decoding');
});
function warmStudio(index) {
  [index,index+1,index-1].forEach(prepareStudioImage);
}
prepareStudioImage(0);
if ('IntersectionObserver' in window) {
  const warmup = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    warmStudio(0);
    warmup.disconnect();
  },{rootMargin:'750px 0px'});
  warmup.observe(studio);
} else warmStudio(0);
let studioIndex = 0;
const twoDigits = value => String(value).padStart(2,'0');
function announceStudio(index) {
  warmStudio(index);
  studioIndex = index;
  $('.studio-controls small').textContent = twoDigits(index+1)+' / '+twoDigits(studioImages.length);
}
arrows(studio,(step,instant) => {
  const index = (studioIndex + step + studioImages.length) % studioImages.length;
  announceStudio(index);
  studioFrames.scrollTo({left:studioFrames.clientWidth*index,behavior:instant || reduced.matches ? 'instant' : 'smooth'});
});
let studioTimer;
studioFrames.addEventListener('scroll',() => {
  clearTimeout(studioTimer);
  studioTimer = setTimeout(() => announceStudio(Math.round(studioFrames.scrollLeft/studioFrames.clientWidth)),120);
},{passive:true});
const cards = $$('.reviews article');
function reviewStep(step,instant) {
  const stride = cards[1].offsetLeft - cards[0].offsetLeft;
  const end = reviews.scrollWidth - reviews.clientWidth;
  let left = (Math.round(reviews.scrollLeft/stride)+step)*stride;
  if (step > 0) left = reviews.scrollLeft >= end-2 ? 0 : Math.min(left,end);
  else if (left < -1) left = end;
  reviews.scrollTo({left,behavior:instant || reduced.matches ? 'instant':'smooth'});
}
arrows($('#reviews'),reviewStep);
if ('IntersectionObserver' in window && Element.prototype.animate) {
  cards.forEach(card => armEntrance(card,() => card.classList.add('review-pending'),reviews));
}
let reviewsInView = false;
function syncVisibleReviews() {
  if (!reviewsInView) return;
  const bounds = reviews.getBoundingClientRect();
  let first = -1;
  cards.forEach((card, index) => {
    const rect = card.getBoundingClientRect();
    const overlap = Math.min(rect.right,bounds.right) - Math.max(rect.left,bounds.left);
    if (overlap < rect.width * .14) return;
    if (first === -1) first = index;
    if (!card.classList.contains('review-pending')) return;
    card.classList.remove('review-pending');
    if (reduced.matches) return;
    card.animate(
      [{opacity:.5,transform:'translateY(10px)'},{opacity:1,transform:'none'}],
      {id:'review-entry',fill:'backwards',duration:560,easing:'cubic-bezier(.2,.7,.25,1)'}
    );
    card.querySelectorAll('.stars svg').forEach((star,i) => {
      star.getAnimations().forEach(animation => animation.cancel());
      star.animate([{opacity:.15,transform:'translateY(3px) scale(.85)'},{opacity:1,transform:'none'}],
        {id:'review-star',duration:420,delay:i*65,fill:'backwards',easing:'cubic-bezier(.2,.7,.25,1)'});
    });
  });
  const label = $('.review-nav .sr');
  const message = 'Отзыв '+(first+1)+' из '+cards.length;
  if (first >= 0 && label.textContent !== message) label.textContent = message;
}
if ('IntersectionObserver' in window) {
  const reviewObserver = new IntersectionObserver(([entry]) => {
    reviewsInView = entry.isIntersecting;
    syncVisibleReviews();
  },{threshold:.08});
  reviewObserver.observe(reviews);
} else {
  reviewsInView = true;
  syncVisibleReviews();
}
reviews.addEventListener('scroll',syncVisibleReviews,{passive:true});
window.addEventListener('resize',syncVisibleReviews);
const cursor = $('.cursor');
document.addEventListener('pointermove',event => {
  if (event.pointerType !== 'mouse' || reduced.matches) return;
  cursor.style.transform = 'translate3d('+event.clientX+'px,'+event.clientY+'px,0)';
  cursor.classList.add('on');
  cursor.classList.toggle('link',!!event.target.closest('a,button,label'));
});
document.addEventListener('mouseleave',() => cursor.classList.remove('on'));
window.addEventListener('blur',() => cursor.classList.remove('on'));
$$('.q').forEach(q => {
  q.addEventListener('click',() => {
    const open = q.getAttribute('aria-expanded') !== 'true';
    q.setAttribute('aria-expanded',String(open));
    q.nextElementSibling.inert = !open;
  });
});
function updatePage() {
  head.classList.toggle('solid',window.scrollY>24);
  if (!selected.size || window.innerWidth>860) {
    mini.hidden = true;
    return;
  }
  mini.hidden = $('#prices').getBoundingClientRect().top > head.offsetHeight + 40 ||
    $('#visit').getBoundingClientRect().top < innerHeight + 12;
}
window.addEventListener('scroll',updatePage,{passive:true});
window.addEventListener('resize',updatePage);
updatePage();

if ('IntersectionObserver' in window) {
  const mapIO = new IntersectionObserver(es => {
    if (es[0].isIntersecting) {mapIO.disconnect();setupMap();}
  },{rootMargin:'240px'});
  mapIO.observe($('#map'));
} else setupMap();
function setupMap() {
  if (!window.L) return;
  const coords = [62.043835,129.737422];
  const map = L.map('map', {
    scrollWheelZoom:false,
    dragging:!matchMedia('(pointer:coarse)').matches
  }).setView(coords,17);
  map.attributionControl.setPrefix(false);
  const tile = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
    maxZoom:19,
    attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  });
  // Keep the fallback usable until the street directly beneath the pin is ready.
  tile.on('tileload',({coords: key}) => {
    const center = map.project(coords,key.z).divideBy(tile.getTileSize().x).floor();
    if (key.x !== center.x || key.y !== center.y) return;
    $('#map-alt').hidden = true;
    $('#map').inert = false;
  });
  tile.addTo(map);
  const icon = L.divIcon({
    className:'',
    html:'<span class="pin-label">'+$('.brand').innerHTML+'</span>',
    iconSize:[90,40], iconAnchor:[45,48]
  });
  L.marker(coords,{icon,title:'Тайм'}).addTo(map).bindPopup('Тайм<br>Лермонтова, 24, первый этаж');
}

}
