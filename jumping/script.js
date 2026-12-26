(() => {
  'use strict';
  const one = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const instant = () => reduced.matches;
  function refresh(el) {
    if (!instant()) el.animate([{opacity:.25, translate:'0 9px'}, {opacity:1, translate:'0'}], {duration:340, easing:'ease-out'});
  }

  const mast = one('#mast');
  const paintMast = () => mast.classList.toggle('scrolled', window.scrollY > 15);
  window.addEventListener('scroll', paintMast, {passive:true});
  paintMast();

  const menu = one('#mobile-menu');
  const toggle = one('[data-ares-menu]');
  const close = one('[data-ares-close]');
  toggle.addEventListener('click', () => {
    menu.showModal();
    menu.scrollTop = 0;
    toggle.setAttribute('aria-expanded', 'true');
  });
  function hideMenu(focus = true) {
    if (!menu.open) return;
    menu.close();
    toggle.setAttribute('aria-expanded', 'false');
    if (focus) toggle.focus({preventScroll:true});
  }
  close.addEventListener('click', () => hideMenu());
  menu.addEventListener('cancel', e => { e.preventDefault(); hideMenu(); });
  menu.addEventListener('click', e => {
    if (e.target.closest('a')) hideMenu(false);
  });

  const slides = one('.slides');
  const frames = all('.shot', slides);
  const progress = one('.progress');
  let frame = 0;
  function turn(step) {
    frames[frame].classList.remove('current');
    frames[frame].setAttribute('aria-hidden', 'true');
    frame = (frame + step + frames.length) % frames.length;
    frames[frame].classList.add('current');
    frames[frame].setAttribute('aria-hidden', 'false');
    one('#caption').textContent = frames[frame].dataset.caption;
    refresh(one('#caption'));
    one('#counter').textContent = String(frame + 1).padStart(2, '0');
    progress.style.setProperty('--fraction', (frame + 1) / frames.length);
  }
  one('#next').addEventListener('click', () => turn(1));
  one('#prev').addEventListener('click', () => turn(-1));
  one('.slide-bar').addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      turn(e.key === 'ArrowRight' ? 1 : -1);
    }
  });
  function swipe(element, move) {
    let start;
    element.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button !== 0) {start = null; return;}
      element.setPointerCapture(e.pointerId);
      start = {x:e.clientX, y:e.clientY, id:e.pointerId, t:e.timeStamp};
    });
    element.addEventListener('pointerup', e => {
      if (!start || e.pointerId !== start.id) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      const dt = Math.max(1, e.timeStamp - start.t);
      if (Math.abs(dx) > 1.36 * Math.abs(dy) && (Math.abs(dx) > 48 || (Math.abs(dx) > 23 && Math.abs(dx)/dt > .28))) {
        move(dx < 0 ? 1 : -1);
      }
      start = null;
    });
    element.addEventListener('lostpointercapture', () => { start = null; });
  }
  swipe(slides, turn);

  const courses = all('.course');
  const field = one('#direction');
  const week = all('[data-day]');
  const periods = all('input[name="time"]');
  const message = one('#message');
  const feedback = one('.copy-status');
  const tg = one('#chat-tg');
  const wa = one('#chat-wa');
  const destinations = [tg,wa].map(a => a.href.split('?')[0]);
  const prompt = [
    'Хочу записаться на первое занятие по джампингу.',
    'Хочу записаться на первое занятие по аэробике.',
    'Хочу записаться на первое занятие танцами.',
    'Хочу записать ребёнка на фитнес. Какие есть возрастные группы?',
    'Хочу записаться на персональную тренировку.'
  ];
  function compose(index, days, time) {
    const byDay = {Пн:'понедельник', Вт:'вторник', Ср:'среду', Чт:'четверг', Пт:'пятницу'};
    const words = days.map(day => byDay[day]);
    let chosen = '';
    if (words.length === 5) chosen = 'в любой будний день';
    else if (words.length) {
      const last = words.pop();
      chosen = (days[0] === 'Вт' ? 'во ' : 'в ') + (words.length ? words.join(', ') + ' или ' : '') + last;
    }
    const when = ['', 'утром', 'днём', 'вечером'][time];
    const preference = [chosen, when].filter(Boolean).join(' ');
    const extra = preference ? ' Мне удобно ' + preference + '.' : '';
    return 'Здравствуйте! ' + prompt[index] + extra + ' Подскажите, пожалуйста, ближайшее время и стоимость.';
  }
  function updateMessage() {
    const days = week.filter(day => day.getAttribute('aria-pressed') === 'true').map(day => day.dataset.day);
    const text = compose(+field.value, days, +periods.find(r => r.checked).value);
    if (message.textContent !== text) {
      message.textContent = text;
      refresh(message);
    }
    feedback.textContent = '';
    [tg, wa].forEach((a, i) => {a.href = destinations[i] + '?text=' + encodeURIComponent(text);});
  }
  // Keep the native field as the single source for the choice and message.
  const box = one('.select-box');
  const label = one('#direction-label');
  const picker = document.createElement('button');
  picker.id = 'selected-direction';
  picker.type = 'button';
  picker.setAttribute('role', 'combobox');
  picker.setAttribute('aria-labelledby', 'direction-label selected-direction');
  picker.setAttribute('aria-controls', 'directions');
  picker.setAttribute('aria-expanded', 'false');
  const list = document.createElement('div');
  list.id = 'directions';
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-labelledby', label.id);
  list.inert = true;
  const options = Array.from(field.options, (option, index) => {
    const item = document.createElement('div');
    item.id = 'choice-' + index;
    item.textContent = option.text;
    item.setAttribute('role', 'option');
    // Keep focus on the combobox until click, including after an anchor jump.
    item.addEventListener('mousedown', e => e.preventDefault());
    item.addEventListener('click', () => commit(index));
    list.append(item);
    return item;
  });
  field.hidden = true;
  label.htmlFor = picker.id;
  field.after(picker);
  box.append(list);
  let active;
  function syncSelection() {
    const name = field.selectedOptions[0].text;
    if (picker.textContent !== name) {
      picker.textContent = name;
      refresh(picker);
    }
    options.forEach((el, i) => el.setAttribute('aria-selected', String(i === field.selectedIndex)));
  }
  function highlight(index) {
    active = Math.max(0, Math.min(options.length - 1, index));
    options.forEach((el, i) => el.classList.toggle('highlight', active === i));
    picker.setAttribute('aria-activedescendant', options[active].id);
    const item = options[active];
    if (item.offsetTop < list.scrollTop) list.scrollTop = item.offsetTop;
    if (item.offsetTop + item.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = item.offsetTop + item.offsetHeight - list.clientHeight;
    }
  }
  function showList(open) {
    picker.setAttribute('aria-expanded', String(open));
    list.inert = !open;
    if (open) {
      const rect = picker.getBoundingClientRect();
      const above = rect.top - mast.offsetHeight;
      const below = innerHeight - rect.bottom;
      const flip = below < 282 && above > below;
      list.classList.toggle('above', flip);
      list.style.maxHeight = Math.max(104, (flip ? above : below) - 20) + 'px';
      highlight(field.selectedIndex);
    } else {
      picker.removeAttribute('aria-activedescendant');
    }
  }
  function commit(index) {
    showList(false);
    choose(String(index));
    picker.focus({preventScroll:true});
  }
  syncSelection();
  picker.addEventListener('click', () => showList(list.inert));
  picker.addEventListener('keydown', event => {
    const {key} = event;
    if (key === 'Tab' || key === 'Escape') {showList(false); return;}
    if (key === 'Enter' || key === ' ') {
      if (list.inert) return;
      event.preventDefault();
      commit(active);
      return;
    }
    if (!['Home','End','ArrowDown','ArrowUp'].includes(key)) return;
    event.preventDefault();
    if (list.inert) showList(true);
    else if (key.startsWith('Arrow')) highlight(active + (key === 'ArrowDown' ? 1 : -1));
    if (key === 'Home' || key === 'End') highlight(key === 'Home' ? 0 : options.length - 1);
  });
  document.addEventListener('pointerdown', e => {
    if (!list.inert && !box.contains(e.target)) showList(false);
  });
  document.addEventListener('focusin', e => {
    if (!list.inert && !box.contains(e.target)) showList(false);
  });
  window.addEventListener('resize', () => { if (!list.inert) showList(false); });

  function choose(id) {
    courses.forEach((course, i) => {course.open = i === +id;});
    field.value = id;
    syncSelection();
    updateMessage();
  }
  // On narrow screens the selected photo opens underneath its own heading.
  const stacked = matchMedia('(max-width:760px)');
  const routes = all('[data-route]');
  function setTargets() {
    routes.forEach(link => {
      link.hash = stacked.matches ? courses[link.dataset.route].id : 'classes';
    });
  }
  setTargets();
  stacked.addEventListener('change', setTargets);
  function alignCourse(course) {
    // The items above may still be closing. Measure the final stack of headers.
    const first = courses[0].getBoundingClientRect().top;
    const previous = courses.slice(0, +course.dataset.id);
    const headers = previous.reduce((sum, item) => {
      const style = getComputedStyle(item);
      return sum + one('summary',item).getBoundingClientRect().height +
        parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
    }, 0);
    const y = scrollY + first + headers - mast.offsetHeight - 8;
    window.scrollTo({top:y, behavior:instant() ? 'instant' : 'smooth'});
  }
  routes.forEach(link => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    choose(link.dataset.route);
    if (stacked.matches) {
      event.preventDefault();
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      const course = courses[link.dataset.route];
      one('summary', course).focus({preventScroll:true});
      alignCourse(course);
    }
  }));
  all('[data-pick]').forEach(link => link.addEventListener('click', () => choose(link.dataset.pick)));
  courses.forEach((course, i) => {
    one('summary', course).addEventListener('click', event => {
      event.preventDefault();
      if (course.open) { course.open = false; return; }
      choose(String(i));
      if (stacked.matches) alignCourse(course);
    });
  });
  field.addEventListener('change', () => choose(field.value));
  week.forEach(day => day.addEventListener('click', () => {
    day.setAttribute('aria-pressed', String(day.getAttribute('aria-pressed') !== 'true'));
    updateMessage();
  }));
  periods.forEach(radio => radio.addEventListener('change', updateMessage));
  one('.reset').addEventListener('click', () => {
    week.forEach(day => day.setAttribute('aria-pressed','false'));
    periods[0].checked = true;
    choose('0');
  });
  one('.copy').addEventListener('click', async () => {
    const text = message.textContent;
    try {
      await navigator.clipboard.writeText(text);
      if (text === message.textContent) feedback.textContent = 'Сообщение скопировано';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(message);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      feedback.textContent = 'Выделенный текст можно скопировать';
    }
  });
  function openLinkedCourse() {
    const course = courses.find(item => '#' + item.id === location.hash);
    if (course) choose(course.dataset.id);
  }
  openLinkedCourse();
  window.addEventListener('hashchange', openLinkedCourse);
  window.addEventListener('pageshow', event => {
    if (!event.persisted) choose(field.value);
  });
  updateMessage();

  // Desktop shows one more row at a time. Phones retain native swipe and snap.
  const album = one('.album');
  const photos = all('.photo', album);
  const albumButtons = all('.gallery-controls button');
  const bar = one('.album-progress');
  const more = one('.gallery-more');
  const moreLabel = one('span', more);
  const rowSize = 4;
  let shown = rowSize;

  function updateRail() {
    if (!stacked.matches) return;
    const max = album.scrollWidth - album.clientWidth;
    const fraction = album.clientWidth / album.scrollWidth;
    bar.style.setProperty('--size', fraction * 100 + '%');
    bar.style.setProperty('--offset', album.scrollLeft / album.clientWidth * 100 + '%');
    albumButtons[0].disabled = album.scrollLeft <= 1;
    albumButtons[1].disabled = album.scrollLeft >= max - 1;
  }

  function renderAlbum() {
    const compact = stacked.matches;
    const done = shown === photos.length;
    photos.forEach((photo, i) => {photo.hidden = !compact && i >= shown;});
    more.hidden = compact || photos.length <= rowSize;
    moreLabel.textContent = done ? 'Свернуть' : 'Показать ещё';
    more.classList.toggle('collapse', done);
    more.setAttribute('aria-expanded', String(shown > rowSize));
    updateRail();
  }

  let collapsing = false;
  function foldAlbum() {
    collapsing = false;
    shown = rowSize;
    renderAlbum();
  }
  more.addEventListener('click', event => {
    if (collapsing) return;
    if (shown === photos.length) {
      // Keep the rows in place during the return trip to avoid a jump to the form.
      const gallery = one('#gallery');
      if (!instant() && gallery.getBoundingClientRect().top < 0) {
        collapsing = true;
        const fallback = setTimeout(finish, 1100);
        function finish() {
          clearTimeout(fallback);
          document.removeEventListener('scrollend', finish);
          foldAlbum();
        }
        document.addEventListener('scrollend', finish);
        gallery.scrollIntoView({behavior:'smooth'});
      } else {
        foldAlbum();
        gallery.scrollIntoView({behavior:'instant'});
      }
    } else {
      const start = shown;
      shown = Math.min(shown + rowSize, photos.length);
      renderAlbum();
      const row = photos.slice(start, shown);
      if (!instant()) {
        row.forEach((el,i) => el.animate([
          {opacity:0, transform:'translateY(44px) scale(.96)'},
          {opacity:1, transform:'translateY(0) scale(1)'}
        ], {duration:620,delay:i*70,easing:'cubic-bezier(.2,.8,.25,1)',fill:'backwards'}));
      }
      if (!event.detail) row[0].focus({preventScroll:true});
      if (more.getBoundingClientRect().bottom > innerHeight - 16) {
        more.scrollIntoView({block:'end',behavior:instant() ? 'instant' : 'smooth'});
      }
    }
  });
  renderAlbum();
  stacked.addEventListener('change',renderAlbum);
  album.addEventListener('scroll', updateRail, {passive:true});
  new ResizeObserver(updateRail).observe(album);
  albumButtons.forEach(button => button.addEventListener('click', () => {
    const step = album.children[1].offsetLeft - album.children[0].offsetLeft;
    const count = Math.max(1, Math.round(album.clientWidth / step));
    album.scrollBy({left:Number(button.dataset.step) * step * count, behavior:instant() ? 'instant' : 'smooth'});
  }));

  const viewer = one('#viewer');
  const stage = one('.viewer-frame');
  let group, index, opener;
  function displayPhoto(step) {
    index = (index + step + group.length) % group.length;
    const link = group[index];
    const photo = new Image();
    photo.alt = one('img',link).alt;
    photo.src = link.href;
    photo.draggable = false;
    const previous = stage.lastElementChild;
    stage.replaceChildren(photo);
    if (step && previous && !instant()) {
      stage.prepend(previous);
      const timing = {duration:420, easing:'cubic-bezier(.22,.8,.3,1)'};
      previous.animate([{opacity:1},{opacity:0,transform:'translateX(' + -step*7 + '%)'}],timing)
        .onfinish = () => previous.remove();
      photo.animate([{opacity:0,transform:'translateX(' + step*7 + '%)'},{opacity:1,transform:'none'}],timing);
    }
    one('.position', viewer).textContent = (index + 1) + ' / ' + group.length;
    one('.description', viewer).textContent = link.dataset.label;
    refresh(one('[role="status"]', viewer));
    for (const delta of [-1,1]) {
      one('img', group[(index + delta + group.length) % group.length]).loading = 'eager';
    }
  }
  all('.photo').forEach(link => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    opener = link;
    group = all('.photo', link.parentElement);
    index = group.indexOf(link);
    displayPhoto(0);
    viewer.showModal();
  }));
  viewer.addEventListener('click', e => {
    const button = e.target.closest('[data-step]');
    if (button) displayPhoto(+button.dataset.step);
    if (e.target === viewer || e.target.closest('.dismiss')) viewer.close();
  });
  viewer.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      displayPhoto(e.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  viewer.addEventListener('close', () => opener.focus({preventScroll:true}));
  swipe(stage,displayPhoto);

  // A local OSM drawing spans 1720 × 1260 Web Mercator pixels at zoom 17.
  // Keep the CSS map and address available even if Leaflet doesn't start.
  if (!window.L) return;
  const point = L.latLng(43.093119,131.903033);
  const compactMap = () => one('#map').clientWidth < 390;
  const streetCenter = () => compactMap() ? L.latLng(43.093119,131.90339) : point;
  const map = L.map('map', {
    center:streetCenter(), zoom:17, minZoom:16.5, maxZoom:18.5, zoomSnap:.5, zoomDelta:.5,
    attributionControl:false, scrollWheelZoom:false, dragging:!L.Browser.mobile,
    tapHold:false, zoomAnimation:!instant(), fadeAnimation:!instant(),
    markerZoomAnimation:!instant(), maxBoundsViscosity:1, zoomControl:false
  });
  const center = map.project(point,17);
  const bounds = L.latLngBounds(map.unproject(center.subtract([860,630]),17),
                                map.unproject(center.add([860,630]),17));
  map.setMaxBounds(bounds);
  L.imageOverlay('img/kalinina.svg', bounds).addTo(map);
  L.control.zoom({position:'topright',zoomInTitle:'Приблизить',zoomOutTitle:'Отдалить'}).addTo(map);
  const icon = L.divIcon({
    className:'studio-marker', iconSize:[50,50], iconAnchor:[25,55],
    html:'<img src="img/jump.svg" alt=""><span>Life Balance</span>'
  });
  const marker = L.marker(point, {icon, title:'Life Balance, Калинина, 275в',keyboard:false,interactive:false}).addTo(map);
  marker.getElement().setAttribute('aria-hidden','true');
  const reset = L.control({position:'topright'});
  reset.onAdd = () => {
    const button = L.DomUtil.create('button', 'circle center-map');
    button.type = 'button';
    button.setAttribute('aria-label', 'Вернуться к студии');
    button.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#pin"/></svg>';
    L.DomEvent.disableClickPropagation(button);
    button.addEventListener('click', () => map.setView(streetCenter(),17,{animate:!instant()}));
    return button;
  };
  reset.addTo(map);
  new ResizeObserver(() => {
    map.invalidateSize();
    map.setView(streetCenter(),map.getZoom(),{animate:false});
  }).observe(one('#map'));
})();
