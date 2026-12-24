'use strict';
const one = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const nav = one('#navigation');
const menuButton = one('[data-ares-menu]');
const viewer = one('#viewer');

function reveal(element, distance = 12) {
  if (!reduced.matches && !document.activeElement?.matches(':focus-visible') && element.animate) {
    element.animate([
      { opacity: .4, transform: 'translateY(' + distance + 'px)' },
      { opacity: 1, transform: 'translateY(0)' }
    ], { duration: 260, easing: 'cubic-bezier(.23,1,.32,1)' });
  }
}

let returnPoint = 0;
let trigger;
function showPanel(panel, from) {
  if (panel.open) return;
  trigger = from;
  returnPoint = window.scrollY;
  document.body.style.setProperty('--locked', -returnPoint + 'px');
  panel.showModal();
  if (panel === nav) menuButton.setAttribute('aria-expanded', 'true');
  panel.scrollTop = 0;
  reveal(panel.firstElementChild, panel === nav ? -18 : 12);
}

function hidePanel(panel) {
  if (!panel.open) return;
  panel.close();
  if (panel === nav) menuButton.setAttribute('aria-expanded', 'false');
  document.body.style.removeProperty('--locked');
  window.scrollTo({ top: returnPoint, behavior: 'instant' });
  trigger?.focus({ preventScroll: true });
}

menuButton.addEventListener('click', () => showPanel(nav, menuButton));
for (const panel of [nav, viewer]) {
  one('[data-ares-close]', panel).addEventListener('click', () => hidePanel(panel));
  panel.addEventListener('cancel', event => {
    event.preventDefault();
    hidePanel(panel);
  });
  panel.addEventListener('click', event => {
    if (event.target.closest('a') || event.target === panel || event.target.matches('.lightbox')) hidePanel(panel);
  });
}

function carousel(root, items, update) {
  const surface = one('[data-swipe]', root);
  let index = 0;
  let start;
  function show(i) {
    index = (i + items.length) % items.length;
    items.forEach((item, n) => {
      item.classList.toggle('active', n === index);
      item.setAttribute('aria-hidden', String(n !== index));
    });
    update(index);
  }
  for (const button of all('[data-step]', root)) {
    button.addEventListener('click', () => show(index + Number(button.dataset.step)));
  }
  root.addEventListener('keydown', event => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    show(index + (event.key === 'ArrowRight' ? 1 : -1));
  });
  surface.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) {
      start = null;
      return;
    }
    start = { x: event.clientX, y: event.clientY, id: event.pointerId };
    surface.setPointerCapture(event.pointerId);
  });
  surface.addEventListener('pointercancel', () => { start = null; });
  surface.addEventListener('pointerup', event => {
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    start = null;
    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.4) show(index + (dx < 0 ? 1 : -1));
  });
  return show;
}

const display = one('.display');
const drinks = all('.drink', display);
carousel(display, drinks, index => {
  one('.position b', display).textContent = String(index + 1).padStart(2, '0');
  one('.meter i', display).style.transform = 'translateX(' + (index * 100) + '%)';
  one('#drink-status', display).textContent = (index + 1) + ' из ' + drinks.length + '. ' + drinks[index].alt;
});
const frames = all('.frame');
const shots = all('.shot');
const showPhoto = carousel(viewer, shots, index => {
  one('.shot-label').textContent = one('.caption', frames[index]).textContent;
  one('.photo-tools small').textContent = (index + 1) + ' / ' + shots.length;
});
frames.forEach((frame, index) => {
  frame.addEventListener('click', () => {
    shots.forEach(shot => { shot.loading = 'eager'; });
    showPhoto(index);
    showPanel(viewer, frame);
  });
});

const groups = all('.courses details');
const samples = all('.sample');
groups.forEach((group, index) => {
  group.addEventListener('toggle', () => {
    if (!group.open) return;
    groups.forEach((other, n) => {
      if (n !== index) other.open = false;
      samples[n].classList.toggle('active', n === index);
      samples[n].setAttribute('aria-hidden', String(n !== index));
    });
    reveal(one('.detail-copy', group), -5);
  });
});

// Draft for the table reservation. No remote calls until the visitor navigates.
const form = one('#booking');
const day = one('#day');
const time = one('#time');
const place = one('#place');
const guests = one('#guests');
const warning = one('#booking-warning');
const extra = one('#extra');
const dateDisplay = one('#date-display');
const ruDate = new Intl.DateTimeFormat('ru-RU', {
  year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'UTC'
});
let course = '';
for (const link of all('[data-choice]')) {
  link.addEventListener('click', () => {
    course = link.dataset.choice;
    extra.hidden = false;
    one('span', extra).textContent = 'Уточнить цены в разделе «' + course + '»';
  });
}
one('#remove').addEventListener('click', () => {
  course = '';
  extra.hidden = true;
  one('span', extra).textContent = '';
  place.focus({ preventScroll: true });
});

function localNow(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Vladivostok', hourCycle: 'h23', year: 'numeric',
    month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'
  }).formatToParts(now);
  const unit = type => parts.find(p => p.type === type).value;
  return { date: [unit('year'), unit('month'), unit('day')].join('-'),
    time: unit('hour') + ':' + unit('minute') };
}
function nextDay(iso) {
  const date = new Date(iso + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}
function available(timeSlot, date, now) {
  return date > now.date || (date === now.date && timeSlot > now.time);
}
function refreshTimes() {
  const now = localNow();
  day.min = now.time >= '23:30' ? nextDay(now.date) : now.date;
  // Keep the calendar day independent of the visitor's time zone.
  dateDisplay.textContent = day.valueAsDate ? ruDate.format(day.valueAsDate) : '';
  const slots = Array.from(time.options);
  for (const slot of slots) slot.disabled = !available(slot.value, day.value, now);
  if (!slots.some(slot => !slot.disabled && slot.selected)) {
    time.value = slots.find(slot => !slot.disabled)?.value || '';
  }
  time.setCustomValidity('');
  warning.textContent = '';
}
if (!day.value) {
  const now = localNow();
  day.value = now.time >= '23:30' ? nextDay(now.date) : now.date;
  if (now.time >= '23:30') time.value = '00:00';
}
refreshTimes();
day.addEventListener('input', refreshTimes);
day.addEventListener('change', refreshTimes);
time.addEventListener('change', () => {
  time.setCustomValidity('');
  warning.textContent = '';
});
form.addEventListener('submit', event => {
  if (!available(time.value, day.value, localNow())) {
    event.preventDefault();
    refreshTimes();
    warning.textContent = 'Это время уже прошло. Проверьте дату и выберите время ещё раз.';
    day.focus();
  }
});

function draft(date, hour, people, room, interest) {
  return [
    'Здравствуйте! Хочу забронировать стол в Bunker.',
    'Дата и время: ' + date.split('-').reverse().join('.') + ', ' + hour + '.',
    'Гостей: ' + people + '. Пожелание: ' + room + '.',
    'Есть ли свободные места? Сколько стоит вход на эту дату? Если нужен депозит за стол, подскажите сумму.',
    interest && 'Подскажите также, что есть в разделе «' + interest + '» и какие сейчас цены.'
  ].filter(Boolean).join('\n');
}
// The browser encodes just the text of the message in the WhatsApp link.
form.addEventListener('formdata', event => {
  const data = event.formData;
  for (const key of Array.from(data.keys())) data.delete(key);
  data.set('text', draft(day.value, time.value, guests.value, place.value, course));
});

// Load Leaflet and map tiles only after a visitor explicitly requests the map.
const loadMap = one('#load-map');
const mapBox = one('#map');
const cover = one('.map-cover');
const mapStatus = one('#map-feedback');
function leaflet() {
  if (window.L) return Promise.resolve();
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = 'js/leaflet.css';
  const js = document.createElement('script');
  js.src = 'js/leaflet.js';
  return Promise.all([css, js].map(file => new Promise((resolve, reject) => {
    file.onload = resolve;
    file.onerror = reject;
    document.head.append(file);
  })));
}
loadMap.addEventListener('click', async () => {
  loadMap.disabled = true;
  mapStatus.textContent = 'Открываем карту…';
  let map;
  let timer;
  let done = false;
  function fallback() {
    if (done) return;
    done = true;
    clearTimeout(timer);
    if (map) map.remove();
    mapBox.hidden = true;
    cover.hidden = false;
    loadMap.disabled = false;
    mapStatus.textContent = 'Карта недоступна. Откройте адрес в 2ГИС.';
    loadMap.focus({preventScroll:true});
  }
  try {
    await leaflet();
    const point = [50.593473, 137.055029];
    mapBox.hidden = false;
    map = L.map(mapBox, { scrollWheelZoom: false, dragging: !L.Browser.touch, attributionControl: true }).setView(point, 17);
    map.attributionControl.setPrefix(false);
    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
      minZoom: 13, maxZoom: 19
    });
    let rendered = 0;
    tiles.on('tileload', () => rendered++);
    tiles.once('load', () => {
      if (done) return;
      if (!rendered) { fallback(); return; }
      done = true;
      clearTimeout(timer);
      mapStatus.textContent = '';
      cover.hidden = true;
      mapBox.focus({preventScroll:true});
    });
    timer = setTimeout(fallback, 9000);
    tiles.addTo(map);
    const icon = L.divIcon({ html: '<img width="36" height="36" src="favicon.svg" alt="">',
      iconSize: [50,50], className: 'our-marker' });
    L.marker(point, {icon, title:'Bunker, Лазо, 23'}).addTo(map)
      .bindTooltip('Bunker · Лазо, 23',{permanent:true,direction:'top',offset:[0,-26]}).openTooltip();
  } catch { fallback(); }
});
