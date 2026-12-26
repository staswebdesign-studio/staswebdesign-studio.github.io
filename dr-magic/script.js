(() => {
  'use strict';
  const one = (selector, parent = document) => parent.querySelector(selector);
  const all = (selector, parent = document) => Array.from(parent.querySelectorAll(selector));
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const motion = () => !reduced.matches && !root.classList.contains('key-mode');
  const pad = number => String(number).padStart(2, '0');
  const cycle = (index, length) => (index + length) % length;
  document.addEventListener('keydown', () => root.classList.add('key-mode'), true);
  document.addEventListener('pointerdown', () => root.classList.remove('key-mode'), true);

  function reveal(element, shift = 0) {
    if (!motion() || !element.animate) return;
    element.getAnimations().forEach(animation => animation.cancel());
    element.animate([
      {opacity: .25, transform: 'translateX(' + shift + 'px)'},
      {opacity: 1, transform: 'none'}
    ], {duration: 270, easing: 'cubic-bezier(.23,1,.32,1)'});
  }

  // Horizontal gestures leave page scrolling and pinch zoom to the browser.
  function swipe(area, move) {
    let origin;
    area.addEventListener('pointerdown', event => {
      origin = null;
      if (!event.isPrimary || event.button !== 0 || event.target.closest('a, button')) return;
      origin = {x: event.clientX, y: event.clientY, id:event.pointerId};
      area.setPointerCapture(event.pointerId);
    });
    area.addEventListener('pointercancel', () => origin = null);
    area.addEventListener('pointerup', event => {
      if (!origin || origin.id !== event.pointerId) return;
      const dx = event.clientX - origin.x, dy = event.clientY - origin.y;
      origin = null;
      if (Math.abs(dx) >= 38 && Math.abs(dx) > Math.abs(dy)*1.35) move(dx < 0 ? 1 : -1);
    });
  }

  function controls(container, move) {
    all('[data-step]', container).forEach(button => {
      button.addEventListener('click', () => move(Number(button.dataset.step)));
    });
    container.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    });
    const surface = one('[data-swipe]', container);
    if (surface) swipe(surface, move);
  }

  const menu = one('#menu');
  const burger = one('[data-ares-menu]');
  const booking = one('#booking');
  const viewer = one('#viewer');
  let activeDialog, returnTo, savedY;

  function openDialog(dialog, trigger) {
    if (activeDialog) closeDialog(activeDialog);
    savedY = scrollY;
    returnTo = trigger;
    activeDialog = dialog;
    const originalWidth = root.clientWidth;
    document.body.style.top = -savedY + 'px';
    document.body.style.width = originalWidth + 'px';
    document.body.classList.add('locked');
    if (dialog === menu) burger.setAttribute('aria-expanded', 'true');
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  function closeDialog(dialog) {
    if (activeDialog !== dialog) return;
    if (dialog.open) dialog.close();
    if (dialog === menu) burger.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('locked');
    document.body.style.removeProperty('top');
    document.body.style.removeProperty('width');
    window.scrollTo({top:savedY,behavior:'instant'});
    if (returnTo && returnTo.isConnected) returnTo.focus({preventScroll:true});
    activeDialog = returnTo = null;
  }

  all('dialog').forEach(dialog => {
    one('[data-close],[data-ares-close]',dialog).addEventListener('click', () => closeDialog(dialog));
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      closeDialog(dialog);
    });
    dialog.addEventListener('close', () => {
      if (!dialog.open) closeDialog(dialog);
    });
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (dialog === viewer || event.clientX < r.left || event.clientX > r.right ||
          event.clientY < r.top || event.clientY > r.bottom) closeDialog(dialog);
    });
  });
  burger.addEventListener('click', () => openDialog(menu,burger));
  all('a:not([data-book])',menu).forEach(link => {
    link.addEventListener('click', () => closeDialog(menu));
  });
  window.addEventListener('resize', () => {
    if (!activeDialog) return;
    document.body.style.width = root.clientWidth + 'px';
    if (activeDialog === menu && getComputedStyle(burger).display === 'none') closeDialog(menu);
  });
  window.addEventListener('pagehide', () => { if (activeDialog) closeDialog(activeDialog); });

  const topic = one('#topic');
  const chatLinks = all('[data-channel]');
  function updateMessage() {
    const chosen = topic.value;
    const text = chosen ?
      'Здравствуйте! Хочу записаться на консультацию в Dr. Magic. Меня интересует тема «' + chosen +
      '». Подскажите, пожалуйста, стоимость консультации и процедуры, а также ближайшее свободное время.' :
      'Здравствуйте! Хочу записаться на консультацию в Dr. Magic. Подскажите, пожалуйста, стоимость консультации и ближайшее свободное время.';
    one('.prepared').textContent = text;
    chatLinks.forEach(link => {
      const base = link.dataset.channel === 'wa' ? 'https://wa.me/79933492981' : 'https://t.me/dr_magic_top';
      link.href = base + '?text=' + encodeURIComponent(text);
    });
  }
  one('#request').addEventListener('submit',event => event.preventDefault());
  topic.addEventListener('change',updateMessage);
  all('[data-book]').forEach(link => {
    link.addEventListener('click',event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !booking.showModal) return;
      event.preventDefault();
      const fromMenu = menu.contains(link);
      if (fromMenu) closeDialog(menu);
      topic.value = link.dataset.book;
      updateMessage();
      openDialog(booking,fromMenu ? burger : link);
    });
  });

  const showcase = one('.showcase');
  const slides = all('.slides img',showcase);
  let place = 0;
  controls(showcase, delta => {
    const old = place;
    place = cycle(place+delta, slides.length);
    slides.forEach((image, i) => {
      image.classList.toggle('beneath',i === old);
      image.classList.toggle('showing',i === place);
      image.setAttribute('aria-hidden',String(i !== place));
    });
    // The aperture opens from the position of the patient's hand mirror.
    const current = slides[place];
    slides.forEach(image => image.getAnimations?.().forEach(a => a.cancel()));
    if (motion() && current.animate) {
      current.animate([
        {clipPath:'circle(3% at 55% 52%)', opacity:.35},
        {clipPath:'circle(79% at 55% 52%)', opacity:1}
      ], {duration:540, easing:'cubic-bezier(.22,.68,.22,1)'});
    }
    one('.count span',showcase).textContent = pad(place+1);
    one('#place-name').textContent = slides[place].alt;
  });

  const reviews = one('#reviews');
  const quotes = all('.review',reviews);
  quotes.forEach((quote,i) => {
    quote.hidden = i !== 0;
    quote.classList.toggle('long',one('blockquote',quote).textContent.length > 245);
  });
  let currentReview = 0;
  controls(reviews, delta => {
    const onScore = quotes[currentReview].contains(document.activeElement);
    quotes[currentReview].hidden = true;
    currentReview = cycle(currentReview+delta,quotes.length);
    const next = quotes[currentReview];
    next.hidden = false;
    one('.count span',reviews).textContent = pad(currentReview+1);
    if (onScore) one('.score',next).focus();
    reveal(next,delta*12);
  });

  const works = one('.works');
  const cases = all('.case',works);
  function shiftWorks(delta) {
    const focused = cases.indexOf(document.activeElement);
    if (focused !== -1 && root.classList.contains('key-mode')) {
      cases[cycle(focused + delta, cases.length)].focus();
      return;
    }
    const limit = works.scrollWidth - works.clientWidth;
    const stride = cases[1].offsetLeft - cases[0].offsetLeft;
    const pos = works.scrollLeft;
    let left = (Math.round(pos / stride) + delta) * stride;
    if (delta > 0 && pos >= limit - 2) left = 0;
    if (delta < 0 && pos <= 2) left = limit;
    works.scrollTo({left,behavior:motion() ? 'smooth' : 'instant'});
  }
  controls(one('#results'), shiftWorks);
  let currentCase = 0;
  const largePhoto = one('.large-photo');
  function showCase(index, delta) {
    currentCase = cycle(index,cases.length);
    const item = cases[currentCase];
    const image = one('img',item).cloneNode();
    image.loading = 'eager';
    largePhoto.replaceChildren(image);
    one('#caption').textContent = one('.case-name',item).textContent +
        ' (' + (currentCase+1) + ' из ' + cases.length + ')';
    if (delta) reveal(image,delta*12);
    for (const neighbour of [currentCase-1, currentCase+1]) {
      one('img',cases[cycle(neighbour,cases.length)]).loading = 'eager';
    }
  }
  cases.forEach((item,i) => {
    item.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !viewer.showModal) return;
      event.preventDefault();
      showCase(i,0);
      openDialog(viewer,item);
    });
  });
  controls(viewer,delta => showCase(currentCase+delta,delta));

  function loadMap() {
    const directions = one('.directions');
    const mapNode = one('#map');
    if (!window.L || !mapNode) return;
    const point = [55.727081,37.52526];
    const map = L.map(mapNode, {
      scrollWheelZoom:false, dragging:!L.Browser.mobile,
      zoomAnimation:!reduced.matches, fadeAnimation:!reduced.matches,
      markerZoomAnimation:!reduced.matches, attributionControl:false, zoomControl:false
    }).setView(point,16);
    L.control.zoom({zoomInTitle:'Приблизить',zoomOutTitle:'Отдалить'}).addTo(map);
    L.control.attribution({prefix:false}).addTo(map);
    const marker = L.divIcon({
      html:'<img src="favicon.svg" alt="">',className:'map-icon',
      iconSize:[56,64],iconAnchor:[28,64],tooltipAnchor:[0,-68]
    });
    L.marker(point, {icon:marker,title:'Dr. Magic, улица Пырьева, 9 к1',keyboard:false})
      .addTo(map).bindTooltip('<strong>Dr. Magic</strong>ул. Пырьева, 9 к1',{
        permanent:true,direction:'top',opacity:1,className:'map-label'
      });
    const tileLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
      maxZoom:19, minZoom:11, attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    });
    const viewSwitch = one('.view-switch');
    function setView(mode) {
      directions.classList.toggle('entrance',mode === 'door');
      mapNode.inert = mode === 'door';
      all('[data-view]',viewSwitch).forEach(btn => btn.setAttribute('aria-pressed',String(btn.dataset.view === mode)));
      if (mode === 'map') map.invalidateSize({animate:false});
    }
    all('[data-view]',viewSwitch).forEach(btn => {
      btn.addEventListener('click', () => setView(btn.dataset.view));
    });
    mapNode.inert = true;
    tileLayer.once('tileload', () => {
      directions.classList.add('ready');
      viewSwitch.hidden = false;
      setView('map');
    });
    tileLayer.once('load', () => {
      // Leaflet still reads the map after dispatching 'load'.
      queueMicrotask(() => {
        if (!directions.classList.contains('ready')) map.remove();
      });
    });
    tileLayer.addTo(map);
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      loadMap();
    },{rootMargin:'380px'});
    observer.observe(one('.directions'));
  } else loadMap();
})();
