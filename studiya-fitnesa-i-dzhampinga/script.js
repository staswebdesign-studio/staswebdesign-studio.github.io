'use strict';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mobileLayout = matchMedia('(max-width: 1000px)');
const inlinePhotos = matchMedia('(max-width: 760px), (max-width: 1000px) and (orientation: portrait)');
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
      if (inlinePhotos.matches) {
        document.querySelector('#panel-' + image.dataset.scenery + ' > div').prepend(image);
      } else if (image.parentElement !== gallery) {
        gallery.append(image);
      }
    });
  }
  placePhotos();
  inlinePhotos.addEventListener('change', placePhotos);
  buttons.forEach((button, index) =>
    button.addEventListener('click', (event) => {
      if (button.getAttribute('aria-expanded') === 'true') return;
      buttons.forEach((other) => {
        const active = other === button;
        other.closest('article').classList.toggle('active', active);
        other.setAttribute('aria-expanded', String(active));
        document.getElementById(other.getAttribute('aria-controls')).inert = !active;
      });
      toggleImage(images, index);
      training[index].checked = true;
      draft();
      if(inlinePhotos.matches){
        const container = $('.market-index');
        if(container.getBoundingClientRect().top < $('.head').offsetHeight) {
          const offset = Array.from(buttons).slice(0,index).reduce((n,b)=>n+b.offsetHeight+1,0);
          window.scrollTo({top:scrollY+container.getBoundingClientRect().top+offset-$('.head').offsetHeight,
            behavior: reduced.matches || !event.detail ? 'instant' : 'smooth'});
        }
      }
    }),
  );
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

const spots=$$('.spot');
const info=$('#detail');
const details=[
  ['Опорная ручка','Помогает держать равновесие на первых шагах.', '22% 46%', 5.2],
  ['Кроссовки','Возьмите чистую пару для занятий в зале.', '69% 62%', 4.6],
  ['Полотно батута','Пружинит под ногами даже при обычном шаге.', '37% 87%', 2.9]
];
let currentSpot=null;
function showDetail(button,restore=false){
  const previous=currentSpot;
  currentSpot=button===currentSpot?null:button;
  spots.forEach(s=>s.setAttribute('aria-expanded',String(currentSpot===s)));
  info.hidden=!currentSpot;
  if(!currentSpot){
    if(restore)previous?.focus({preventScroll:true});
    return;
  }
  const [title,description,focus,scale]=details[spots.indexOf(currentSpot)];
  info.querySelector('strong').textContent=title;
  info.querySelector('p').textContent=description;
  info.style.setProperty('--origin', ['8%', '85%', '45%'][spots.indexOf(currentSpot)]);
  info.style.setProperty('--magnify',scale * 100 + '%');
  info.style.setProperty('--focus',focus);
  if(!reduced.matches && !document.documentElement.classList.contains('keyboard')) {
    const zoom=info.querySelector('.zoom');
    zoom.getAnimations().forEach(animation=>animation.cancel());
    zoom.animate([{transform:'scale(.94)',opacity:.6},{transform:'scale(1)',opacity:1}],
      {duration:180,easing:'cubic-bezier(.23,1,.32,1)'});
  }
}
spots.forEach(button=>button.addEventListener('click',()=>showDetail(button)));
$('#detail .close').addEventListener('click',()=>showDetail(null,true));
document.addEventListener('keydown',e=>{
 if(e.key==='Escape' && currentSpot)showDetail(null,true);
});
document.addEventListener('click',e=>{
 if(currentSpot && !e.target.closest('.spot,#detail'))showDetail(null);
});
document.addEventListener('focusin',e=>{
 if(currentSpot && !e.target.closest('.spot,#detail'))showDetail(null);
});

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
