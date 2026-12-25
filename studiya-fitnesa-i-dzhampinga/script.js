(() => {
  'use strict';
  const one = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const instant = () => reduced.matches || root.classList.contains('keyboard');
  document.addEventListener('keydown', event => {
    if (['Tab', 'Enter', ' ', 'Escape', 'ArrowRight', 'ArrowLeft'].includes(event.key)) root.classList.add('keyboard');
  }, true);
  document.addEventListener('pointerdown', () => root.classList.remove('keyboard'), true);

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
  let gesture;
  slides.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) {gesture = null; return;}
    slides.setPointerCapture(e.pointerId);
    gesture = {x:e.clientX, y:e.clientY, id:e.pointerId, t:e.timeStamp};
  });
  slides.addEventListener('pointerup', e => {
    if (!gesture || e.pointerId !== gesture.id) return;
    const dx = e.clientX - gesture.x;
    const dy = e.clientY - gesture.y;
    const dt = Math.max(1, e.timeStamp - gesture.t);
    if (Math.abs(dx) > 1.36 * Math.abs(dy) && (Math.abs(dx) > 48 || (Math.abs(dx) > 23 && Math.abs(dx)/dt > .28))) {
      turn(dx < 0 ? 1 : -1);
    }
    gesture = null;
  });
  slides.addEventListener('lostpointercapture', () => { gesture = null; });
  slides.addEventListener('pointercancel', () => { gesture = null; });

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
    message.textContent = text;
    feedback.textContent = '';
    [tg, wa].forEach((a, i) => {a.href = destinations[i] + '?text=' + encodeURIComponent(text);});
  }
  function choose(id) {
    courses.forEach((course, i) => {course.open = i === +id;});
    field.value = id;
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
  routes.forEach(link => link.addEventListener('click', () => choose(link.dataset.route)));
  all('[data-pick]').forEach(link => link.addEventListener('click', () => choose(link.dataset.pick)));
  courses.forEach((course, i) => {
    one('summary', course).addEventListener('click', event => {
      event.preventDefault();
      if (course.open) { course.open = false; return; }
      choose(String(i));
      if (stacked.matches) {
        course.scrollIntoView({block:'start',behavior:instant() ? 'instant' : 'smooth'});
      }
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

  // OpenStreetMap is contacted only when the visitor asks for the map.
  const mapShow = one('#map-show');
  const panel = one('#map-panel');
  const note = one('#map-note');
  let map;
  function loadMap() {
    if (map) {map.invalidateSize(); return;}
    if (!window.L) {note.hidden = false; return;}
    const point = [43.093119,131.903033];
    map = L.map('map',{center:point, zoom:17, scrollWheelZoom:false, dragging:!L.Browser.mobile, tapHold:false, minZoom:12,maxZoom:19,
      zoomAnimation:!instant(), fadeAnimation:!instant(), markerZoomAnimation:!instant()});
    map.attributionControl.setPrefix(false);
    const layer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
      maxZoom:19, referrerPolicy:'origin',
      attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>'
    });
    let loaded = false;
    const timeout = setTimeout(() => { if (!loaded) note.hidden=false; }, 7000);
    layer.on('tileload', () => {loaded = true; note.hidden = true; clearTimeout(timeout);});
    layer.on('load', () => {note.hidden=loaded;});
    layer.addTo(map);
    const icon = L.divIcon({className:'studio-marker',html:'<img src="img/jump.svg" alt="">',iconSize:[46,46],iconAnchor:[0,46],popupAnchor:[21,-40]});
    L.marker(point,{icon,title:'Life Balance, Калинина, 275в'}).addTo(map)
      .bindPopup('<strong>Life Balance</strong><br>Калинина, 275в, 6 этаж',{autoPan:false}).openPopup();
  }
  mapShow.addEventListener('click', () => {
    const show = panel.hidden;
    panel.hidden = !show;
    one('#entry').hidden = show;
    one('span',mapShow).textContent = show ? 'Фото входа' : 'На карте';
    mapShow.setAttribute('aria-expanded', String(show));
    if (!show) return;
    loadMap();
    if (matchMedia('(max-width:980px)').matches) mapShow.scrollIntoView({block:'start'});
  });
})();
