'use strict';
const one = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const nav = one('#navigation');
const menuButton = one('[data-ares-menu]');
const viewer = one('#viewer');
const pricebook = one('#pricebook');

function showPanel(panel, from) {
  if (panel.open) return;
  stopScroll();
  panel.showModal();
  if (panel === nav) menuButton.setAttribute('aria-expanded', 'true');
  panel.scrollTop = 0;
  panel.returnFocus = from;
}

async function hidePanel(panel, hash) {
  if (!panel.open || panel.classList.contains('leaving')) return;
  panel.classList.add('leaving');
  if (!reduced.matches) await Promise.allSettled(panel.getAnimations().map(a => a.finished));
  panel.close();
  panel.classList.remove('leaving');
  if (panel === nav) menuButton.setAttribute('aria-expanded', 'false');
  if (!hash) panel.returnFocus.focus({preventScroll: true});
  else goToSection(hash);
}

menuButton.addEventListener('click', () => showPanel(nav, menuButton));
for (const panel of [nav, viewer, pricebook]) {
  one('[data-ares-close]', panel).addEventListener('click', () => hidePanel(panel));
  panel.addEventListener('cancel', event => {
    event.preventDefault();
    hidePanel(panel);
  });
  panel.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (link?.hash) event.preventDefault();
    if (link || event.target === panel || event.target.matches('.lightbox')) hidePanel(panel, link?.hash);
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
    if (!reduced.matches) {
      const caption = one('.position b, .photo-tools [aria-live]', root);
      caption.animate([{opacity:.55}, {opacity:1}], {duration:240, easing:'ease-out'});
    }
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

// Keep the current height on rapid reversals.
function toggleCourse(group, expand) {
  const start = group.getBoundingClientRect().height;
  group.getAnimations().forEach(a => a.cancel());
  group.classList.toggle('folding', !expand);
  group.open = true;
  one('.detail-copy', group).inert = !expand;
  const end = expand ? group.getBoundingClientRect().height :
    one('summary', group).getBoundingClientRect().height + parseFloat(getComputedStyle(group).borderBottomWidth);
  function finish() {
    group.open = expand;
    group.classList.remove('folding');
  }
  if (reduced.matches || Math.abs(end - start) < .5) return finish();
  const movement = group.animate([{height:start+'px'}, {height:end+'px'}], {
    duration:380, easing:'cubic-bezier(.33,.06,.2,1)', fill:'both'
  });
  movement.onfinish = () => {
    finish();
    movement.cancel();
  };
}

const chapters = all('.menu-chapter', pricebook);
const preview = one('.highlights');
const photos = all('.sample');
const openPrices = one('#show-prices');
const listBody = one('.menu-body', pricebook);
const search = one('#find-dish');
const result = one('.matches', pricebook);
const shelves = all('.options .menu-switch button');
const filters = all('.menu-switch button', pricebook);
let featured = 0;
let section = 0;

function press(buttons, index) {
  buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
}
function appear(element) {
  if (reduced.matches) return;
  element.getAnimations().forEach(a => a.cancel());
  element.animate([{opacity:.3, translate:'0 5px'}, {opacity:1, translate:'none'}],
    {duration:280, easing:'cubic-bezier(.22,.75,.2,1)'});
}
function feature(index) {
  featured = index;
  press(shelves, index);
  photos.forEach((photo, n) => {
    photo.classList.toggle('active', n === index);
    photo.setAttribute('aria-hidden', String(n !== index));
  });
  const selected = all('[data-pick]', chapters[index]).sort((a,b) => a.dataset.pick - b.dataset.pick);
  preview.replaceChildren(...selected.map(row => {
    const item = row.cloneNode(true);
    one('p', item)?.remove();
    item.removeAttribute('data-pick');
    return item;
  }));
}
feature(0);
shelves.forEach((button, i) => button.addEventListener('click', () => {
  if (i === featured) return;
  feature(i);
  appear(preview);
}));

function normalize(text) {
  return text.toLowerCase().replaceAll('ё','е').replace(/[^а-яa-z0-9]+/g, ' ').trim();
}
const categories = all('details', pricebook).map(group => {
  const heading = one('summary', group);
  heading.addEventListener('click', event => {
    event.preventDefault();
    toggleCourse(group, !group.open || group.classList.contains('folding'));
  });
  const rows = all('li', group).map(row => ({
    row, key:normalize([heading.textContent, one('div', row).firstChild.nodeValue, one('p', row)?.textContent].join(' '))
  }));
  return {group, rows};
});

function displayMenu() {
  const query = normalize(search.value);
  const words = query.split(' ');
  press(filters, query ? -1 : section);
  let matches = 0;
  for (const {group, rows} of categories) {
    group.getAnimations().forEach(a => a.cancel());
    group.classList.remove('folding');
    let count = 0;
    for (const {row, key} of rows) {
      row.hidden = !!query && !words.every(word => key.includes(word));
      if (!row.hidden) count++;
    }
    matches += count;
    group.hidden = !count;
    group.open = !!query && count > 0;
    one('.detail-copy', group).inert = !group.open;
  }
  chapters.forEach((chapter, i) => {
    chapter.hidden = query ? !one('details:not([hidden])', chapter) : section !== i;
  });
  result.textContent = !query ? '' : matches ? 'Найдено позиций — ' + matches : 'Ничего не нашли. Попробуйте другое название.';
  listBody.scrollTop = 0;
}
function selectSection(i) {
  section = i;
  search.value = '';
  displayMenu();
}
filters.forEach((button, i) => button.addEventListener('click', () => {
  if (!search.value && section === i) return;
  selectSection(i);
  appear(listBody);
}));
openPrices.addEventListener('click', () => {
  selectSection(featured);
  showPanel(pricebook, openPrices);
});
search.addEventListener('input', displayMenu);


// Draft for the table reservation. No remote calls until the visitor navigates.
const form = one('#booking');
const day = one('#day');
const time = one('#time');
const place = one('#place');
const guests = one('#guests');
const warning = one('#booking-warning');
const pickers = new Map();
const ruDate = new Intl.DateTimeFormat('ru-RU', {
  year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'UTC'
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
  // An early-morning visit belongs to the previous evening's shift.
  const shift = new Date(date + 'T00:00:00Z');
  if (timeSlot < '06:00') shift.setUTCDate(shift.getUTCDate() - 1);
  if (shift.getUTCDay() === 1) return false;
  return date > now.date || (date === now.date && timeSlot > now.time);
}
function refreshTimes() {
  const now = localNow();
  const slots = Array.from(time.options);
  day.min = slots.some(slot => available(slot.value, now.date, now)) ? now.date : nextDay(now.date);
  // Keep the calendar day independent of the visitor's time zone.
  if (!day.value || day.value < day.min) {
    day.value = day.min;
    if (now.time >= '23:30') time.value = '00:00';
  }
  for (const slot of slots) slot.disabled = !available(slot.value, day.value, now);
  if (!slots.some(slot => !slot.disabled && slot.selected)) {
    time.value = slots.find(slot => !slot.disabled)?.value || '';
  }
  pickers.forEach(picker => picker.sync());
  time.setCustomValidity('');
  warning.textContent = '';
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
    pickers.get(day).trigger.focus();
  }
});

function draft(date, hour, people, room) {
  return [
    'Здравствуйте! Хочу забронировать стол в Bunker.',
    'Дата и время: ' + date.split('-').reverse().join('.') + ', ' + hour + '.',
    'Гостей: ' + people + '. Зал: ' + room + '.',
    'Есть ли свободные места? Сколько стоит вход на эту дату? Если нужен депозит за стол, подскажите сумму.'
  ].join('\n');
}
// The browser encodes just the text of the message in the WhatsApp link.
form.addEventListener('formdata', event => {
  const data = event.formData;
  for (const key of Array.from(data.keys())) data.delete(key);
  data.set('text', draft(day.value, time.value, guests.value, place.value));
});

// Keep the native controls as the single source for validity and the WhatsApp draft.
let openPicker;
const isoDate = date => date.toISOString().slice(0, 10);
const monthTitle = new Intl.DateTimeFormat('ru-RU', {month:'long', year:'numeric', timeZone:'UTC'});
const dateLabel = new Intl.DateTimeFormat('ru-RU', {dateStyle:'full', timeZone:'UTC'});

function renderCalendar(picker, date) {
  const {popup, choose} = picker;
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth();
  const first = new Date(Date.UTC(y, m, 1));
  const last = new Date(Date.UTC(y, m + 1, 0));
  const offset = (first.getUTCDay() + 6) % 7;
  const weekday = ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
  const today = localNow().date;
  popup.innerHTML = `
    <div class="month">
      <button type="button" aria-label="Предыдущий месяц" data-month="-1">${one('.i-left').outerHTML}</button>
      <strong aria-live="polite">${monthTitle.format(first).replace(/\sг\.$/, '')}</strong>
      <button type="button" aria-label="Следующий месяц" data-month="1">${one('.i-right').outerHTML}</button>
    </div>
    <div class="days">${weekday.map(s => '<span>'+s+'</span>').join('')}</div>`;
  const grid = one('.days', popup);
  for (let d = 1; d <= last.getUTCDate(); d++) {
    const value = new Date(Date.UTC(y, m, d));
    const iso = isoDate(value);
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = d;
    button.dataset.day = iso;
    button.setAttribute('aria-label', dateLabel.format(value));
    button.setAttribute('aria-pressed', String(iso === day.value));
    if (iso === today) button.setAttribute('aria-current', 'date');
    if (d === 1) button.style.gridColumnStart = offset + 1;
    button.disabled = iso < day.min;
    button.tabIndex = iso === isoDate(date) ? 0 : -1;
    button.onclick = () => choose(iso);
    grid.append(button);
  }
  for (const button of all('[data-month]', popup)) {
    const step = Number(button.dataset.month);
    button.disabled = step < 0 && isoDate(first) <= day.min;
    button.onclick = () => {
      const target = new Date(Date.UTC(y, m + step, 1));
      renderCalendar(picker, target < new Date(day.min) ? new Date(day.min) : target);
      const next = one('[data-month="'+step+'"]', popup);
      (next.disabled ? one('[tabindex="0"]', popup) : next).focus({preventScroll:true});
      picker.position();
    };
  }
  if (!reduced.matches && popup.classList.contains('expanded')) {
    grid.animate([{opacity:.35}, {opacity:1}], {duration:230});
  }
}

function renderList({popup, control, choose}) {
  popup.replaceChildren();
  for (const option of control.options) {
    if (option.disabled) continue;
    const item = document.createElement('button');
    item.type = 'button';
    item.setAttribute('role', 'option');
    item.setAttribute('aria-selected', String(option.selected));
    item.tabIndex = option.selected ? 0 : -1;
    item.textContent = option.textContent;
    item.onclick = () => choose(option.value);
    popup.append(item);
  }
}

function makePicker(control) {
  const field = control.parentElement;
  const label = one('label', field);
  const isDate = control === day;
  const trigger = document.createElement('button');
  const popup = document.createElement('div');
  const value = document.createElement('span');
  value.id = control.id + '-value';
  trigger.type = 'button';
  trigger.id = control.id + '-trigger';
  trigger.className = 'picker-trigger';
  trigger.append(value);
  if (isDate) trigger.append(one('.i-date').cloneNode(true));
  popup.id = control.id + '-options';
  popup.className = isDate ? 'popup calendar' : 'popup choices';
  popup.setAttribute('role', isDate ? 'dialog' : 'listbox');
  popup.setAttribute('aria-labelledby', label.id);
  trigger.setAttribute('aria-labelledby', label.id+' '+value.id);
  trigger.setAttribute('aria-controls', popup.id);
  trigger.setAttribute('aria-haspopup', popup.getAttribute('role'));
  trigger.setAttribute('aria-expanded', 'false');
  trigger.setAttribute('aria-describedby', 'booking-warning');
  control.hidden = true;
  label.htmlFor = trigger.id;
  popup.hidden = true;
  field.append(trigger, popup);
  const picker = {trigger, popup, control, field, sync, choose, close, position};
  pickers.set(control, picker);

  function sync() {
    const text = isDate ? ruDate.format(control.valueAsDate) : control.selectedOptions[0]?.textContent;
    if (text === value.textContent) return;
    const changed = !!value.textContent;
    value.textContent = text;
    if (changed && !reduced.matches) value.animate([{opacity:.48}, {opacity:1}], {duration:210});
  }
  function choose(selected) {
    control.value = selected;
    control.dispatchEvent(new Event('change', {bubbles:true}));
    close(true);
  }
  function close(restore = false) {
    popup.classList.remove('expanded');
    popup.inert = true;
    trigger.setAttribute('aria-expanded', 'false');
    openPicker = null;
    Promise.allSettled(popup.getAnimations().map(a => a.finished)).then(() => {
      if (popup.inert) popup.hidden = true;
    });
    if (restore) trigger.focus({preventScroll:true});
  }
  function position() {
    const anchor = trigger.getBoundingClientRect();
    const top = inset - 6;
    const bottom = innerHeight - 10;
    const above = anchor.top - top - 8;
    const below = bottom - anchor.bottom - 8;
    popup.style.maxHeight = 'none';
    const height = Math.min(popup.scrollHeight + 2, isDate ? 400 : 254, bottom - top);
    const up = below < height && above > below;
    popup.classList.toggle('above', up);
    popup.style.maxHeight = height + 'px';
    const y = up ? anchor.top - height - 8 : anchor.bottom + 8;
    popup.style.top = Math.round(Math.max(top, Math.min(y, bottom - height)) - field.getBoundingClientRect().top) + 'px';
    const left = isDate && innerWidth <= 480 ? (innerWidth - popup.offsetWidth) / 2 :
      Math.max(10, Math.min(anchor.left, document.documentElement.clientWidth - popup.offsetWidth - 12));
    popup.style.left = Math.round(left - anchor.left) + 'px';
  }
  function show() {
    openPicker?.close();
    refreshTimes();
    popup.hidden = false;
    if (isDate) renderCalendar(picker, control.valueAsDate);
    else renderList(picker);
    openPicker = picker;
    position();
    trigger.setAttribute('aria-expanded','true');
    popup.inert = false;
    popup.classList.add('expanded');
    const selected = one('[tabindex="0"]', popup);
    selected?.focus({preventScroll:true});
    popup.scrollTop = selected && !isDate ? selected.offsetTop - popup.clientHeight/2 : 0;
  }
  control.addEventListener('change', sync);
  trigger.addEventListener('click', () => openPicker === picker ? close() : show());
  trigger.addEventListener('keydown', event => {
    if (['ArrowUp','ArrowDown'].includes(event.key)) {
      event.preventDefault();
      show();
    }
  });
  popup.addEventListener('keydown', event => {
    const key = event.key;
    if (key === 'Escape') {
      event.preventDefault();
      close(true);
      return;
    }
    const moves = {ArrowUp:isDate ? -7 : -1, ArrowDown:isDate ? 7 : 1, ArrowRight:1, ArrowLeft:-1};
    if (!(key in moves) && key !== 'Home' && key !== 'End') return;
    const items = all('button:not(:disabled, [data-month])', popup);
    const current = items.indexOf(event.target);
    if (current < 0) return;
    event.preventDefault();
    const index = key === 'Home' ? 0 : key === 'End' ? items.length - 1 : current + moves[key];
    let next = items[index];
    if (!next && isDate) {
      const date = new Date(event.target.dataset.day);
      date.setUTCDate(date.getUTCDate() + moves[key]);
      if (isoDate(date) < day.min) return;
      renderCalendar(picker, date);
      position();
      next = one('[tabindex="0"]', popup);
    }
    if (!next) return;
    event.target.tabIndex = -1;
    next.tabIndex = 0;
    next.focus({preventScroll:true});
    if (next.offsetTop < popup.scrollTop || next.offsetTop + next.offsetHeight > popup.scrollTop + popup.clientHeight) {
      popup.scrollTop = next.offsetTop - popup.clientHeight / 2;
    }
  });
  sync();
  popup.inert = true;
}
[day, time, place].forEach(makePicker);
for (const type of ['pointerdown', 'focusin']) {
  document.addEventListener(type, event => {
    if (openPicker && !openPicker.field.contains(event.target)) openPicker.close();
  });
}
addEventListener('resize', () => openPicker?.position());
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') openPicker?.close(true);
});
form.addEventListener('submit', () => openPicker?.close());

// Reviews use native horizontal scrolling and snap points, including for touch.
const track = one('.quotes');
const cards = all('figure', track);
const arrows = all('[data-move]');
const progress = one('.review-progress i');

function updateReviews() {
  const step = cards[1].offsetLeft - cards[0].offsetLeft;
  const count = Math.round(track.clientWidth / step);
  const index = Math.max(0, Math.min(cards.length - count, Math.round(track.scrollLeft / step)));
  const end = track.scrollWidth - track.clientWidth;
  arrows[0].disabled = track.scrollLeft < 2;
  arrows[1].disabled = track.scrollLeft >= end - 2;
  progress.style.width = (count / cards.length * 100) + '%';
  progress.style.transform = 'translateX(' + (100 * index / count) + '%)';
  const status = one('#review-status');
  const message = (count > 1 ? 'Отзывы с ' + (index+1) + ' по ' + (index+count) : 'Отзыв ' + (index+1)) + ' из ' + cards.length;
  if (status.textContent !== message) status.textContent = message;
}
function moveReviews(delta) {
  const step = cards[1].offsetLeft - cards[0].offsetLeft;
  track.scrollTo({left: (Math.round(track.scrollLeft / step) + delta) * step, behavior:reduced.matches ? 'instant' : 'smooth'});
}
arrows.forEach(button => button.onclick = () => moveReviews(Number(button.dataset.move)));
track.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  moveReviews(event.key === 'ArrowLeft' ? -1 : 1);
});
track.addEventListener('scroll', updateReviews, {passive:true});
addEventListener('resize', updateReviews);
updateReviews();

// Local OSM extract, projected at zoom 16. No tile requests or geolocation.
function showMap() {
  const point = [50.593473, 137.055029];
  const map = L.map('map', {
    minZoom:16, maxZoom:18, zoomSnap:.5, zoomDelta:.5,
    zoomControl:false, scrollWheelZoom:false, dragging:!L.Browser.touch,
    maxBoundsViscosity:1, zoomAnimation:!reduced.matches, fadeAnimation:!reduced.matches
  }).setView(point, 16);
  const center = map.project(point, 16);
  const bounds = L.latLngBounds(map.unproject(center.subtract([640,532]), 16),
    map.unproject(center.add([640,532]), 16));
  map.setMaxBounds(bounds);
  map.attributionControl.setPrefix(false);
  L.imageOverlay('img/lazo.svg', bounds, {
    alt:'Улица Лазо между Московским проспектом и проспектом Победы',
    attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>'
  }).addTo(map);
  L.control.zoom({position:'bottomright', zoomInTitle:'Приблизить', zoomOutTitle:'Отдалить'}).addTo(map);
  const icon = L.divIcon({
    html:'<a target="_blank" rel="noopener noreferrer" aria-label="Bunker, Лазо, 23 в 2ГИС" href="https://2gis.ru/firm/70000001080662349"><img width="32" height="32" src="favicon.svg" alt=""><span>Bunker<small>Лазо, 23</small></span></a>',
    iconAnchor:[63,65], iconSize:[126,54], className:'our-marker'
  });
  L.marker(point, {icon, keyboard:false,interactive:false}).addTo(map);
}
if (window.L) showMap();
