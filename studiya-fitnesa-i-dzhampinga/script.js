'use strict';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mobileLayout = matchMedia('(max-width: 1000px)');
const stackedClasses = matchMedia('(max-width: 760px), (max-width: 1000px) and (orientation: portrait)');
const pageScroll = $('.page-scroll');
const waLink = (text) => 'https://wa.me/79242453160?text=' + encodeURIComponent(text);
const rub = (value) => Math.round(value).toLocaleString('ru-RU') + ' ₽';
let lenis;
let frame;

document.addEventListener('keydown', () => document.documentElement.classList.add('keyboard'));
document.addEventListener('pointerdown', () => document.documentElement.classList.remove('keyboard'));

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
  top = Math.max(0, top - $('.head').offsetHeight);
  if (lenis) lenis.scrollTo(top, { duration: .7, immediate: instant, force: true });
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

function setupMarkets() {
  const buttons = $$('[data-market]');
  const goals = $$('[data-goal]');
  function choose(index) {
    buttons.forEach((button, i) => {
      const active = i === index;
      button.closest('article').classList.toggle('active', active);
      button.setAttribute('aria-expanded', String(active));
      document.getElementById(button.getAttribute('aria-controls')).inert = !active;
      goals[i].setAttribute('aria-pressed', String(active));
    });
    $('#fit-choice').dataset.choice = index;
    training[index].checked = true;
    draft();
  }
  buttons.forEach((button, index) => {
    button.addEventListener('click', (event) => {
      if (button.getAttribute('aria-expanded') === 'true') return;
      choose(index);
      if (stackedClasses.matches) {
        const top = $('.market-index').getBoundingClientRect().top - $('.head').offsetHeight;
        if (top < 0) {
          const offset = buttons.slice(0,index).reduce((n,b) => n + b.offsetHeight + 1, 0);
          window.scrollTo({top:scrollY + top + offset,
            behavior: reduced.matches || !event.detail ? 'instant' : 'smooth'});
        }
      }
    });
    goals[index].addEventListener('click', () => {
      choose(index);
      if (stackedClasses.matches) scrollToSection($('.market-index'));
    });
  });
}

function setupMap() {
  const error = $('.map-error');
  if (!window.L) {
    error.hidden = false;
    return;
  }
  const coords = [43.093119, 131.903033];
  const map = L.map('map', {
    scrollWheelZoom: false, zoomAnimation: !reduced.matches, fadeAnimation: !reduced.matches,
    dragging: !matchMedia('(pointer:coarse)').matches,
  }).setView(coords, 17);
  map.attributionControl.setPrefix(false);
  const tile = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  });
  let loaded = false;
  tile.on('tileload', () => {
    loaded = true;
    error.hidden = true;
    $('#map').inert = false;
  });
  tile.on('load', () => {
    error.hidden = loaded;
  });
  tile.addTo(map);
  const icon = L.divIcon({
    className: '',
    html: '<span class="pin-label">'+error.querySelector(".pin-label").innerHTML+'</span>',
    iconSize: [162, 46],
    iconAnchor: [81, 52],
  });
  L.marker(coords, { icon, title: 'Life Balance', alt: 'Life Balance' })
    .addTo(map)
    .bindPopup('Life Balance<br>ул. Калинина, 275в, 6 этаж');
}
  $$('.questions button').forEach((button) =>
    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') !== 'true';
      button.setAttribute('aria-expanded', String(open));
      button.closest('article').classList.toggle('open', open);
      document.getElementById(button.getAttribute('aria-controls')).inert = !open;
    }),
  );

  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -8% 0px',threshold:.06});
  function watch(){$$('.rv:not(.in)').forEach(function(el){io.observe(el)})}

watch();
function updateHead(){
  $('.head').classList.toggle('scrolled',scrollY>12);
}
window.addEventListener('scroll',updateHead,{passive:true});
updateHead();

const checklist=$$('.checklist input');
function packed(){
 const count=checklist.filter(input=>input.checked).length;
 $('.packed').textContent=count===4?'Всё собрано!':'В сумке '+count+' из 4';
}
$('.checklist').addEventListener('change',packed);

const form=$('#booking');
const counts=$$('#count button');
const training=$$('input[name="training"]');
let visits=1;
function estimate(n){
 return 'от '+rub(n*700);
}
function bookingText(program,days,times,n){
 const lines=['Здравствуйте! Хочу записаться на занятие в Life Balance. Направление «'+program+'».'];
 if(program==='Детский джампинг')lines.push('Идёт ли сейчас набор в детскую группу?');
 if(program==='Джампинг с силовой нагрузкой')lines.push('Проводите ли вы сейчас такие занятия?');
 if(days.length)lines.push('Удобные дни: '+days.join(', ')+'.');
 if(times.length)lines.push('Удобное время: '+times.map(t=>'с '+t).join(' или ')+'.');
 if(program==='Джампинг' && n>1)lines.push('Планирую '+n+' '+(n===4?'занятия':'занятий')+' в месяц. Ориентир по калькулятору '+estimate(n)+'.');
 lines.push('Подскажите расписание, свободные места и стоимость.');
 return lines.join(' ');
}
function draft(){
 const data=new FormData(form);
 const text=bookingText(data.get('training'),data.getAll('day'),data.getAll('time'),visits);
 $('#message').textContent=text;
 $('#booking .telegram-link').href='https://t.me/lifebalancefitness?text='+encodeURIComponent(text);
 $('#booking .whatsapp-link').href=waLink(text);
}
function setVisits(button){
 visits=Number(button.textContent);
 counts.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
 $('#sum').textContent=estimate(visits);
 draft();
}
counts.forEach(b=>b.addEventListener('click',()=>setVisits(b)));
$$('[data-choice],#plan').forEach(link=>link.addEventListener('click',()=>{
 training[Number(link.dataset.choice||0)].checked=true;
 draft();
}));
form.addEventListener('change',draft);
form.addEventListener('submit',e=>e.preventDefault());
function sync(){packed();draft()}
setupMarkets();
window.addEventListener('pageshow',sync);
sync();

const mapObserver=new IntersectionObserver(entries=>{
 if(!entries.some(entry=>entry.isIntersecting))return;
 mapObserver.disconnect();
 setupMap();
},{rootMargin:'360px'});
mapObserver.observe($('#map'));

const quick=$('#quick');
$$('.quick-open').forEach(button=>button.addEventListener('click',()=>{
  draft();
  $('#quick-text').textContent=$('#message').textContent;
  for(const messenger of ['.telegram-link','.whatsapp-link']){
    quick.querySelector(messenger).href=form.querySelector(messenger).href;
  }
  lenis?.stop();
  quick.showModal();
  quick.scrollTop=0;
}));
$('#quick .close').addEventListener('click',()=>quick.close());
$('#quick .under').addEventListener('click',()=>{quick.close();lenis?.start()});
quick.addEventListener('click',e=>{if(e.target===quick)quick.close()});
quick.addEventListener('close',()=>lenis?.start());

function setupRhythm() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  const panel = $('.rhythm');
  const listen = $('#listen');
  const tempo = $('#tempo');
  const speeds = [100, 120, 140];
  let audio, timer, index = 0, count = 0;
  panel.hidden = false;
  function stop() {
    clearTimeout(timer);
    timer = null;
    listen.setAttribute('aria-pressed', 'false');
    listen.querySelector('span').textContent = 'Слушать ритм';
  }
  function beat() {
    if (count >= 16) return stop();
    const t = audio.currentTime;
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    const accent = count % 4 === 0;
    tone.frequency.setValueAtTime(accent ? 360 : 620, t);
    tone.frequency.exponentialRampToValueAtTime(accent ? 65 : 250, t + .07);
    gain.gain.setValueAtTime(.001, t);
    gain.gain.exponentialRampToValueAtTime(accent ? .23 : .09, t + .005);
    gain.gain.exponentialRampToValueAtTime(.001, t + .16);
    tone.connect(gain).connect(audio.destination);
    tone.start(t);
    tone.stop(t + .17);
    count++;
    timer = setTimeout(beat, 60000 / speeds[index]);
  }
  listen.addEventListener('click', () => {
    if (timer) return stop();
    try {
      audio ??= new Audio();
      if (audio.state === 'suspended') audio.resume().catch(stop);
      count = 0;
      listen.setAttribute('aria-pressed', 'true');
      listen.querySelector('span').textContent = 'Остановить';
      beat();
    } catch {
      stop();
      panel.hidden = true;
    }
  });
  tempo.addEventListener('click', () => {
    index = (index + 1) % speeds.length;
    const bpm = speeds[index];
    tempo.textContent = bpm + ' BPM';
    tempo.setAttribute('aria-label', 'Сменить темп, сейчас ' + bpm + ' ударов в минуту');
    panel.style.setProperty('--beat', 60 / bpm + 's');
    count = 0;
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('pagehide', stop);
  burger.addEventListener('click', stop);
  $$('.quick-open').forEach(button => button.addEventListener('click', stop));
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) stop();
  }).observe(panel);
}
setupRhythm();

function setupCursor() {
  const cursor = $('.cursor');
  const enabled = matchMedia('(pointer:fine) and (hover:hover) and (prefers-reduced-motion:no-preference)');
  let x, y, destX, destY, raf;
  function follow() {
    x += (destX - x) * .24;
    y += (destY - y) * .24;
    cursor.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
    raf = Math.abs(destX - x) + Math.abs(destY - y) > .3 ? requestAnimationFrame(follow) : null;
  }
  function hide() {
    cancelAnimationFrame(raf);
    raf = null;
    cursor.classList.remove('visible');
  }
  document.addEventListener('pointermove', event => {
    if (!enabled.matches || event.pointerType !== 'mouse') return;
    destX = event.clientX;
    destY = event.clientY;
    if (!cursor.classList.contains('visible')) {
      x = destX;
      y = destY;
      cursor.classList.add('visible');
    }
    cursor.classList.toggle('over', !!event.target.closest('button,a,label,.leaflet-marker-icon'));
    if (!raf) follow();
  }, {passive:true});
  document.documentElement.addEventListener('pointerleave', hide);
  enabled.addEventListener('change', hide);
  window.addEventListener('blur', hide);
  document.addEventListener('keydown', hide);
}
setupCursor();

// The direct album link remains available even when 2GIS restricts cross-origin requests.
const albumURL = 'https://api.photo.2gis.com/3.0/objects/70000001067123876/albums/all/media';
function photoList(payload) {
  const items = payload.result?.items || payload.items || [];
  const photos = new Map();
  for (const item of items) {
    if (item.type === 'video' || item.media_type === 'video') continue;
    const data = item.photo || item.media || item;
    const source = data.original_url || data.url || data.preview_url;
    if (typeof source !== 'string') continue;
    try {
      const url = new URL(source, albumURL);
      if (url.protocol !== 'https:' || !/(^|\.)2gis\.(com|ru)$/i.test(url.hostname)) continue;
      // Prefer featured entries and larger originals. Keep album order for ties.
      const quality = Math.min(1600, Number(data.width) || 0, Number(data.height) || 0);
      photos.set(url.href, (item.is_primary ? 2000 : 0) + quality);
    } catch { /* Ignore invalid media entries. */ }
  }
  return [...photos.keys()].sort((a,b) => photos.get(b) - photos.get(a));
}

function setupGallery(urls) {
  const grid = $('.photo-grid');
  const more = $('#more-photos');
  const dialog = $('#viewer');
  const photo = dialog.querySelector('img');
  const viewport = $('.view-photo');
  const zoom = $('#zoom');
  let shown = 0, current = 0, startX, startY;
  const failed = new Set();
  function setZoom(on) {
    viewport.classList.toggle('zoomed', on);
    zoom.setAttribute('aria-pressed', String(on));
    zoom.textContent = on ? 'Уменьшить' : 'Увеличить';
    viewport.scrollLeft = (viewport.scrollWidth - viewport.clientWidth) / 2;
    viewport.scrollTop = (viewport.scrollHeight - viewport.clientHeight) / 2;
  }
  function show(index) {
    const step = index < current ? -1 : 1;
    if (failed.size === urls.length) {
      if (dialog.open) dialog.close();
      return;
    }
    current = (index + urls.length) % urls.length;
    while (failed.has(current)) current = (current + step + urls.length) % urls.length;
    setZoom(false);
    photo.src = urls[current];
    photo.alt = 'Life Balance, фото ' + (current + 1);
    const position = current + 1 - [...failed].filter(i => i < current).length;
    $('#photo-count').textContent = position + ' / ' + (urls.length - failed.size);
    for (const step of [-1, 1]) {
      const preload = new Image();
      preload.src = urls[(current + step + urls.length) % urls.length];
    }
  }
  function addBatch() {
    const end = Math.min(shown + 10, urls.length);
    for (; shown < end; shown++) {
      const index = shown;
      const button = document.createElement('button');
      const img = new Image();
      button.setAttribute('aria-label', 'Открыть фото студии ' + (index + 1));
      button.setAttribute('aria-haspopup', 'dialog');
      img.alt = 'Life Balance, фото ' + (index + 1);
      img.onload = () => {
        grid.hidden = false;
        $('.album-link').hidden = true;
        more.hidden = shown === urls.length;
      };
      img.onerror = () => {
        button.remove();
        failed.add(index);
        if (dialog.open && index === current) show(current + 1);
        if (failed.size === shown && shown < urls.length) addBatch();
        if (failed.size === urls.length) {
          grid.hidden = true;
          $('.album-link').hidden = false;
          more.hidden = true;
        }
      };
      img.src = urls[index];
      button.append(img);
      grid.append(button);
      button.addEventListener('click', () => {
        lenis?.stop();
        dialog.showModal();
        show(index);
      });
    }
    more.hidden = grid.hidden || shown === urls.length;
  }
  more.addEventListener('click', addBatch);
  $('#next').addEventListener('click', () => show(current + 1));
  $('#prev').addEventListener('click', () => show(current - 1));
  $('#next').hidden = $('#prev').hidden = urls.length < 2;
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => lenis?.start());
  dialog.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') show(current + 1);
    if (e.key === 'ArrowLeft') show(current - 1);
  });
  zoom.addEventListener('click', () => setZoom(!viewport.classList.contains('zoomed')));
  photo.addEventListener('click', () => zoom.click());
  viewport.addEventListener('touchstart', e => {
    startX = e.touches.length === 1 ? e.touches[0].clientX : null;
    startY = e.touches[0].clientY;
  }, {passive:true});
  viewport.addEventListener('touchend', e => {
    if (startX == null || viewport.classList.contains('zoomed')) return;
    const dx = e.changedTouches[0].clientX - startX;
    const dy = e.changedTouches[0].clientY - startY;
    if (Math.abs(dx) > Math.max(45, Math.abs(dy) * 1.5)) show(current + (dx < 0 ? 1 : -1));
    startX = null;
  }, {passive:true});
  addBatch();
}
const galleryObserver = new IntersectionObserver(async ([entry], observer) => {
  if (!entry.isIntersecting) return;
  observer.disconnect();
  try {
    const response = await fetch(albumURL + '?page_size=53&locale=ru_RU', {
      credentials:'omit', referrerPolicy:'no-referrer', signal:AbortSignal.timeout(7000)
    });
    if (!response.ok) return;
    const urls = photoList(await response.json());
    if (urls.length) setupGallery(urls);
  } catch { /* The album still opens directly on 2GIS. */ }
}, {rootMargin:'500px'});
galleryObserver.observe($('#gallery'));
