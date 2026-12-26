'use strict';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mobileLayout = matchMedia('(max-width: 1000px)');
const pageScroll = $('.page-scroll');
const waLink = (text) => 'https://wa.me/79625814646?text=' + encodeURIComponent(text);

let lenis;
let frame;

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
  if (document.body.classList.contains('menu-open')) lenis.stop();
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
  if (event.key === 'Escape') { event.preventDefault(); setMenu(false, true); }
  if (event.key !== 'Tab') return;
  const last = menu.querySelector('.pair a:last-child');
  if (event.shiftKey && document.activeElement === $('.head .brand')) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    $('.head .brand').focus();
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
  scrollToSection(target);
});

function scrollToSection(target, instant = false) {
  const container = window;
  // Ignore reveal transforms when measuring the anchor's layout position.
  let top = 0;
  for (let el = target; el && el !== container; el = el.offsetParent) top += el.offsetTop;
  top = Math.max(0, top - $('.head').offsetHeight);
  if (lenis) lenis.scrollTo(top, { duration: .85, force: true, immediate: instant || keyboard });
  else container.scrollTo({ top, behavior: instant || reduced.matches || keyboard ? 'instant' : 'smooth' });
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

// Service headings stay in reach as the previous item collapses.
function keepHeadingVisible(button){
 if(!mobileLayout.matches)return;
 const top=button.getBoundingClientRect().top;
 if(top<$('.head').offsetHeight)scrollToSection(button,true);
}
function animateIn(element) {
  if (!reduced.matches && !keyboard) {
    element.animate(
      [
        { opacity: 0.45, transform: 'translateY(5px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 250, easing: 'ease-out' },
    );
  }
}
function toggleImage(list, active) {
  list.forEach((image, index) => {
    image.classList.toggle('active', index === active);
    image.setAttribute('aria-hidden', String(index !== active));
  });
}
function setupMarkets() {
  const buttons = $$('[data-market]');
  const images = $$('[data-scenery]');
  const preload = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    images.forEach(image => image.loading = 'eager');
    preload.disconnect();
  }, { rootMargin: '500px' });
  preload.observe($('.service'));
  const gallery = $(".market-images");
  function placePhotos() {
    images.forEach((image) => {
      if (mobileLayout.matches) {
        document.querySelector('#panel-' + image.dataset.scenery + ' > div').prepend(image);
      } else if (image.parentElement !== gallery) {
        gallery.append(image);
      }
    });
  }
  placePhotos();
  mobileLayout.addEventListener('change', placePhotos);
  buttons.forEach((button, index) =>
    button.addEventListener('click', () => {
      const opening = button.getAttribute('aria-expanded') !== 'true';
      buttons.forEach(other => fold(other, opening && other === button));
      if (!opening) return;
      toggleImage(images, index);
      if(reduced.matches || keyboard)keepHeadingVisible(button);
      else {
        const panel=document.getElementById(button.getAttribute('aria-controls'));
        panel.ontransitionend=event=>{
          if(event.target===panel&&event.propertyName==='grid-template-rows'){
            panel.ontransitionend=null;
            if(!panel.inert)keepHeadingVisible(button);
          }
        };
      }
    }),
  );
}

setupMarkets();
let keyboard=false;
document.addEventListener('keydown',e=>{if(e.key==='Tab'||e.key==='Enter'||e.key===' '){keyboard=true;document.documentElement.classList.add('keyboard')}});
document.addEventListener('pointerdown',()=>{keyboard=false;document.documentElement.classList.remove('keyboard')});
const partData={
 engine:['Двигатель','boxer','Укажите маркировку и номер кузова.'],
 light:['Передняя фара','honda','Укажите сторону и приложите фото креплений.'],
 wheel:['Колёсный диск','wheel','Укажите диаметр и маркировку диска.'],
 mirror:['Боковое зеркало','toyota','Уточните сторону, цвет и наличие обогрева.']
};
const info=$('#part-info');
let current;
function drawTrace(){
 if(!current)return;
 const x=current.offsetLeft+current.offsetWidth/2;
 const y=current.offsetTop+current.offsetHeight/2;
 const fromX=info.offsetLeft;
 info.style.setProperty('--origin', (x-fromX+info.offsetWidth/2)+'px');
 const fromY=info.offsetTop+info.offsetHeight-10;
 const trace=$('.trace');
 trace.firstChild.setAttribute('d','M'+fromX+' '+fromY+' L'+x+' '+(y-38)+' V'+y);
 trace.classList.toggle('active',y>fromY+48);
}
new ResizeObserver(drawTrace).observe(info);
new ResizeObserver(drawTrace).observe($('.visual'));

function inspectPart(point){
  current?.setAttribute('aria-expanded','false');
  current=point===current?null:point;
  info.inert=!current;
  $('.trace').classList.remove('active');
  if(!current)return;
  info.dataset.part=current.dataset.node;
  const [name,img,help]=partData[current.dataset.node];
  current.setAttribute('aria-expanded','true');
  info.querySelector('img').src='img/'+img+'.webp';
  info.querySelector('strong').textContent=name;
  info.querySelector('p').textContent=help;
  const action=info.querySelector('a');
  action.dataset.pick=name;
  action.setAttribute('aria-label', 'В заявку: '+name);
  drawTrace();
  animateIn(info.querySelector('.detail'));
  if(keyboard) action.focus({preventScroll:true});
  if(info.getBoundingClientRect().top<$('.head').offsetHeight && scrollY>0)scrollToSection($('.hero'),true);
}
$$('.point').forEach(point=>point.onclick=()=>inspectPart(point));
$('#part-info button').onclick=()=>{current?.focus({preventScroll:true});inspectPart(null)};
document.addEventListener('keydown',e=>{if(!e.defaultPrevented&&e.key==='Escape'&&current&&menu.inert)$('#part-info button').click()});
document.addEventListener('click',e=>{if(current&&!e.target.closest('.point,#part-info'))inspectPart(null)});
function fold(btn,open){
 btn.setAttribute('aria-expanded',String(open));
 btn.closest('article').classList.toggle('active',open);
 document.getElementById(btn.getAttribute('aria-controls')).inert=!open;
}
$$('.category,.faq button').forEach(btn=>btn.onclick=()=>fold(btn,btn.getAttribute('aria-expanded')!=='true'));
const find=$('#find');
function filter(){
 const norm=s=>s.toLowerCase().replaceAll('ё','е').trim();
 const q=norm(find.value);
 let total=0;
 $$('.categories article').forEach(card=>{
   const links=[...card.querySelectorAll('a')];
   const all=!q || (!links.some(a=>norm(a.textContent).includes(q)) &&
     (norm(card.querySelector('button').textContent).includes(q)||norm(card.dataset.keywords).includes(q)));
   let any=false;
   links.forEach(a=>{
    a.hidden=!(all||norm(a.textContent).includes(q));
    if(!a.hidden){any=true;total++}
   });
   card.hidden=!any;
   fold(card.querySelector('button'),!!q&&any);
 });
 $('#matches').textContent=q?(total?'Найдено позиций: '+total:'Совпадений нет. Отправьте название детали, и мы проверим склад.'):'';
}
find.oninput=filter;
find.onkeydown=e=>{if(e.key==='Enter')$('.categories article:not([hidden]) a:not([hidden])')?.focus()};
const form=$('#order'), fields=form.elements;
function deliveryCity(){$('#city').hidden=!fields.delivery.checked; fields.install.checked=fields.install.checked&&!fields.delivery.checked;clearError(fields.town)}
function clearError(field){
 field.removeAttribute('aria-invalid');
 const box=$('#err'+field.name);if(box)box.textContent='';
}
fields.delivery.onchange=deliveryCity;
fields.install.onchange=()=>{if(fields.install.checked)fields.delivery.checked=false;deliveryCity()};
form.oninput=e=>{
 clearError(e.target);
 if(e.target===fields.vin && fields.vin.value.trim())clearError(fields.car);
};
$$('[data-scene-pick],[data-pick],[data-job],[data-car],#other').forEach(link=>link.addEventListener('click',event=>{
 if(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)return;
 const {job,car}=link.dataset;
 const pick=link.hasAttribute('data-scene-pick')&&current ? partData[current.dataset.node][0] : link.dataset.pick;
 if(car){fields.car.value=car+' ';fields.vin.value=''}
 if(pick || (link.id==='other' && find.value.trim()))fields.part.value=pick||find.value.trim();
 if(job){
  fields.delivery.checked=false;
  fields.install.checked=job==='Подбор с установкой';
  if(!fields.install.checked)fields.part.value=job+(job.startsWith('Промывка')?' (от 6 000 ₽)':'');
  else if(fields.part.value.includes('Промывка'))fields.part.value='';
  deliveryCity();
 }
 [fields.part,fields.car,fields.vin].forEach(clearError);
 inspectPart(null);
}));
form.onsubmit=e=>{
 e.preventDefault();
 let first;
 function error(field,msg){
  field.setAttribute('aria-invalid','true');
  $('#err'+field.name).textContent=msg;
  first??=field;
 }
 const [part,car,vin,town]=['part','car','vin','town'].map(n=>fields[n].value.trim());
 const delivery=fields.delivery.checked;
 [fields.part,fields.car,fields.vin,fields.town].forEach(clearError);
 if(!part)error(fields.part,'Напишите, какая деталь или работа нужна.');
 if(!car&&!vin)error(fields.car,'Укажите автомобиль или заполните поле VIN ниже.');
 if(vin&&!/^[a-zа-я0-9 -]{4,32}$/i.test(vin))error(fields.vin,'Проверьте номер. Используйте буквы, цифры, пробелы и дефис.');
 if(delivery&&!town)error(fields.town,'Укажите населённый пункт.');
 if(first){first.focus();return}
 const message=['Здравствуйте! Обращаюсь в «Самурай».','Запчасть или услуга: '+part,car&&'Автомобиль: '+car,vin&&'VIN или номер кузова: '+vin.toUpperCase(),fields.install.checked&&'Нужна установка в вашем автосервисе.',delivery&&'Нужна доставка: '+town+'.','Подскажите, пожалуйста, наличие, стоимость и сроки.'].filter(Boolean).join('\n');
 window.open(waLink(message),'_blank','noopener');
};
const rail=$('#rail');
function controls(){
 $('.prev').disabled=rail.scrollLeft<2;
 $('.next').disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-2;
}
rail.onscroll=controls;
new ResizeObserver(controls).observe(rail);
$$('.controls button').forEach(btn=>btn.onclick=()=>{
 const step=rail.children[1].offsetLeft-rail.children[0].offsetLeft;
 rail.scrollBy({left:btn.classList.contains('prev')?-step:step,behavior:reduced.matches||keyboard?'instant':'smooth'});
});
function setupMap(){
  if (!window.L) return;
  const link = $('.map-link');
  const position = [46.90769, 142.713025];
  const map = L.map('map', {
    scrollWheelZoom: false,
    dragging: !L.Browser.mobile,
    zoomControl: false,
    fadeAnimation: !reduced.matches
  }).setView(position, 15);

  map.attributionControl.setPrefix(false);
  L.control.zoom({zoomInTitle:'Приблизить', zoomOutTitle:'Отдалить'}).addTo(map);
  const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(map);
  tiles.on('tileload', () => { link.hidden = true; });
  tiles.on('load', () => { link.hidden = !!map.getContainer().querySelector('.leaflet-tile-loaded'); });
  window.addEventListener('online', () => tiles.redraw());

  const marker = document.createElement('a');
  marker.href = link.href;
  marker.target = '_blank';
  marker.rel = 'noopener';
  marker.className = 'map-sign';
  marker.setAttribute('aria-label','Самурай, ул. Фархутдинова, 54 ст1. Открыть в OpenStreetMap');
  marker.innerHTML = '<img src="img/mark.svg?v=99dbcbcb42" width="148" height="40" alt="Самурай">';
  L.marker(position, {
    icon: L.divIcon({className:'map-pin', html:marker, iconSize:[148,64], iconAnchor:[74,64]}),
    keyboard: false,
    interactive: false
  }).addTo(map);
  new ResizeObserver(() => map.invalidateSize({animate:false})).observe(map.getContainer());
}
setupMap();

const entrances=new IntersectionObserver(entries=>{
 for(const entry of entries){
  if(!entry.isIntersecting)continue;
  animateIn(entry.target);
  entrances.unobserve(entry.target);
 }
},{threshold:.12});
$$('.procedure ol,.cars,.big-logo img').forEach(el=>entrances.observe(el));
