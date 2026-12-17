'use strict';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mobileLayout = matchMedia('(max-width: 1000px)');
const pageScroll = $('.page-scroll');
const waLink = (text) => 'https://wa.me/79638325555?text=' + encodeURIComponent(text);
const rub = (value) => Math.round(value).toLocaleString('ru-RU') + ' ₽';
let lenis;
let frame;
let keyboard = false;
document.addEventListener('keydown', () => {
  keyboard = true;
  document.body.classList.add('keyboard');
}, true);
document.addEventListener('pointerdown', () => {
  keyboard = false;
  document.body.classList.remove('keyboard');
}, true);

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
  if (document.body.matches('.menu-open,.locked')) lenis.stop();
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
  if (!menu.inert) setMenu(false, true);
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
  if (lenis) lenis.scrollTo(top, { duration: .8, force: true, immediate: instant });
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

function animateIn(element) {
  if (!reduced.matches && !keyboard) {
    element.animate(
      [
        { opacity: 0.45, transform: 'translateY(5px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 230, easing: 'cubic-bezier(.23,1,.32,1)' },
    );
  }
}
function toggleImage(list, active) {
  list.forEach((image, index) => {
    image.classList.toggle('active', index === active);
    image.setAttribute('aria-hidden', String(index !== active));
  });
}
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
    list.scrollTo({ left: (index() + delta) * step(), behavior: reduced.matches || keyboard ? 'instant' : 'smooth' });
  }

  previous.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
  list.addEventListener('scroll', sync, { passive: true });
  new ResizeObserver(sync).observe(list);
  mobile.addEventListener('change', sync);
  sync();
}
setupReviewSlider();
  $$('.questions button').forEach((button) =>
    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') !== 'true';
      button.setAttribute('aria-expanded', String(open));
      button.closest('article').classList.toggle('open', open);
      document.getElementById(button.getAttribute('aria-controls')).inert = !open;
    }),
  );

const channels = ['Зал с пианино', 'Солянка', 'За баром', 'Чаепитие'];
let channel = 0;
let turns = 0;
function tune(step) {
  channel = (channel + step + channels.length) % channels.length;
  turns += step;
  toggleImage($$('.screen img'), channel);
  $('.channel span').innerHTML = '<b>0' + (channel + 1) + '</b> ' + channels[channel];
  $('.high').style.setProperty('--turn', (turns * 50 - 28) + 'deg');
  $('.low').style.setProperty('--turn', (64 - turns * 28) + 'deg');
  if (reduced.matches || keyboard) return;
  const signal = $('.signal');
  signal.getAnimations().forEach(a => a.cancel());
  signal.animate([
    {opacity:.9, transform:'translateY(0)'},
    {opacity:.65, transform:'translateY(-8%)', offset:.3},
    {opacity:.28, transform:'translateY(6%)', offset:.6},
    {opacity:0, transform:'translateY(0)'}
  ],{ duration:235 });
}
function browse(root,change,swipeArea) {
  root.querySelector('.next').addEventListener('click',()=>change(1));
  root.querySelector('.prev').addEventListener('click',()=>change(-1));
  root.addEventListener('keydown',e=>{
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    change(e.key==='ArrowLeft' ? -1 : 1);
  });
  let start;
  swipeArea.addEventListener('pointerdown',e=>{
    if (!e.isPrimary || e.target.closest('button')) return;
    start = e;
    swipeArea.setPointerCapture(e.pointerId);
  });
  swipeArea.addEventListener('pointercancel',()=>start=null);
  swipeArea.addEventListener('pointerup',e=>{
    if (!start || start.pointerId!==e.pointerId) return;
    const dx=e.clientX-start.clientX, dy=e.clientY-start.clientY;
    if(Math.abs(dx)>34 && Math.abs(dx)>Math.abs(dy)*1.45) change(dx<0 ? 1 : -1);
    start=null;
  });
}
browse($('.scene'),tune,$('.tv'));
$('.high').onclick=()=>tune(1);
$('.low').onclick=()=>tune(-1);
toggleImage($$('.screen img'),0);

function openDialog(dialog) {
  if (!menu.inert) setMenu(false,true);
  lenis?.stop();
  document.body.classList.add('locked');
  dialog.showModal();
  dialog.scrollTop=0;
  dialog.querySelector('.close').focus({preventScroll:true});
  if(!reduced.matches && !keyboard) dialog.animate([{opacity:0,transform:'scale(.975)'},{opacity:1,transform:'none'}],{duration:210,easing:'cubic-bezier(.23,1,.32,1)'});
}
$$('dialog').forEach(dialog=>{
  dialog.querySelector('.close').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{
    const box=dialog.getBoundingClientRect();
    if(e.target === dialog && (e.clientX<box.left || e.clientX>box.right || e.clientY<box.top || e.clientY>box.bottom)) dialog.close();
  });
  dialog.addEventListener('close',()=>{
    document.body.classList.remove('locked');
    lenis?.start();
  });
});
const viewer=$('#viewer');
let position=0;
function photo(delta) {
  const pictures=$$('.viewer-images img');
  position=(position+delta+pictures.length)%pictures.length;
  toggleImage(pictures,position);
  $('.viewer-controls span').textContent=pictures[position].alt;
}
$$('[data-photo]').forEach((b,i)=>{
  const img=b.querySelector('img').cloneNode();
  img.draggable=false;
  $('.viewer-images').append(img);
  b.onclick=()=>{
    $$('.viewer-images img').forEach(p=>p.loading='eager');
    position=i;
    photo(0);
    openDialog(viewer);
  };
});
browse(viewer,photo,$('.viewer-images'));

const tabs=$$('.tabs button');
tabs.forEach((tab,i)=>tab.onclick=()=>{
  if(tab.getAttribute('aria-pressed')==='true')return;
  tabs.forEach((btn,j)=>{
    btn.setAttribute('aria-pressed',String(i===j));
    $('#food'+j).hidden=i!==j;
  });
  animateIn($('#food'+i));
});
const portions=$$('.portion');
const counts=portions.map(()=>0);
function calculate(items,amounts) {
  let total=0;
  const lines=[];
  amounts.forEach((count,i)=>{
    if(count===0)return;
    total+=count*Number(items[i].price);
    lines.push(items[i].name+' × '+count);
  });
  return {lines,total};
}
function updateOrder(){
  portions.forEach((row,i)=>{
    const [minus,plus]=row.querySelectorAll('button'), count=row.querySelector('output');
    count.textContent=counts[i];
    if(!counts[i] && document.activeElement===minus)plus.focus({preventScroll:true});
    minus.hidden=count.hidden=!counts[i];
    plus.disabled=counts[i]>=75;
  });
  const {total}=calculate(portions.map(p=>p.dataset),counts);
  $('.order').hidden=!total;
  $('#sum').textContent='Сумма '+rub(total);
}
portions.forEach((row,i)=>{
  row.querySelectorAll('button').forEach((button,j)=>button.onclick=()=>{
    counts[i]=Math.min(75,Math.max(0,counts[i]+(j?1:-1)));
    updateOrder();
  });
});
$('.reset').onclick=()=>{counts.fill(0);updateOrder()};

function localNow() {
  const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kamchatka',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());
  const stamp=Object.fromEntries(parts.map(p=>[p.type,p.value]));
  return {day:stamp.year+'-'+stamp.month+'-'+stamp.day,minute:Number(stamp.hour)*60+Number(stamp.minute)};
}
function shift(day,offset){
  const d=new Date(day+'T12:00:00Z');
  d.setUTCDate(d.getUTCDate()+offset);
  return d.toISOString().slice(0,10);
}
function longNight(day){
  return [5,6].includes(new Date(day+'T12:00:00Z').getUTCDay());
}
function pretty(day,small=false){
  const date=new Date(day+'T12:00:00Z');
  return date.toLocaleDateString('ru-RU',small ? {weekday:'short',day:'numeric',month:'short',timeZone:'UTC'} : {day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
}
function times(day,now){
  if(!day || day<now.day)return [];
  const slots=[];
  for(let m=720;m<(longNight(day)?1560:1380);m+=30){
    if(day===now.day && m<=now.minute)continue;
    const time=String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
    slots.push({time,after:m>=1440});
  }
  return slots;
}
function eventDays(day) {
  const days=[];
  for(let i=0;days.length<3;i++){
    const candidate=shift(day,i);
    if(longNight(candidate))days.push(candidate);
  }
  return days;
}
function refreshCalendar(){
  const {day}=localNow();
  $('#today').textContent='с 12:00 до '+(longNight(day)?'02:00':'23:00');
  const selected=$('.dates [aria-pressed=true]')?.dataset.day;
  const days=eventDays(day);
  $('.dates').replaceChildren();
  days.forEach(date=>{
    const button=document.createElement('button');
    button.textContent=pretty(date,true).replaceAll('.','');
    button.dataset.day=date;
    button.onclick=()=>{
      $$('.dates button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      $('#program').href=waLink('Подскажите, какая программа в «Советском» '+pretty(date)+'? Будет ли живая музыка и во сколько начало?');
    };
    $('.dates').append(button);
    if(date===(days.includes(selected)?selected:days[0]))button.click();
    else button.setAttribute('aria-pressed','false');
  });
}
refreshCalendar();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshCalendar()});

const form=$('#brief');
const {day,hour,guests}=form.elements;
let requestType;
function updateHours(){
  const previous=hour.value;
  const now=localNow();
  day.min=now.day;
  const options=times(day.value,now);
  hour.replaceChildren();
  options.forEach(o=>hour.add(new Option(o.time,o.time)));
  if(options.some(o=>o.time===previous))hour.value=previous;
  else if(options.some(o=>o.time==='19:00'))hour.value='19:00';
  $('#night').hidden=!options.some(o=>o.after);
  day.setCustomValidity(day.value && !options.length?'Выберите другую дату. На этот день нет доступного времени в часах работы.':'');
}
day.oninput=updateHours;
$$('[data-book]').forEach(button=>button.onclick=()=>{
  requestType=button.dataset.book;
  const now=localNow();
  const first=times(now.day,now).length?now.day:shift(now.day,1);
  if(!day.value||day.value<first)day.value=first;
  updateHours();
  const {lines,total}=calculate(portions.map(p=>p.dataset),counts);
  $('.summary').hidden=requestType!=='Заказ';
  $('.summary').textContent=requestType==='Заказ' ? lines.join('\n')+'\nПо меню: '+rub(total) : '';
  $('#action').textContent=requestType==='Заказ'?'Столик и заказ':requestType==='Банкет'?'Обсудить банкет':'Бронь столика';
  openDialog($('#booking'));
});
form.addEventListener('submit',event=>{
  if(!times(day.value,localNow()).some(o=>o.time===hour.value)){
    event.preventDefault();
    updateHours();
    day.setCustomValidity('Выбранное время прошло. Проверьте дату и время.');
    day.reportValidity();
    hour.onchange=()=>day.setCustomValidity('');
  }
});
function message(type,date,time,count,note,summary){
  const actual=time<'12:00'?shift(date,1):date;
  return [
    type==='Банкет'?'Здравствуйте! Хочу обсудить банкет в «Советском».':'Здравствуйте! Хочу забронировать столик в «Советском».',
    pretty(actual)+', '+time+' по Камчатке. Гостей: '+count+'.',
    summary?'Хотим заказать:\n'+summary+'\nУточните, пожалуйста, наличие и актуальные цены.':'',
    note.trim()?'Пожелания: '+note.trim():'',
    'Подтвердите, пожалуйста, что есть место.'
  ].filter(Boolean).join('\n');
}
form.addEventListener('formdata',event=>{
  const data=event.formData;
  const text=message(requestType,data.get('day'),data.get('hour'),data.get('guests'),data.get('note'),$('.summary').textContent);
  for(const field of ['day','hour','guests','note'])data.delete(field);
  data.set('text',text);
});

// Load only the visible OpenStreetMap tiles. Keep the address link usable offline.
function setupMap(){
  const map=$('#map'), pane=$('.tiles'), controls=$('.zoomers');
  const [plus,minus]=controls.querySelectorAll('button');
  const lon=158.647846,lat=53.019445;
  let zoom=17,version=0;
  function draw(){
    const token=++version;
    const world=2**zoom;
    const cx=(lon+180)/360*world, cy=(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*world;
    const w=map.clientWidth,h=map.clientHeight;
    const tiles=[];
    for(let x=Math.floor(cx-w/512);x<=Math.floor(cx+w/512);x++){
      for(let y=Math.floor(cy-h/512);y<=Math.floor(cy+h/512);y++){
        const img=new Image(256,256);
        img.alt='';
        img.style.left=Math.round((x-cx)*256+w/2)+'px';
        img.style.top=Math.round((y-cy)*256+h/2)+'px';
        img.src='https://tile.openstreetmap.org/'+zoom+'/'+x+'/'+y+'.png';
        tiles.push(img);
      }
    }
    Promise.all(tiles.map(img=>img.decode())).then(()=>{
      if(version!==token)return;
      pane.replaceChildren(...tiles);
      controls.hidden=false;
      $('.fallback').hidden=true;
      plus.disabled=zoom>=19;
      minus.disabled=zoom<=14;
    }).catch(()=>{
      if(version!==token)return;
      pane.replaceChildren();
      controls.hidden=true;
      $('.fallback').hidden=false;
    });
  }
  plus.onclick=()=>{zoom=Math.min(zoom+1,19);draw()};
  minus.onclick=()=>{zoom=Math.max(zoom-1,14);draw()};
  let timer, width = map.clientWidth, height = map.clientHeight;
  draw();
  new ResizeObserver(() => {
    if (width === map.clientWidth && height === map.clientHeight) return;
    width = map.clientWidth;
    height = map.clientHeight;
    clearTimeout(timer);
    timer = setTimeout(draw, 160);
  }).observe(map);
  window.addEventListener('online',draw);
}
const mapObserver=new IntersectionObserver(entries=>{
  if(entries[0].isIntersecting){mapObserver.disconnect();setupMap()}
},{rootMargin:'300px'});
mapObserver.observe($('#map'));
if(!reduced.matches){
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
    if(entry.isIntersecting){
      animateIn(entry.target);
      observer.unobserve(entry.target);
    }
  }),{threshold:.07});
  $$('.heading,.lunch .wrap,.events .wrap,.banquet,.contacts .wrap,.wordmark').forEach(el=>observer.observe(el));
}
