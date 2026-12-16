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
const frames = $$('.photos img');
const sceneInfo = [
  ['В салоне «Тайм»', 'about'],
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
const place = $('.place');
// Let the address mark the lower edge of the visible photograph on short phones.
function fitPhotos() {
  if (stacked.matches) {
    const edge = place.getBoundingClientRect().top - hero.getBoundingClientRect().top;
    photos.style.setProperty('--edge', edge + 'px');
  }
  placeLens();
}
let lensOn = true;
let lensFrame;
function placeLens(clientX,clientY) {
  if (!frameIndex || !lensOn) return;
  const image = frames[frameIndex];
  const bounds = image.getBoundingClientRect();
  const parent = hero.getBoundingClientRect();
  const width = image.clientWidth, height = image.clientHeight;
  const x0 = image.offsetLeft, y0 = image.offsetTop;
  const radius = loupe.offsetWidth / 2;
  const scale = Math.max(width/image.naturalWidth,height/image.naturalHeight);
  const w = image.naturalWidth*scale, h = image.naturalHeight*scale;
  const mobile = stacked.matches;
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
  x = cap(x, mobile ? radius+10 : Math.max(radius+10,width*.29),width-radius-10);
  const limit = (mobile ? place : $('.scenes')).getBoundingClientRect().top - parent.top;
  y = cap(y, head.offsetHeight+radius+8, Math.min(height,limit)-radius-10);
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
  if (e.clientX<bounds.left || e.clientY>bounds.bottom || (stacked.matches && e.clientY>place.getBoundingClientRect().top)) return;
  cancelAnimationFrame(lensFrame);
  lensFrame=requestAnimationFrame(() => placeLens(e.clientX,e.clientY));
}
hero.addEventListener('pointermove',e => {
  if (e.pointerType==='mouse' && !reduced.matches) pointLens(e);
});
hero.addEventListener('click',e => {
  if (!e.target.closest('a,button')) pointLens(e);
});
window.addEventListener('resize',fitPhotos);
if ('ResizeObserver' in window) {
  const sizing = new ResizeObserver(fitPhotos);
  sizing.observe($('.intro'));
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
categories.forEach((b,i) => b.addEventListener('click',() => selectCategory(i)));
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
function changeItem(id,delta) {
  const count = (selected.get(id) || 0)+delta;
  if (count>0) selected.set(id,count);
  else selected.delete(id);
  const item = service.get(id);
  const add = item.row.querySelector('.add');
  add.classList.toggle('added',count>0);
  add.dataset.count = count;
  add.setAttribute('aria-label','Добавить в визит, '+item.name+'. Выбрано '+count);
  let line = document.getElementById('chosen-'+id);
  if (!count) {
    const focus = line?.nextElementSibling || line?.previousElementSibling;
    line?.remove();
    (focus?.querySelector('button') || $('#send')).focus({preventScroll:true});
  } else {
    if (!line) {
      line = document.createElement('div');
      line.id = 'chosen-'+id;
      line.className = 'line';
      line.innerHTML = '<p></p><div><span><button class="round"><svg class="icon" aria-hidden="true"><use href="#i-minus"/></svg></button><b></b><button class="round"><svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg></button></span><strong></strong></div>';
      line.querySelector('p').textContent = item.category + ' · ' + item.name;
      line.querySelectorAll('button').forEach((btn,idx) => {
        btn.setAttribute('aria-label',(idx ? 'Добавить, ' : 'Убрать, ')+item.name);
        btn.addEventListener('click',() => changeItem(id,idx ? 1 : -1));
      });
      basket.append(line);
    }
    line.querySelector('b').textContent = count;
    line.querySelector('strong').textContent = totalFor([[id,count]],service).sum;
  }
  const {sum, url} = totalFor(selected,service);
  $('#hint').hidden = !!selected.size;
  $('.booking-note').textContent = selected.size
    ? 'В YClients выберите Лермонтова, 24 и укажите услуги заново. В WhatsApp список и сумма появятся в сообщении.'
    : 'В YClients выберите филиал на Лермонтова, 24 и нужные услуги.';
  $('output').textContent = sum;
  $('#send').href = selected.size ? url : defaultWA;
  $('.mini span').textContent = sum;
  updatePage();
}
rows.forEach(row => row.querySelector('.add').addEventListener('click',() => changeItem(row.id,1)));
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
filters.forEach((button,i) => button.addEventListener('click',() => {
  switchTab(filters,i);
  $$('#gal figure').forEach(fig => fig.hidden = !!i && +fig.dataset.kind !== i);
}));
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
    galleryItems = $$('#gal figure:not([hidden])');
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
const cards = $$('.reviews article');
function reviewStep(step,instant) {
  const stride = cards[1].offsetLeft - cards[0].offsetLeft;
  const end = reviews.scrollWidth - reviews.clientWidth;
  let left = (Math.round(reviews.scrollLeft/stride)+step)*stride;
  if (left < -1) left = end;
  if (left > end+2) left = 0;
  reviews.scrollTo({left,behavior:instant || reduced.matches ? 'instant':'smooth'});
}
arrows($('#reviews'),reviewStep);
reviews.addEventListener('scrollend',() => {
  const first = Math.round(reviews.scrollLeft/(cards[1].offsetLeft-cards[0].offsetLeft))+1;
  $('.review-nav .sr').textContent = 'Отзыв '+first+' из '+cards.length;
});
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
  $$('section h2').forEach(el => {el.classList.add('rv');io.observe(el);});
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
