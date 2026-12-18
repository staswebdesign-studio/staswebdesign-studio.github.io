'use strict';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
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
  const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - $('.head').offsetHeight - offset);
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
const frames = $$('.photos > img');
const sceneInfo = [
  ['Стрижка и цвет', 'about'],
  ['Креативная', 'svc0-0'],
  ['До плеч', 'svc1-1'],
  ['Короткая', 'svc1-0']
];
let frameIndex = 0;
let reveal;
let latest = 0;
// Crop coordinates are shared between the cover photograph and its magnified area.
const loupe = $('.loupe');
const loupePhoto = $('.loupe img');
const zoomButton = $('.magnify');
const points = [null,[.55,.605],[.52,.775],[.58,.565]];
const stacked = matchMedia('(max-width:700px) and (orientation:portrait), (max-width:479px), (max-width:700px) and (min-height:611px)');
const photos = $('.photos');
function fitPhotos() { placeLens(); }
let lensOn = true;
let lensFrame;
function placeLens(clientX,clientY) {
  if (!frameIndex || !lensOn) return;
  const image = frames[frameIndex];
  const bounds = image.getBoundingClientRect();
  const width = image.clientWidth, height = image.clientHeight;
  const x0 = image.offsetLeft, y0 = image.offsetTop;
  const radius = loupe.offsetWidth / 2;
  const scale = Math.max(width/image.naturalWidth,height/image.naturalHeight);
  const w = image.naturalWidth*scale, h = image.naturalHeight*scale;
  const position = parseFloat(getComputedStyle(image).objectPosition.split(' ')[1])/100;
  const top = (height - h) * position;
  const left = (width - w)*.5;
  let x = left+w*points[frameIndex][0], y = top+h*points[frameIndex][1];
  if (clientX !== undefined) {
    x = clientX-bounds.left;
    y = clientY-bounds.top;
    if (x<0 || y<0 || x>width || y>height) return;
  }
  const cap = (n,a,b) => Math.max(a,Math.min(n,b));
  x = cap(x,radius + 8,width - radius - 8);
  y = cap(y,radius + 8,height - radius - 8);
  const mag = 1.8;
  loupe.style.transform = 'translate3d('+(x+x0-radius)+'px,'+(y+y0-radius)+'px,0)';
  loupePhoto.style.width = w*mag+'px';
  loupePhoto.style.height = h*mag+'px';
  loupePhoto.style.transform = 'translate3d('+(radius-(x-left)*mag)+'px,'+(radius-(y-top)*mag)+'px,0)';
}
function updateLens(instant) {
  zoomButton.hidden = !frameIndex;
  loupe.hidden = !frameIndex || !lensOn;
  zoomButton.setAttribute('aria-pressed',String(lensOn));
  if (loupe.hidden) return;
  loupePhoto.src = frames[frameIndex].src;
  placeLens();
  const inner = $('.loupe div');
  if (!reduced.matches && !instant && inner.animate) {
    inner.animate([{opacity:.3,transform:'scale(.92)'},{opacity:1,transform:'scale(1)'}],{duration:240,easing:'ease-out'});
  }
}
zoomButton.addEventListener('click',e => {
  lensOn = !lensOn;
  updateLens(e.detail===0);
});
function pointLens(e) {
  if (!frameIndex || !lensOn || e.target.closest('a,button') || reveal?.playState === 'running') return;
  const bounds = frames[frameIndex].getBoundingClientRect();
  if (e.clientX<bounds.left || e.clientY>bounds.bottom) return;
  cancelAnimationFrame(lensFrame);
  lensFrame=requestAnimationFrame(() => placeLens(e.clientX,e.clientY));
}
const campaignMotion = matchMedia('(hover:hover) and (pointer:fine)');
let motionFrame;
hero.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || reduced.matches) return;
  if (frameIndex) return pointLens(event);
  if (!campaignMotion.matches) return;
  cancelAnimationFrame(motionFrame);
  motionFrame = requestAnimationFrame(() => {
    const rect = hero.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - .5;
    const y = (event.clientY - rect.top) / rect.height - .5;
    hero.style.setProperty('--shift-x', (x * 12).toFixed(2) + 'px');
    hero.style.setProperty('--shift-y', (y * 9).toFixed(2) + 'px');
  });
});
hero.addEventListener('pointerleave', () => {
  cancelAnimationFrame(motionFrame);
  hero.style.removeProperty('--shift-x');
  hero.style.removeProperty('--shift-y');
});
hero.addEventListener('click',e => {
  if (!e.target.closest('a,button')) pointLens(e);
});
window.addEventListener('resize',fitPhotos);
if ('ResizeObserver' in window) {
  const sizing = new ResizeObserver(fitPhotos);
  sizing.observe(photos);
  sizing.observe($('.cover'));
}
fitPhotos();

function changeFrame(step, instant = false) {
  const id = ++latest;
  frameIndex = (frameIndex + step + frames.length) % frames.length;
  const next = frames[frameIndex];
  const swap = () => {
    if (id !== latest) return;
    reveal?.cancel();
    const before = $('.photos .current');
    frames.forEach(item => {
      item.classList.toggle('last', item === before && item !== next);
      item.classList.toggle('current', item === next);
      item.setAttribute('aria-hidden', String(item !== next));
    });
    hero.dataset.frame = frameIndex;
    $('.award').hidden = frameIndex !== 0;
    $('#number').textContent = '0' + (frameIndex + 1);
    $('.track i').style.transform = 'scaleX(' + ((frameIndex + 1) / frames.length) + ')';
    const detail = $('#detail');
    const [title, target] = sceneInfo[frameIndex];
    const price = frameIndex ? ' · ' + document.getElementById(target).querySelector('strong').textContent : '';
    detail.textContent = title + price;
    detail.href = '#' + target;
    detail.dataset.price = frameIndex ? target[3] : '';
    detail.setAttribute('aria-label', (frameIndex+1)+' из '+frames.length+'. '+title+price+(frameIndex ? '. Перейти к цене' : '. О салоне'));
    updateLens(instant);
    function clear() { before.classList.remove('last'); }
    if (reduced.matches || instant || !next.animate) return clear();
    const portrait = stacked.matches;
    const focus = portrait ? '54% 43%' : '56% 50%';
    reveal = next.animate([
      {clipPath:'ellipse(3% 8% at ' + focus + ')', transform:'scale(1.09)'},
      {clipPath:'ellipse(100% 128% at ' + focus + ')', transform:'scale(1)'}
    ], {duration:360, easing:'cubic-bezier(.25,.8,.24,1)'});
    reveal.onfinish = clear;
  };
  if (next.complete && next.naturalWidth) swap();
  else next.decode().then(swap).catch(() => {});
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
arrows(hero,changeFrame);
swipe(hero,changeFrame);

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
function renderList() {
  const term = neat(search.value);
  const tokens = term.split(/\s+/);
  $('#list').classList.toggle('searching',!!term);
  switchTab(categories,term ? -1 : category);
  groups.forEach((group,i) => {
    const words = group.querySelector('h3').textContent + (i<3 ? ' стрижка' : '');
    group.querySelectorAll('.row').forEach(row => {
      const label = neat(words+' '+row.textContent);
      row.hidden = !!term && !tokens.every(t => label.includes(t));
    });
    group.hidden = term ? !group.querySelector('.row:not([hidden])') : category !== i;
  });
  $('.empty').hidden = groups.some(g => !g.hidden);
  updatePage();
}
function selectCategory(i) {
  category = i;
  search.value = '';
  renderList();
}
function fadeInPanel(panel) {
  if (reduced.matches || !panel.animate) return;
  panel.animate([{opacity:.7,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:190,easing:'ease-out'});
}
categories.forEach((button,i) => button.addEventListener('click',() => {
  const changed = i !== category || Boolean(search.value);
  selectCategory(i);
  if (changed) fadeInPanel(groups[i]);
}));
search.addEventListener('input',renderList);
$('#reset').addEventListener('click',() => { selectCategory(category); search.focus(); });
function restoreCategory() {
  const group = location.hash.match(/^#svc(\d)-/);
  if (group) selectCategory(+group[1]);
}
renderList();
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
  booking.scrollTop = 0;
  lenis?.stop();
});
booking.addEventListener('close',() => {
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
function workCount(n) {
  if (n % 10 === 1 && n % 100 !== 11) return 'работу';
  if ([2,3,4].includes(n % 10) && ![12,13,14].includes(n % 100)) return 'работы';
  return 'работ';
}
function displayWorks(animate = false, keyboard = false) {
  cancelAnimationFrame(galleryFrame);
  const start = galleryWindow.getBoundingClientRect().height;
  const toggleTop = galleryToggle.getBoundingClientRect().top;
  const preserve = animate && !expandedWorks && toggleTop >= 0 && toggleTop < innerHeight;
  const limit = compactGallery.matches ? 4 : 8;
  const matches = workCards.filter(card => !activeWorkFilter || +card.dataset.kind === activeWorkFilter);
  const visible = expandedWorks ? matches : matches.slice(0,limit);
  const extra = matches.length - limit;
  galleryToggle.hidden = extra <= 0;
  galleryToggle.setAttribute('aria-expanded',String(expandedWorks));
  galleryToggle.querySelector('span').textContent = expandedWorks ? 'Свернуть' : 'Показать ещё '+extra+' '+workCount(extra);
  galleryToggle.querySelector('use').setAttribute('href',expandedWorks ? '#i-minus' : '#i-plus');
  galleryWindow.style.height = '';
  for (const card of workCards) {
    card.hidden = !visible.includes(card);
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
  displayWorks();
  fadeInPanel(galleryWindow);
}));
galleryToggle.addEventListener('click',event => {
  expandedWorks = !expandedWorks;
  displayWorks(true,event.detail === 0);
});
compactGallery.addEventListener('change',() => displayWorks());
displayWorks();
const lb = $('#lb');
const stage = $('.stage');
let galleryItems = [], galleryIndex = 0, photoRequest = 0;
function showPhoto(index, direction = 0, instant = false) {
  const request = ++photoRequest;
  galleryIndex = (index + galleryItems.length) % galleryItems.length;
  const img = galleryItems[galleryIndex].querySelector('img');
  const next = new Image();
  next.alt = img.alt;
  next.src = img.src;
  [-1,1].forEach(step => {
    const neighbor = (galleryIndex + step + galleryItems.length) % galleryItems.length;
    galleryItems[neighbor].querySelector('img').loading = 'eager';
  });
  const show = () => {
    if (request !== photoRequest || !lb.open) return;
    stage.replaceChildren(next);
    $('.viewer-bar span').textContent = (galleryIndex+1) + ' / ' + galleryItems.length + ' · ' + next.alt;
    if (!reduced.matches && !instant && direction) {
      next.animate([{transform:'translateX('+direction*18+'px)',opacity:.65},{transform:'none',opacity:1}],{duration:200,easing:'ease-out'});
    }
  };
  next.decode().then(show).catch(show);
}
$$('#gal figure').forEach(fig => {
  fig.querySelector('button').addEventListener('click',() => {
    galleryItems = workCards.filter(card => !card.hidden && !card.inert);
    lb.showModal();
    showPhoto(galleryItems.indexOf(fig));
    lenis?.stop();
  });
});
const stepPhoto = (step,instant) => showPhoto(galleryIndex+step,step,instant);
swipe(stage,stepPhoto);
arrows(lb,stepPhoto);
$('.close').addEventListener('click',() => lb.close());
lb.addEventListener('click',e => { if (e.target === lb) lb.close(); });
lb.addEventListener('close',() => {
  ++photoRequest;
  stage.replaceChildren();
  lenis?.start();
});
const reviews = $('.reviews');
const studio = $('.studio-gallery');
const studioFrames = $('.studio-frames');
const studioImages = $$('.studio-frames img');
let studioIndex = 0;
const twoDigits = value => String(value).padStart(2,'0');
function announceStudio(index) {
  studioIndex = index;
  $('.studio-controls small').textContent = twoDigits(index+1)+' / '+twoDigits(studioImages.length);
  $('.studio-controls span').textContent = studioImages[index].alt;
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
let reviewTimer;
function settleReviews() {
  const bounds = reviews.getBoundingClientRect();
  const visible = cards.filter(card => {
    const rect = card.getBoundingClientRect();
    return rect.right > bounds.left + 12 && rect.left < bounds.right - 12;
  });
  if (!visible.length) return;
  $('.review-nav .sr').textContent = 'Отзыв '+(cards.indexOf(visible[0])+1)+' из '+cards.length;
  if (reduced.matches) return;
  visible.forEach(card => card.querySelectorAll('.stars svg').forEach((star,index) => {
    star.getAnimations().forEach(animation => animation.cancel());
    star.animate([{opacity:.12,transform:'scale(.64)'},{opacity:1,transform:'scale(1)'}],
      {duration:270,delay:index*65,fill:'backwards',easing:'ease-out'});
  }));
}
reviews.addEventListener('scroll',() => {
  clearTimeout(reviewTimer);
  reviewTimer = setTimeout(settleReviews,110);
},{passive:true});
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
  const io = new IntersectionObserver(es => {
    es.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    });
  },{rootMargin:'0px 0px -5% 0px',threshold:.06});
  $$('section h2,.studio-gallery,.family-art,.review-links,.finish-social,.faq .item').forEach(el => {el.classList.add('rv');io.observe(el);});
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
