'use strict';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mobileLayout = matchMedia('(max-width: 1000px)');
const pageScroll = $('.page-scroll');
const waLink = (text) => 'https://wa.me/79242163343?text=' + encodeURIComponent(text);
const rub = (value) => Math.round(value).toLocaleString('ru-RU') + ' ₽';
let lenis;
let frame;
let keyboard = false;
function setKeyboard(active) {
  keyboard = active;
  document.documentElement.classList.toggle('keyboard', active);
}
document.addEventListener('keydown', () => setKeyboard(true), true);
document.addEventListener('pointerdown', () => setKeyboard(false), true);
const instantFeedback = () => reduced.matches || keyboard;

function startScroll() {
  cancelAnimationFrame(frame);
  lenis?.destroy();
  lenis =
    !reduced.matches && !mobileLayout.matches && window.Lenis
      ? new Lenis({ lerp: .12, smoothWheel: true })
      : null;
  if (!lenis) return;
  function tick(time) {
    lenis.raf(time);
    frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
  if (document.body.classList.contains('menu-open') || document.querySelector('dialog[open]')) lenis.stop();
}
startScroll();
reduced.addEventListener('change', startScroll);
mobileLayout.addEventListener('change', startScroll);

const burger = $('#burger');
const menu = $('#mm');
function setMenu(open, restore = false, focusFirst = true) {
  document.body.classList.toggle('menu-open', open);
  menu.inert = !open;
  if(open) menu.scrollTop=0;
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
  if (link?.closest('.leaflet-container')) return;
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  if (!menu.inert) setMenu(false,true);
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
  if (lenis) lenis.scrollTo(top, {
    duration: Math.min(1.15, .52 + Math.abs(top - scrollY) / 7500),
    easing: t => t * t * (3 - 2 * t),
    immediate: instant || keyboard, force: true
  });
  else container.scrollTo({ top, behavior: instant || instantFeedback() ? 'instant' : 'smooth' });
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
    if (!mobile.matches) return;
    const active = index();
    const value = (active + 1) + ' / ' + cards.length;
    if (counter.textContent !== value) counter.textContent = value;
    previous.disabled = active === 0;
    next.disabled = active === cards.length - 1;
  }

  function go(delta) {
    list.scrollTo({ left: (index() + delta) * step(), behavior: instantFeedback() ? 'instant' : 'smooth' });
  }

  previous.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
  list.addEventListener('scroll', sync, { passive: true });
  new ResizeObserver(sync).observe(list);
  mobile.addEventListener('change', sync);
  sync();
}
function setupMap() {
  const error = $('.map-error');
  if (!window.L) {
    error.hidden = false;
    return;
  }
  const coords = [48.473911, 135.078385];
  const map = L.map('map', {
    scrollWheelZoom: false,zoomAnimation:!reduced.matches,fadeAnimation:!reduced.matches,
    dragging: !matchMedia('(pointer:coarse)').matches,
  }).setView(coords, 17);
  map.attributionControl.setPrefix(false);
  const tile = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  });
  let loaded = false;
  const timer=setTimeout(()=>{if(!loaded)error.hidden=false},7000);
  tile.on('tileload', () => {
    loaded = true;
    clearTimeout(timer);
    if (document.activeElement === error) $('#map').focus({preventScroll:true});
    error.hidden = true;
  });
  tile.on('load', () => {
    error.hidden = loaded;
  });
  tile.addTo(map);
  const icon = L.divIcon({
    className: '',
    html: '<span class="pin-label"><img src="img/tent.svg" alt="" width="38" height="38">ИнсАрт</span>',
    iconSize: [132, 50],
    iconAnchor: [66, 60],
  });
  L.marker(coords, { icon, title: 'ИнсАрт' })
    .addTo(map)
    .bindPopup('ИнсАрт<br>Ленина, 37, 1 этаж');
}
  function animateChange(element, frames, duration){
    if(instantFeedback() || !element.animate)return;
    element.getAnimations().filter(function(a){return a.id==='change'}).forEach(function(a){a.cancel()});
    return element.animate(frames,{id:'change',duration:duration,easing:'cubic-bezier(.22,.8,.24,1)'});
  }
  function appear(element){
    animateChange(element,[{opacity:.65},{opacity:1}],220);
  }
const stage = $('.stage');
const poses = $$('.pose');
const titles = ['Парная акробатика','Пирамида втроём','Булавы жонглёра'];
const captions = ['Акробатка стоит на плече и ладони партнёра','Трое участников образуют вертикальную пирамиду с опорой на стойку','Артистка в гриме с тремя белыми булавами'];
const colors = ['var(--blue)','#cb3225','#2256ae'];
let act=0, angle=0;
function changeAct(step){
  act=(act+step+poses.length)%poses.length;
  angle+=step*35;
  poses.forEach((el,i)=>el.classList.toggle('active',i===act));
  $$('.dots i').forEach((el,i)=>el.classList.toggle('on',i===act));
  $('.ray').style.transform='rotate('+angle+'deg)';
  $('.act').setAttribute('aria-label',captions[act]);
  $('.light').style.fill=colors[act];
  $('#actName').textContent=titles[act];
  appear($('#actName'));
}
function arrows(el,move){
  el.querySelectorAll('[data-move]').forEach(b=>b.addEventListener('click',()=>move(+b.dataset.move)));
  el.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();
      move(e.key==='ArrowLeft'?-1:1);
    }
  });
}
function swipe(surface,move){
  let start;
  surface.addEventListener('dragstart',e=>e.preventDefault());
  surface.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    start={x:e.clientX,y:e.clientY,t:e.timeStamp};
    surface.setPointerCapture(e.pointerId);
  });
  surface.addEventListener('pointerup',e=>{
    if(!start||!e.isPrimary)return;
    const x=e.clientX-start.x, y=e.clientY-start.y;
    const fast=Math.abs(x)/(e.timeStamp-start.t)>.25;
    start=null;
    if(Math.abs(x)>Math.abs(y)*1.3&&Math.abs(x)>(fast?20:42))move(x<0?1:-1);
  });
  surface.addEventListener('pointercancel',()=>start=null);
}
arrows(stage,changeAct);
swipe($('.act'),changeAct);

$$('.folds').forEach(list=>{
  list.querySelectorAll('[aria-controls]').forEach(button=>{
    button.addEventListener('click',()=>{
      const wasOpen=button.getAttribute('aria-expanded')==='true';
      list.querySelectorAll('[aria-controls]').forEach(item=>{
        const expand=item===button&&!wasOpen;
        item.setAttribute('aria-expanded',String(expand));
        document.getElementById(item.getAttribute('aria-controls')).inert=!expand;
      });
      // Closing a taller answer above the new one can move the title behind the header.
      if (!wasOpen && mobileLayout.matches) {
        const transitions = list.getAnimations({subtree:true})
          .filter(animation => animation.transitionProperty === 'grid-template-rows')
          .map(animation => animation.finished);
        Promise.allSettled(transitions).then(() => {
          if (button.getAttribute('aria-expanded') !== 'true') return;
          const top = button.getBoundingClientRect().top;
          if (top < $('.head').offsetHeight || top > innerHeight - 140) {
            button.scrollIntoView({block:'start',behavior:instantFeedback()?'instant':'smooth'});
          }
        });
      }
    });
  });
});
const booking=$('#booking'), viewer=$('#viewer');
function openDialog(dialog){
  if(!menu.inert)setMenu(false,true);
  lenis?.stop();
  dialog.showModal();
  dialog.scrollTop=0;
}
for(const dialog of [booking,viewer]){
  dialog.addEventListener('close',()=>lenis?.start());
  dialog.querySelector('.close').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;
    let r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
  });
}
const groups=$$('.step').map(step=>({
  name:step.querySelector('output').getAttribute('aria-label'),
  count:+step.querySelector('output').value,
  price:+step.dataset.price
}));
let picked=false;
function calc(){
  const selected=groups.filter(g=>g.count);
  $('#lines').replaceChildren();
  groups.forEach((g,i)=>{
    let step=$$('.step')[i];
    step.querySelector('output').value=g.count;
    step.firstElementChild.disabled=g.count===0;
    step.lastElementChild.disabled=g.count>=20;
    if(!g.count)return;
    const row=document.createElement('div');
    const label=document.createElement('span'),value=document.createElement('b');
    label.textContent=g.name+' × '+g.count;
    value.textContent=rub(g.price*g.count);
    row.append(label,value);
    $('#lines').append(row);
  });
  if(!selected.length)$('#lines').textContent='Добавьте участников кнопкой «+»';
  $('#sum').textContent=rub(selected.reduce((v,g)=>v+g.count*g.price,0));
}
$$('.step').forEach((step,index)=>{
  step.querySelectorAll('[data-step]').forEach(b=>b.addEventListener('click',()=>{
    picked=true;
    const group=groups[index];
    group.count=Math.min(20,Math.max(0,group.count+ +b.dataset.step));
    calc();appear($('#sum'));
  }));
});
calc();
$('.ticket a').addEventListener('click',()=>picked=true);
$$('[data-day]').forEach(b=>b.onclick=()=>b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true')));
function messageFor(button){
  const interest=button.dataset.interest;
  const selected=groups.filter(g=>g.count);
  const days=$$('.days [aria-pressed=true]').map(el=>el.dataset.day);
  const individual=interest==='Индивидуальные занятия';
  const schedule=button.classList.contains('ask');
  let text=individual?'Здравствуйте! Меня интересуют индивидуальные занятия в «ИнсАрте».':schedule?'Здравствуйте! Подскажите, пожалуйста, расписание групп в «ИнсАрте».':'Здравствуйте! Хочу записаться на пробное занятие в «ИнсАрт».';
  if(interest&&!individual)text+=' Интересует направление «'+interest+'».';
  if(!individual&&picked&&selected.length){
    text+=' Группы и число участников: '+selected.map(g=>g.name+' × '+g.count).join(', ')+'. По ценам за октябрь 2024 года получилось '+$('#sum').textContent+'. Эта сумма актуальна?';
  }
  if(days.length)text+=(days.length===1?' Удобный день: ':' Удобные дни: ')+days.join(', ')+'.';
  text+=schedule?' Когда можно прийти на пробное занятие и сколько оно стоит?':' Подскажите, пожалуйста, время и стоимость '+(individual?'занятия.':'пробного занятия.');
  return text;
}
$$('[data-book]').forEach(button=>button.addEventListener('click',()=>{
  const message=messageFor(button);
  $('#message').textContent=message;
  $('#booktitle').textContent=button.classList.contains('ask')?'Расписание групп':button.dataset.interest==='Индивидуальные занятия'?'Занятие с тренером':'Пробное занятие';
  $('.send[aria-label=WhatsApp]').href=waLink(message);
  $('.send[aria-label=Telegram]').href='https://t.me/grishin_iko?text='+encodeURIComponent(message);
  openDialog(booking);
  $('#message').scrollTop=0;
}));
const album=$('#album'), photos=$$('[data-photo] img');
function galleryButtons(){
  const [prev,next]=$$('.photo-pager button');
  prev.disabled=album.scrollLeft<2;
  next.disabled=album.scrollLeft>album.scrollWidth-album.clientWidth-2;
}
arrows($('.photo-pager'),delta=>{
  const step=album.children[1].offsetLeft-album.children[0].offsetLeft;
  album.scrollBy({left:delta*step,behavior:instantFeedback()?'instant':'smooth'});
});
album.addEventListener('scroll',galleryButtons,{passive:true});
new ResizeObserver(galleryButtons).observe(album);
const photoStage = $('#viewer .photo-stage');
let slide=0;
let photoRequest=0;
async function showPhoto(delta){
  const request=++photoRequest;
  slide=(slide+delta+photos.length)%photos.length;
  const source=photos[slide];
  for (const offset of [-1,1]) {
    photos[(slide+offset+photos.length)%photos.length].loading='eager';
  }
  $('#viewer .pager span').textContent=(slide+1)+' / '+photos.length;
  const next = new Image();
  next.alt=source.alt;
  next.src=source.src;
  if(!delta || instantFeedback()){
    photoStage.replaceChildren(next);
    return;
  }
  // Keep the current frame until the requested photo is ready, even during rapid swipes.
  try { await next.decode(); } catch {
    if(request===photoRequest)photoStage.replaceChildren(next);
    return;
  }
  if(request!==photoRequest || !viewer.open)return;
  const previous=photoStage.lastElementChild;
  previous.setAttribute('aria-hidden','true');
  photoStage.replaceChildren(previous,next);
  const fade={duration:260,easing:'ease-in-out'};
  previous.animate([{opacity:getComputedStyle(previous).opacity},{opacity:0}],fade).onfinish=()=>previous.remove();
  next.animate([{opacity:0},{opacity:1}],fade);
}
$$('[data-photo]').forEach(b=>b.onclick=()=>{
  slide=+b.dataset.photo;
  showPhoto(0);
  openDialog(viewer);
});
arrows(viewer,showPhoto);
swipe(photoStage,showPhoto);
setupReviewSlider();
setupMap();

function setupMarquee(){
  const track = $('.track');
  const copy = $('.loop').cloneNode(true);
  copy.setAttribute('aria-hidden','true');
  track.append(copy);
  const button = $('.pause');
  const motion = track.animate(
    [{transform:'translate3d(0,0,0)'},{transform:'translate3d(-50%,0,0)'}],
    {duration:26500, iterations:Infinity}
  );
  let paused = false;
  let visible = false;
  function sync(){
    button.hidden = mobileLayout.matches || reduced.matches;
    if(reduced.matches) motion.cancel();
    else if(!visible || (paused && !mobileLayout.matches)) motion.pause();
    else motion.play();
  }
  mobileLayout.addEventListener('change',sync);
  button.addEventListener('click',()=>{
    paused = !paused;
    button.setAttribute('aria-label',paused ? 'Продолжить бегущую строку' : 'Приостановить бегущую строку');
    button.querySelector('path').setAttribute('d',paused ? 'M6 3L17 10 6 17Z' : 'M5 4h3v12H5zm7 0h3v12h-3z');
    sync();
  });
  reduced.addEventListener('change',sync);
  new IntersectionObserver(([entry])=>{
    visible = entry.isIntersecting;
    sync();
  }).observe($('.strip'));
  sync();
}
setupMarquee();

for(const letter of $$('.wordmark button')){
  function play(){
    if(reduced.matches || letter.classList.contains('playing'))return;
    letter.classList.add('playing');
    setTimeout(()=>letter.classList.remove('playing'),1300);
  }
  letter.addEventListener('pointerenter',play);
  letter.addEventListener('click',play);
  letter.addEventListener('focus',()=>{if(keyboard)play()});
}

function setupEntrances(){
  if(reduced.matches || !Element.prototype.animate || !window.IntersectionObserver)return;

  const ease = 'cubic-bezier(.22,.61,.26,1)';
  const settle = 'cubic-bezier(.25,.75,.32,1.18)';
  function play(el, frames, duration, delay=0, easing=ease){
    el.animate(frames,{id:'entrance',duration,delay,easing,fill:'backwards'});
  }

  // Use individual transforms so the poster's tilt and the buttons' feedback survive.
  function enter(el, index){
    let from = {translate:'0 38px'};
    let duration = 760;
    let delay = 0;
    let easing = ease;
    if(el.matches('h2')){
      from = {translate:'-26px 10px',rotate:'-1.5deg',scale:.94};
    }else if(el.matches('.fold,.price-row')){
      from = {translate:'-34px 0'};
      duration = 650;
      delay = Math.min(index,3)*65;
    }else if(el.matches('.poster,.snapshot,.ticket')){
      from = {translate:'0 54px',rotate:el.matches('.snapshot')?'7deg':'-8deg',scale:.86};
      duration = 960;
    }else if(el.matches('.thirds>div,.hours,.final .btn')){
      from = {translate:'0 38px',scale:.83};
      delay = index*105;
      easing = settle;
    }else if(el.matches('.wordmark button')){
      from = {translate:'0 32%',rotate:index%2?'9deg':'-9deg',scale:.72};
      duration = 820;
      delay = index*80;
      easing = settle;
    }else if(el.matches('blockquote')){
      from = {translate:'0 36px',scale:.92};
      delay = (index%3)*85;
      el.querySelectorAll('.stars svg').forEach((star,i)=>{
        play(star,[{transform:'scale(.1) rotate(-65deg)',opacity:0},
                   {transform:'scale(1) rotate(0deg)',opacity:1}],
          440,delay+230+i*80,settle);
      });
    }else if(el.matches('.rail')){
      // Keep the snap positions fixed while the photos come into view.
      el.querySelectorAll('button:nth-child(-n+3)').forEach((card,i)=>{
        play(card,[{translate:'0 42px'},{translate:'0 0'}],780,i*110);
        play(card.querySelector('img'),[{scale:1.16},{scale:1}],1100,i*110);
      });
      from = {translate:'0 0'};
    }else if(el.matches('.map-wrap')){
      const pin = el.querySelector('.pin-label');
      if(pin)play(pin,[{transform:'translateY(-54px) scale(.65)',opacity:0},
                       {transform:'translateY(0) scale(1)',opacity:1}],700,320,settle);
    }
    play(el,[{...from,opacity:0},{translate:'0 0',rotate:'0deg',scale:1,opacity:1}],
      duration,delay,easing);
  }

  // Hide only below-the-fold content, before the first scroll. Reveal once, inside the viewport.
  const targets = $$('main h2,.fold,.split>.poster,.answer:not([inert]) .poster,.snapshot,.thirds>div,.price-row,.ticket,.hours,.when,.rail,#review-list blockquote,.contacts .pair,.map-wrap,.final .btn,.wordmark button')
    .filter(el=>el.getBoundingClientRect().top >= innerHeight);
  const reveal = el=>{
    entrances.unobserve(el);
    el.classList.remove('awaiting-entrance');
  };
  const inset = Math.min(88,Math.round(innerHeight*.1));
  const entrances = new IntersectionObserver(entries=>{
    const siblings = new Map();
    for(const entry of entries){
      const el = entry.target;
      if(!entry.isIntersecting || !el.classList.contains('awaiting-entrance'))continue;
      reveal(el);
      if(reduced.matches || entry.boundingClientRect.bottom <= 0)continue;
      const index = siblings.get(el.parentElement) || 0;
      siblings.set(el.parentElement,index+1);
      enter(el,index);
    }
  },{rootMargin:'0px 0px -'+inset+'px'});
  targets.forEach(el=>{
    el.classList.add('awaiting-entrance');
    entrances.observe(el);
  });
  document.addEventListener('focusin',event=>{
    let el = event.target.closest('.awaiting-entrance');
    while(el){
      reveal(el);
      el = el.parentElement.closest('.awaiting-entrance');
    }
  });
  reduced.addEventListener('change',()=>{
    if(!reduced.matches)return;
    $$('.awaiting-entrance').forEach(reveal);
    document.getAnimations().filter(a=>a.id==='entrance').forEach(a=>a.cancel());
  });
  play($('.ray'),[{rotate:'-36deg'},{rotate:'0deg'}],1250);
  play($('h1 svg'),[{transform:'scaleX(0)'},{transform:'scaleX(1)'}],670,100);
  play($('.stamp'),[{transform:'translate(514px,122px) rotate(-24deg) scale(.4) translate(-514px,-122px)',opacity:0},
                   {transform:'translate(514px,122px) rotate(12deg) scale(1) translate(-514px,-122px)',opacity:1}],
    800,180,settle);
}
setupEntrances();
