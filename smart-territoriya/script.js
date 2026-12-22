'use strict';
// Clean legacy demo links without disturbing anchors or unrelated parameters.
if (/^\?v=[a-f\d]{12}$/i.test(location.search)) {
  history.replaceState(history.state,'',location.pathname+location.hash);
}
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
    // Use layout coordinates for an accordion that may still be sliding into view.
    let target = el;
    if (el.matches('.choices details')) {
      target = 0;
      for (let parent = el; parent; parent = parent.offsetParent) target += parent.offsetTop;
    }
    smooth.scrollTo(target, {offset,duration:.85,force:true});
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
const art = $('.course-art');
let revision = 0;
const compact = matchMedia('(max-width:760px)');
const syllabus = $('.syllabus');
let chosen = false;
function placePhoto(item) {
  if (!art || !chosen) return;
  if (compact.matches && item) $('summary',item).after(art);
  else if (syllabus.firstElementChild !== art) syllabus.prepend(art);
}
compact.addEventListener('change',()=>placePhoto($('.choices details[open]')));
all('.choices details').forEach(item => {
  const summary = $('summary',item);
  summary.addEventListener('click', () => {
    if (item.open) return;
    chosen = true;
    if (compact.matches) return;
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
    if (!item.open || !art || !chosen) return;
    placePhoto(item);
    if (compact.matches) {
      requestAnimationFrame(()=>{ if (item.open) goTo(item); });
    }
    const index = ++revision;
    const img = new Image();
    img.src = 'img/'+item.dataset.image+'.webp';
    img.alt = item.dataset.caption;
    img.width=600; img.height=690;
    try { await img.decode(); } catch {return;}
    if (index !== revision || !item.open) return;
    $('img',art).replaceWith(img);
    $('figcaption',art).textContent = img.alt;
    if (!art.matches('.rise-pending, .rise-active')) art.classList.add('rise-active');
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
// Keep taps as native button clicks. Capture a pointer only after a horizontal drag.
function dragX(el, onMove, onEnd, mouseOnly = false) {
  let start, blockClick = false;
  el.addEventListener('dragstart', e=>e.preventDefault());
  el.addEventListener('pointerdown', e=>{
    if (!e.isPrimary || e.button !== 0 || (mouseOnly && e.pointerType !== 'mouse')) return;
    blockClick = false;
    start = {id:e.pointerId, x:e.clientX, y:e.clientY, left:el.scrollLeft};
  });
  el.addEventListener('pointermove', e=>{
    if (start?.id !== e.pointerId) return;
    const dx = e.clientX - start.x;
    if (!start.dragging) {
      if (Math.abs(e.clientY - start.y) > Math.abs(dx) && Math.abs(e.clientY - start.y) > 6) { start = null; return; }
      if (Math.abs(dx) < 6) return;
      start.dragging = true;
      el.setPointerCapture(e.pointerId);
      el.classList.add('dragging');
    }
    onMove(dx,start.left);
  });
  function release(e) {
    if (start?.id !== e.pointerId) return;
    const gesture = start;
    start = null;
    if (!gesture.dragging) return;
    blockClick = true;
    el.classList.remove('dragging');
    onEnd(e.type === 'pointerup' ? e.clientX - gesture.x : 0,gesture.left);
  }
  for (const event of ['pointerup','pointercancel','lostpointercapture']) el.addEventListener(event,release);
  el.addEventListener('click', e=>{
    if (blockClick && e.detail) { e.preventDefault(); e.stopPropagation(); }
    blockClick = false;
  },true);
}
function initAlbum(){
  const gallery=$('#gallery'), items=all('.work'), view=$('#viewer'), stage=$('.view-stage',view);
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

  const stride = () => items[1].offsetLeft-items[0].offsetLeft;
  const slideTo = left => gallery.scrollTo({left,behavior:reduce.matches?'instant':'smooth'});
  arrows($('.album'),dir=>{
    const end=gallery.scrollWidth-gallery.clientWidth;
    let next=gallery.scrollLeft+dir*stride();
    if(dir>0 && gallery.scrollLeft>=end-2) next=0;
    if(dir<0 && gallery.scrollLeft<=2) next=end;
    slideTo(next);
  });
  dragX(gallery,(dx,left)=>{ gallery.scrollLeft=left-dx; },(dx,left)=>{
    const step = stride();
    const slides = Math.round(-dx/step) || (Math.abs(dx)>42 ? -Math.sign(dx) : 0);
    slideTo(left+slides*step);
  },true);

  const wrap = i => (i+items.length)%items.length;
  let frame = $('img',stage), request = 0;
  function display(i, dir=0) {
    const id=++request;
    current=wrap(i);
    const row=items[current],title=row.dataset.title;
    const src=$('img',row).src;
    const next = new Image();
    next.draggable=false;
    next.alt=title;
    next.src=src;
    $('#caption').textContent=title;
    $('.btn',view).href='https://wa.me/79502814816?text='+encodeURIComponent('Оксана, здравствуйте! Хочу записаться на '+(title.includes('педикюр')?'педикюр':title.includes('Виниры')?'виниры':'маникюр')+'. Нравится работа «'+title+'». Подскажите стоимость и ближайшее время. '+src);
    for (const j of [current-1,current+1]) $('img',items[wrap(j)]).loading='eager';

    // Keep the existing photo painted until its successor is ready.
    function swap() {
      if (id!==request || !view.open) return;
      const prev=frame;
      frame=next;
      if (!dir || reduce.matches) { stage.replaceChildren(next); return; }
      const from=getComputedStyle(prev).transform;
      prev.getAnimations().forEach(a=>a.cancel());
      prev.alt='';
      stage.replaceChildren(prev,next);
      const timing={duration:510,easing:'cubic-bezier(.22,.72,.18,1)',fill:'both'};
      const fade=prev.animate([
        {transform:from,opacity:1},
        {transform:'translateX('+(-dir*24)+'%) scale(.94)',opacity:0}
      ],timing);
      const show=next.animate([
        {transform:'translateX('+(dir*22)+'%) scale(.96)',opacity:0},
        {transform:'none',opacity:1}
      ],timing);
      show.onfinish=()=>{ prev.remove(); fade.cancel(); show.cancel(); };
    }
    if (dir) next.decode().then(swap,swap);
    else swap();
  }
  const shift=dir=>display(current+dir,dir);
  items.forEach((el,i)=>el.addEventListener('click',()=>{showModal(view);display(i)}));
  arrows(view,shift);
  dragX(stage,dx=>{
    frame.getAnimations().forEach(animation=>animation.finish());
    if (!reduce.matches) frame.style.transform='translateX('+Math.max(-120,Math.min(120,dx*.64))+'px)';
  },dx=>{
    if(Math.abs(dx)>38) { shift(-Math.sign(dx)); return; }
    const from=frame.style.transform;
    frame.style.transform='';
    if(from && !reduce.matches) frame.animate([{transform:from},{transform:'none'}],{duration:250,easing:'ease-out'});
  });
  $('.close',view).addEventListener('click',()=>view.close());
  view.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft' || e.key==='ArrowRight') {
      e.preventDefault();
      shift(e.key==='ArrowLeft'?-1:1);
    }
  });
  view.addEventListener('close',()=>{
    request++;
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
// The width of one unbroken group is also the loop distance.
function initRail(track) {
  const group = [...track.children];
  let lastY = scrollY, rate = 1, decay = 0;
  function measure() {
    track.replaceChildren(...group);
    const width = track.getBoundingClientRect().width;
    if (!width) return;
    const copies = Math.ceil(track.parentElement.clientWidth / width);
    for (let i = 0; i < copies; i++) track.append(...group.map(el => el.cloneNode(true)));
    track.style.setProperty('--period', -width+'px');
    track.style.setProperty('--duration',width/(innerWidth<760 ? 44 : 62)+'s');
  }
  function slowDown() {
    decay = 0;
    const loop = track.getAnimations()[0];
    if (!loop) return;
    rate = 1 + (rate - 1) * .935;
    if (rate < 1.01) rate = 1;
    loop.updatePlaybackRate(rate);
    if (rate>1) decay = requestAnimationFrame(slowDown);
  }
  new ResizeObserver(measure).observe(track.parentElement);
  document.fonts.ready.then(measure);
  window.addEventListener('scroll',()=>{
    const delta = Math.abs(scrollY-lastY);
    lastY = scrollY;
    if (reduce.matches || !delta) return;
    const bounds = track.parentElement.getBoundingClientRect();
    if (bounds.top>innerHeight || bounds.bottom<0) return;
    rate = Math.max(rate,1+Math.min(4,delta*.24));
    if (!decay) decay = requestAnimationFrame(slowDown);
  },{passive:true});
}
// Observe whole layout units. Nothing is split, resized or moved in the DOM.
function initReveals() {
  if (reduce.matches || !('IntersectionObserver' in window)) return;
  const targets = all([
    '.rail', '.intro > *', '.syllabus > .course-art', '.choices > details',
    '.byline h2', '.byline .role', '.story > *', '.journal > figure',
    '.study-title > *', '.steps > *', '.review-head > *', '#quotes', '.review-nav',
    '.price > details', '.model', '.gallery', '.store > img', '.store > div > *',
    '.contacts > div:first-child > *', '.location', 'footer .links', '.signoff',
    'footer .legal', 'footer .network-note', '.policy > :not(h1)'
  ].join(','));
  const observer = new IntersectionObserver(entries => {
    let order = 0;
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      target.style.setProperty('--wait', Math.min(3,order++) * 65 + 'ms');
      target.classList.replace('rise-pending','rise-active');
    }
  });
  // Only arm content below the fold. A restored scroll position must never flash.
  const pending = targets.filter(el => el.getBoundingClientRect().top >= innerHeight);
  for (const el of pending) {
    el.classList.add('rise-pending');
    observer.observe(el);
  }
  reduce.addEventListener('change', () => {
    observer.disconnect();
    for (const el of pending) el.classList.remove('rise-pending','rise-active');
  },{once:true});
}
document.addEventListener('animationend', e => {
  if (e.animationName !== 'rise' || !e.target.classList.contains('rise-active')) return;
  e.target.classList.remove('rise-active');
  e.target.style.removeProperty('--wait');
});
initReveals();
if ($('.rail') && Element.prototype.animate) initRail($('.rail > div'));

if ($('#map')) {
  const watch = new IntersectionObserver(entries=>{
    if(entries.some(x=>x.isIntersecting)) {watch.disconnect();initMap($('#map'))}
  },{rootMargin:'480px'});
  watch.observe($('#map'));
}
