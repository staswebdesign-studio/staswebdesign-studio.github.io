'use strict';
(() => {
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const header = $('.header');
  const menu = $('#menu');
  const booking = $('#booking');
  const viewer = $('#gallery-viewer');
  const toggle = $('[data-ares-menu]');
  const desktop = window.matchMedia('(min-width:1024px)');

  function updateHeader() {
    header.classList.toggle('solid', window.scrollY > 24);
  }
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive:true });
  const sections = all('.desktop-nav a').map(a => [a, $(a.hash)]);
  const visibleSections = new Set();
  const current = new IntersectionObserver(records => {
    for (const entry of records) {
      if (entry.isIntersecting) visibleSections.add(entry.target);
      else visibleSections.delete(entry.target);
    }
    const first = sections.find(([,section]) => visibleSections.has(section));
    for (const [link] of sections) {
      if (link === first?.[0]) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
  }, { rootMargin:'-100px 0px -25% 0px' });
  sections.forEach(([,section]) => current.observe(section));

  let lenis, scrollFrame;
  function configureScroll() {
    cancelAnimationFrame(scrollFrame);
    lenis?.destroy();
    lenis = null;
    if (reduced.matches || !desktop.matches || !window.Lenis) return;
    lenis = new Lenis({duration:1.1, smoothWheel:true});
    if (menu.open || booking.open || viewer.open) lenis.stop();
    function tick(time) {
      lenis.raf(time);
      scrollFrame = requestAnimationFrame(tick);
    }
    scrollFrame = requestAnimationFrame(tick);
  }
  configureScroll();
  reduced.addEventListener('change', configureScroll);
  desktop.addEventListener('change', configureScroll);
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!lenis || !link || !link.hash || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({preventScroll:true});
    const destination = window.scrollY + target.getBoundingClientRect().top - header.offsetHeight;
    lenis.scrollTo(destination, {duration:.85});
  });

  const cursor = $('.cursor');
  toggle.addEventListener('click', event => {
    menu.classList.toggle('instant', event.detail === 0);
    menu.showModal();
    menu.append(cursor);
    cursor.classList.remove('on');
    menu.scrollTop = 0;
    toggle.setAttribute('aria-expanded','true');
    lenis?.stop();
  });
  async function closeMenu(destination) {
    if (!menu.open || menu.classList.contains('leaving')) return;
    if (!reduced.matches && !menu.classList.contains('instant')) {
      menu.classList.add('leaving');
      await Promise.allSettled(menu.getAnimations().map(animation => animation.finished));
    }
    menu.close();
    if (destination) {
      destination.setAttribute('tabindex','-1');
      destination.focus({preventScroll:true});
      if (location.hash !== '#' + destination.id) location.hash = destination.id;
      else destination.scrollIntoView();
    }
  }
  menu.addEventListener('close', () => {
    menu.classList.remove('leaving');
    toggle.setAttribute('aria-expanded','false');
    document.body.append(cursor);
    cursor.classList.remove('on');
    lenis?.start();
  });
  $('[data-ares-close]').addEventListener('click', () => closeMenu());
  menu.addEventListener('cancel', event => {
    event.preventDefault();
    closeMenu();
  });
  menu.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || !link.hash) return;
    event.preventDefault();
    closeMenu($(link.hash));
  });
  desktop.addEventListener('change', event => {
    if (event.matches && menu.open) menu.close();
  });

  let bookingOpener;
  all('.book').forEach(button => button.addEventListener('click', () => {
    bookingOpener = button;
    booking.showModal();
    booking.append(cursor);
    cursor.classList.remove('on');
    booking.scrollTop = 0;
    lenis?.stop();
    scheduleScene();
  }));
  $('.dismiss-book').addEventListener('click', () => booking.close());
  booking.addEventListener('click', event => {
    if (event.target !== booking) return;
    const rect = booking.getBoundingClientRect();
    const outside = event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
    if (outside) booking.close();
  });
  booking.addEventListener('close', () => {
    document.body.append(cursor);
    cursor.classList.remove('on');
    lenis?.start();
    bookingOpener?.focus({preventScroll:true});
    scheduleScene();
  });

  const orders = [
    { car:'BMW X5', market:'Европа', wish:'Нужна проверка кузова толщиномером и истории автомобиля по базам.' },
    { car:'Универсал', market:'Южная Корея', wish:'Важен небольшой пробег. Хотелось бы увидеть фото и видео до покупки.' },
    { car:'Audi', market:'Любой рынок', wish:'Хочу отслеживать доставку по GPS и получить помощь с постановкой на учёт.' }
  ];
  const hero = $('.hero');
  const frames = all('.frame');
  const reports = all('.report');
  const choices = all('[data-slide]');
  let active = 0;
  const fade = (node,shift) => {
    if (reduced.matches || !node.animate) return;
    node.getAnimations().forEach(a => a.cancel());
    node.animate([{opacity:.5,transform:'translateY('+shift+'px)'},{opacity:1,transform:'none'}],
      {duration:260,easing:'cubic-bezier(.23,1,.32,1)'});
  };
  function showScene(index, keyboard = false) {
    active = (index + orders.length) % orders.length;
    hero.classList.toggle('instant', keyboard);
    frames.forEach((frame, i) => {
      frame.classList.toggle('current', i === active);
      frame.setAttribute('aria-hidden', String(i !== active));
    });
  }
  let story = 0;
  function selectOrder(index, keyboard = false) {
    showScene(index, keyboard);
    story = active;
    reports.forEach((report, i) => { report.hidden = i !== story; });
    choices.forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.slide) === story)));
    if (!keyboard) fade(reports[story], 8);
    scheduleScene();
  }
  let sceneTimer;
  let heroVisible = true;
  let keyboardNavigation = false;
  function scheduleScene() {
    clearTimeout(sceneTimer);
    if (reduced.matches || !heroVisible || document.hidden || menu.open || booking.open || viewer.open || (keyboardNavigation && hero.contains(document.activeElement))) return;
    sceneTimer = setTimeout(() => {
      showScene(active + 1);
      scheduleScene();
    }, 7500);
  }
  document.addEventListener('keydown', event => {
    if (['Tab','ArrowLeft','ArrowRight'].includes(event.key)) {
      keyboardNavigation = true;
      scheduleScene();
    }
  }, true);
  document.addEventListener('pointerdown', () => {
    keyboardNavigation = false;
    scheduleScene();
  }, {capture:true, passive:true});
  hero.addEventListener('focusin', scheduleScene);
  hero.addEventListener('focusout', () => setTimeout(scheduleScene, 0));
  menu.addEventListener('close', scheduleScene);
  toggle.addEventListener('click', scheduleScene);
  document.addEventListener('visibilitychange', scheduleScene);
  reduced.addEventListener('change', scheduleScene);
  const sceneObserver = new IntersectionObserver(entries => {
    heroVisible = entries[0].isIntersecting;
    scheduleScene();
  });
  sceneObserver.observe(hero);
  choices.forEach(button => button.addEventListener('click', event => selectOrder(Number(button.dataset.slide),event.detail === 0)));
  $('.previous').addEventListener('click',event => selectOrder(active - 1,event.detail === 0));
  $('.next').addEventListener('click',event => selectOrder(active + 1,event.detail === 0));
  all('[data-story]').forEach(link => link.addEventListener('click', () => selectOrder(Number(link.dataset.story))));
  function handleKeys(event) {
    if (event.altKey || event.ctrlKey || event.metaKey || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const from = event.target.matches('[data-slide]') ? story : active;
    selectOrder(from + (event.key === 'ArrowLeft' ? -1 : 1),true);
    if (event.target.matches('[data-slide]')) choices[story].focus({preventScroll:true});
  }
  hero.addEventListener('keydown',handleKeys);
  $('.index').addEventListener('keydown',handleKeys);

  function onSwipe(surface, move) {
    let start = null;
    surface.addEventListener('pointerdown', event => {
      if (!event.isPrimary) { start=null; return; }
      if (event.pointerType==='mouse' || event.target.closest('a,button')) return;
      start={id:event.pointerId,x:event.clientX,y:event.clientY,t:event.timeStamp};
    });
    surface.addEventListener('pointerup',event => {
      if (!start || event.pointerId!==start.id) return;
      const dx=event.clientX-start.x, dy=event.clientY-start.y;
      const speed=Math.abs(dx)/Math.max(1,event.timeStamp-start.t);
      start=null;
      if (Math.abs(dx)>Math.abs(dy)*1.65 && (Math.abs(dx)>48 || (Math.abs(dx)>23 && speed>.32))) {
        move(dx<0 ? 1 : -1);
      }
    });
    surface.addEventListener('pointercancel',()=>{ start=null; });
  }
  onSwipe(hero, direction => selectOrder(active + direction));
  onSwipe($('.viewer-photo'), showPhoto);


  const grid = $('#gallery-photos');
  const cards = all('.gallery-card');
  const filters = all('[data-filter]');
  const more = $('.gallery-more');
  const narrowGallery = matchMedia('(max-width:760px)');
  let filtered = cards;
  let expanded = false;
  let resizing;
  let opener;
  let chosen = 0;
  let imageRequest = 0;

  function stopResize() {
    if (!resizing) return;
    cancelAnimationFrame(resizing.frame);
    resizing.listeners.abort();
    resizing = null;
    grid.style.removeProperty('height');
    document.documentElement.classList.remove('gallery-resizing');
  }

  function renderGallery(open, animate = false, keyboard = false) {
    const start = grid.getBoundingClientRect().height;
    const buttonTop = more.getBoundingClientRect().top;
    stopResize();
    const batch = narrowGallery.matches ? 4 : 6;
    expanded = open && filtered.length > batch;
    const visible = expanded ? filtered : filtered.slice(0, batch);
    const previous = cards.filter(card => !card.hidden);
    cards.forEach(card => {
      card.hidden = !visible.includes(card);
      card.inert = card.hidden;
    });
    more.hidden = filtered.length <= batch;
    more.setAttribute('aria-expanded', String(expanded));
    more.firstElementChild.textContent = expanded ? 'Показать меньше' : 'Показать ещё';
    const end = grid.getBoundingClientRect().height;
    const restoreFocus = () => {
      if (keyboard && expanded && document.activeElement === more) filtered[batch].focus({preventScroll:true});
    };
    if (!animate) return;

    // Keep the collapse button in reach as the rows above it disappear.
    let anchor = !expanded;
    function alignButton() {
      if (!anchor) return;
      const delta = more.getBoundingClientRect().top - buttonTop;
      if (Math.abs(delta) < .5) return;
      if (lenis) {
        lenis.resize();
        lenis.scrollTo(window.scrollY + delta, {immediate:true});
      } else {
        window.scrollBy({top:delta, behavior:'instant'});
      }
    }
    if (reduced.matches || Math.abs(end - start) < 1) {
      alignButton();
      restoreFocus();
      return;
    }
    previous.forEach(card => { card.hidden = false; });
    const listeners = new AbortController();
    const resize = resizing = {listeners, frame:0};
    for (const event of ['wheel','touchstart','pointerdown','keydown']) {
      window.addEventListener(event, () => { anchor = false; }, {once:true, passive:true, capture:true, signal:listeners.signal});
    }
    document.documentElement.classList.add('gallery-resizing');
    grid.style.height = start + 'px';
    const began = performance.now();
    function draw(now) {
      const t = Math.min(1, (now - began) / 400);
      grid.style.height = (end + (start - end) * (1 - t) ** 3) + 'px';
      alignButton();
      if (t < 1) {
        resize.frame = requestAnimationFrame(draw);
      } else {
        cards.forEach(card => { card.hidden = !visible.includes(card); });
        stopResize();
        lenis?.resize();
        restoreFocus();
      }
    }
    resize.frame = requestAnimationFrame(draw);
  }

  $('.gallery-filters').hidden = false;
  filters.forEach(button => button.addEventListener('click', () => {
    filters.forEach(filter => filter.setAttribute('aria-pressed', String(filter === button)));
    filtered = button.dataset.filter === 'all' ? cards : cards.filter(card => card.dataset.category === button.dataset.filter);
    renderGallery(false);
    lenis?.resize();
  }));
  more.addEventListener('click', event => renderGallery(!expanded, true, event.detail === 0));
  narrowGallery.addEventListener('change', () => renderGallery(expanded));
  window.addEventListener('resize', () => { if (resizing) renderGallery(expanded); });
  renderGallery(false);

  function showPhoto(step = 0) {
    const count = filtered.length;
    chosen = (chosen + step + count) % count;
    const card = filtered[chosen];
    const request = ++imageRequest;
    const slot = $('.viewer-photo');
    const image = new Image();
    image.alt = card.querySelector('img').alt;
    image.src = card.href;
    if (!viewer.open) slot.replaceChildren(image);
    const display = () => {
      if (request !== imageRequest) return;
      slot.replaceChildren(image);
      if (step && !reduced.matches) image.animate([{opacity:.55},{opacity:1}], {duration:160});
    };
    image.decode().then(display, display);
    $('.viewer-count').textContent = (chosen + 1) + ' / ' + count;
    $('.viewer-title').textContent = card.querySelector('b').textContent;
    for (const offset of [-1, 1]) {
      const preload = new Image();
      preload.src = filtered[(chosen + offset + count) % count].href;
    }
  }

  cards.forEach(card => {
    card.setAttribute('aria-haspopup','dialog');
    card.setAttribute('aria-controls', viewer.id);
    card.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = card;
      chosen = filtered.indexOf(card);
      showPhoto();
      viewer.showModal();
      viewer.append(cursor);
      cursor.classList.remove('on');
      lenis?.stop();
      scheduleScene();
    });
  });
  $('.viewer-prev').addEventListener('click', () => showPhoto(-1));
  $('.viewer-next').addEventListener('click', () => showPhoto(1));
  $('.viewer-close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    showPhoto(event.key === 'ArrowLeft' ? -1 : 1);
  });
  viewer.addEventListener('close', () => {
    document.body.append(cursor);
    cursor.classList.remove('on');
    lenis?.start();
    opener?.focus({preventScroll:true});
    scheduleScene();
  });

  const form = $('#order');
  const car = $('#car'), budget = $('#budget'), details = $('#details');
  const markets = all('input[name="market"]');
  const draft = $('#draft'), notice = $('.notice');
  const chat = $('#write');
  const recipient = form.getAttribute('action');
  const format = new Intl.NumberFormat('ru-RU');
  const digits = value => value.replace(/\D/g,'').slice(0,10);
  function message(model, origin, money, note) {
    const lines=['Здравствуйте! Хочу заказать автомобиль с доставкой в Москву.'];
    if (model) lines.push('Интересует '+(model==='Универсал'?'универсал':model)+'.');
    if (origin==='Европа') lines.push('Рассматриваю варианты из Европы.');
    if (origin==='Южная Корея') lines.push('Рассматриваю варианты из Южной Кореи.');
    if (!model && origin==='Любой рынок') lines.push('Помогите подобрать модель и страну покупки.');
    if (money) lines.push('Бюджет с доставкой до '+format.format(money)+' ₽.');
    if (note) lines.push(note);
    lines.push('Подскажите, пожалуйста, сроки и полную стоимость с учётом доставки и оформления.');
    return lines.join('\n');
  }
  function updateMessage() {
    const origin=markets.find(i=>i.checked).value;
    const text=message(car.value.trim(),origin,Number(digits(budget.value)),details.value.trim());
    draft.textContent=text;
    chat.href=recipient+'?text='+encodeURIComponent(text);
    notice.textContent='';
  }
  budget.addEventListener('input', () => {
    const amount=Number(digits(budget.value));
    budget.value=amount ? format.format(amount) : '';
  });
  form.addEventListener('input',updateMessage);
  form.addEventListener('change',updateMessage);
  // The reset event fires before the browser restores the initial field values.
  form.addEventListener('reset',()=>setTimeout(updateMessage,0));
  form.addEventListener('submit',event=>{
    event.preventDefault();
    updateMessage();
    chat.click();
  });
  all('[data-pick]').forEach(link=>link.addEventListener('click',()=>{
    const order = orders[Number(link.dataset.pick)];
    car.value=order.car;
    markets.forEach(item=>{ item.checked=(item.value===order.market); });
    if (!details.value.trim() || orders.some(item=>item.wish===details.value)) details.value=order.wish;
    updateMessage();
  }));
  all('[data-market]').forEach(link => link.addEventListener('click', () => {
    markets.forEach(input => { input.checked = input.value === link.dataset.market; });
    updateMessage();
  }));
  $('#copy-message').addEventListener('click',async()=>{
    try {
      await navigator.clipboard.writeText(draft.textContent);
      notice.textContent='Сообщение скопировано';
    } catch {
      const range=document.createRange();
      range.selectNodeContents(draft);
      const selection=window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      notice.textContent='Текст выделен. Выберите «Копировать».';
    }
  });
  updateMessage();
  window.addEventListener('pageshow',updateMessage);

  const voices = $('.voices');
  const reviewCards = [...voices.children];
  const back = $('#review-back');
  const next = $('#review-next');
  const syncReviews = () => {
    back.disabled = voices.scrollLeft <= 2;
    next.disabled = voices.scrollLeft >= voices.scrollWidth - voices.clientWidth - 2;
  };
  function moveReview(direction) {
    const positions = reviewCards.map(card => card.offsetLeft - reviewCards[0].offsetLeft);
    const target = direction > 0
      ? positions.find(left => left > voices.scrollLeft + 3)
      : positions.reverse().find(left => left < voices.scrollLeft - 3);
    if (target !== undefined) voices.scrollTo({left:target, behavior:reduced.matches ? 'instant' : 'smooth'});
  }
  back.addEventListener('click', () => moveReview(-1));
  next.addEventListener('click', () => moveReview(1));
  voices.addEventListener('scroll', syncReviews, {passive:true});
  voices.addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    moveReview(event.key === 'ArrowRight' ? 1 : -1);
  });
  new ResizeObserver(syncReviews).observe(voices);
  syncReviews();

  // Centre on the office at every zoom; only request tiles inside the viewport.
  const map=$('#map'), tiles=$('.tiles'), status=$('.map-status');
  const house=$('#show-house'), showMap=$('#show-map');
  const [plus,minus]=all('.zooms button');
  const lat=55.822505, lon=37.517713;
  let zoom=16, generation=0;
  function showHouse() {
    generation++;
    map.hidden=true;
    house.setAttribute('aria-pressed','true');
    showMap.setAttribute('aria-pressed','false');
    status.textContent='';
  }
  function drawMap() {
    if (showMap.getAttribute('aria-pressed')!=='true') return;
    const width=map.parentElement.clientWidth;
    const height=map.parentElement.clientHeight;
    const id=++generation;
    const scale=2**zoom;
    const x0=Math.round((lon+180)/360*scale*256-width/2);
    const y0=Math.round((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)*scale*128-height/2);
    const batch=[], images=[];
    for(let x=Math.floor(x0/256);x*256<x0+width;x++){
      for(let y=Math.floor(y0/256);y*256<y0+height;y++){
        const image=new Image(256,256);
        image.alt='';
        image.style.left=(x*256-x0)+'px';
        image.style.top=(y*256-y0)+'px';
        images.push(image);
        batch.push(new Promise((resolve,reject)=>{
          image.onload=resolve;
          image.onerror=reject;
          image.src='https://tile.openstreetmap.org/'+zoom+'/'+x+'/'+y+'.png';
        }));
      }
    }
    status.textContent='Загружаем карту…';
    plus.disabled=zoom>=18;
    minus.disabled=zoom<=13;
    Promise.allSettled(batch).then(results=>{
      if (id!==generation) return;
      tiles.replaceChildren(...images.filter((_, i) => results[i].status === 'fulfilled'));
      map.hidden=false;
      status.textContent = results.some(result => result.status === 'rejected')
        ? 'Часть карты не загрузилась. Откройте маршрут или адрес в 2ГИС.' : '';
    });
  }
  showMap.addEventListener('click',()=>{
    if(showMap.getAttribute('aria-pressed')==='true') return;
    map.hidden=false;
    house.setAttribute('aria-pressed','false');
    showMap.setAttribute('aria-pressed','true');
    drawMap();
  });
  house.addEventListener('click',showHouse);
  $('.foot-address').addEventListener('click', () => {
    if (map.hidden) showMap.click();
  });
  function setZoom(delta){
    const next=Math.min(18,Math.max(13,zoom+delta));
    if(next===zoom) return;
    zoom=next;
    drawMap();
  }
  plus.addEventListener('click',()=>setZoom(1));
  minus.addEventListener('click',()=>setZoom(-1));
  map.addEventListener('keydown',event=>{
    if(['+','=','-'].includes(event.key)){
      event.preventDefault();
      setZoom(event.key==='-'?-1:1);
    }
  });
  drawMap();
  let resize;
  window.addEventListener('resize',()=>{
    if(showMap.getAttribute('aria-pressed')!=='true') return;
    clearTimeout(resize);
    resize=setTimeout(drawMap,180);
  });
})();
