'use strict';
const $ = (q, el = document) => el.querySelector(q);
const all = (q, el = document) => [...el.querySelectorAll(q)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let smooth;
function motion() {
  smooth?.destroy();
  smooth = !reduce.matches && window.Lenis ? new Lenis({autoRaf:true,lerp:.115,anchors:false,stopInertiaOnNavigate:true}) : null;
}
motion();
reduce.addEventListener('change', motion);
function goTo(el) {
  const offset = -$('header').offsetHeight;
  if (smooth) {
    smooth.resize();
    smooth.scrollTo(el, {offset,duration:.85,force:true});
  } else el.scrollIntoView({block:'start'});
}
const menu = $('#menu');
const toggle = $('[data-ares-menu]');
function showModal(dialog) {
  smooth?.stop();
  dialog.showModal();
  dialog.scrollTop = 0;
}
all('dialog').forEach(dialog => {
  dialog.addEventListener('close', () => {
    if (dialog === menu) toggle.setAttribute('aria-expanded','false');
    smooth?.start();
  });
  dialog.addEventListener('click', e => {
    if (e.target === dialog && !dialog.matches(':hover')) dialog.close();
  });
});
toggle?.addEventListener('click', () => {
  toggle.setAttribute('aria-expanded','true');
  showModal(menu);
});
$('[data-ares-close]')?.addEventListener('click', () => menu.close());
all('a[href^="#"]').forEach(link => link.addEventListener('click', e => {
  if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const target = document.getElementById(link.hash.slice(1));
  if (!target) return;
  e.preventDefault();
  if (menu?.open) {
    menu.close();
    smooth?.start();
  }
  if (location.hash !== link.hash) history.pushState(null,'',link.hash);
  target.setAttribute('tabindex','-1');
  target.focus({preventScroll:true});
  requestAnimationFrame(() => goTo(target));
}));
function animate(el,from) {
  if (reduce.matches || !el.animate) return;
  el.getAnimations().forEach(a=>a.cancel());
  el.animate([from,{transform:'none',opacity:1,clipPath:'inset(0%)'}],{duration:510,easing:'cubic-bezier(.2,.75,.2,1)'});
}
const art = $('.course-art');
let revision = 0;
all('.choices details').forEach(item => {
  const summary = $('summary',item);
  summary.addEventListener('click', () => {
    if (item.open) return;
    const y = summary.getBoundingClientRect().top;
    const previous = $('.choices details[open]');
    if(previous && previous.compareDocumentPosition(item) & Node.DOCUMENT_POSITION_FOLLOWING) {
      previous.open = false;
      requestAnimationFrame(()=>{
        const movement = summary.getBoundingClientRect().top - y;
        if (summary.getBoundingClientRect().top < $('header').offsetHeight || movement < -100) goTo(item);
      });
    }
  });
  item.addEventListener('toggle', async () => {
    if (!item.open || !art) return;
    const index = ++revision;
    const img = new Image();
    img.src = 'img/'+item.dataset.image+'.webp';
    img.alt = item.dataset.caption;
    img.width=600; img.height=690;
    try { await img.decode(); } catch {return;}
    if (index !== revision || !item.open) return;
    $('img',art).replaceWith(img);
    $('figcaption',art).textContent = img.alt;
    animate(img, {transform:'scale(1.06)',clipPath:'inset(0 0 65% 0)',opacity:.3});
  });
});
function arrows(scope, move) {
  $('.prev',scope).addEventListener('click',()=>move(-1));
  $('.next',scope).addEventListener('click',()=>move(1));
}
function swipes(el,move) {
  let start;
  el.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
  el.addEventListener('touchend',e=>{
    if(!start) return;
    const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
    if(Math.abs(dx)>44 && Math.abs(dx)>Math.abs(dy)*1.5) move(dx>0?-1:1);
    start=null;
  },{passive:true});
}
function initAlbum(){
  const gallery=$('#gallery'), items=all('.work'), view=$('#viewer'), photo=$('img',view);
  const quotes=all('#quotes figure');
  let current=0, review=0;
  function changeReview(dir) {
    quotes[review].hidden=true;
    review=(review+dir+quotes.length)%quotes.length;
    quotes[review].hidden=false;
    $('.review-nav span').textContent='0'+(review+1)+' / 0'+quotes.length;
  }
  arrows($('.reviews'),changeReview);
  swipes($('#quotes'),changeReview);
  arrows($('.album'),dir=>{
    const end=gallery.scrollWidth-gallery.clientWidth;
    let next=gallery.scrollLeft+dir*(items[1].offsetLeft-items[0].offsetLeft);
    if(dir>0 && gallery.scrollLeft>=end-2) next=0;
    if(dir<0 && gallery.scrollLeft<=2) next=end;
    gallery.scrollTo({left:next,behavior:reduce.matches?'instant':'smooth'});
  });
  function display(i,dir=1) {
    current=(i+items.length)%items.length;
    const row=items[current],title=row.dataset.title;
    photo.src=$('img',row).src;
    photo.alt=title;
    $('#caption').textContent=title;
    const url=new URL(photo.src);
    $('.btn',view).href='https://wa.me/79502814816?text='+encodeURIComponent('Оксана, здравствуйте! Хочу записаться на '+(title.includes('педикюр')?'педикюр':title.includes('Виниры')?'виниры':'маникюр')+'. Нравится работа «'+title+'». Подскажите стоимость и ближайшее время. '+url.href);
    animate(photo,{opacity:.28,transform:'translateX('+dir*28+'px)'});
    for (const j of [current-1,current+1]) $('img',items[(j+items.length)%items.length]).loading='eager';
  }
  const shift=dir=>display(current+dir,dir);
  items.forEach((el,i)=>el.addEventListener('click',()=>{showModal(view);display(i)}));
  arrows(view,shift);
  swipes(photo,shift);
  $('.close',view).addEventListener('click',()=>view.close());
  view.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft') shift(-1);
    if(e.key==='ArrowRight') shift(1);
  });
  view.addEventListener('close',()=>{
    items[current].focus({preventScroll:true});
    items[current].scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  });
}
if($('#gallery')) initAlbum();
function initMap(box) {
  if(!window.L) return;
  const pos=[43.154461,131.918568];
  const map=L.map(box,{scrollWheelZoom:false,dragging:!matchMedia('(pointer:coarse)').matches,attributionControl:false}).setView(pos,17);
  L.control.attribution({prefix:false}).addTo(map);
  const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
    minZoom:14,maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
  });
  tiles.once('tileload',()=>{box.classList.add('loaded');map.invalidateSize()});
  tiles.addTo(map);
  L.marker(pos,{icon:L.divIcon({className:'marker',html:'<img src="logo.svg?v=2" alt="" width="24" height="34">',iconSize:[48,48]}),title:'SMART территория'}).addTo(map)
    .bindTooltip('Карбышева, 4 · каб. 107',{permanent:true,direction:'top',offset:[0,-23]});
}
if ($('#map')) {
  const watch = new IntersectionObserver(entries=>{
    if(entries.some(x=>x.isIntersecting)) {watch.disconnect();initMap($('#map'))}
  },{rootMargin:'480px'});
  watch.observe($('#map'));
}
