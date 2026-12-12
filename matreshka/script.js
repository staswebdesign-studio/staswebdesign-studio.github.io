(function () {
  'use strict';
  var WA = 'https://wa.me/79141896999?text=';
  var root = document.documentElement;
  var fmt = function (n) { return n.toLocaleString('ru-RU').replace(/ |\s/g, ' ') + ' ₽'; };

  /* Плавная прокрутка */
  var lenis = null;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (window.Lenis && !reduce) {
    lenis = new window.Lenis({ lerp: 0.1, wheelMultiplier: 0.9 });
    var raf = function (t) { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
  var scrollToEl = function (el) {
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: -76, duration: 1.2 });
    else el.scrollIntoView({ behavior: 'smooth' });
  };

  /* Запись в WhatsApp с готовым текстом */
  document.querySelectorAll('.js-book').forEach(function (a) {
    var msg = a.getAttribute('data-msg') || 'Здравствуйте! Хочу записаться в «Матрёшку».';
    a.href = WA + encodeURIComponent(msg);
    a.target = '_blank';
    a.rel = 'noopener';
  });

  /* Шапка и меню */
  var hdr = document.querySelector('.hdr');
  var fab = document.querySelector('.fab');
  var finalSec = document.querySelector('.final');
  var onScroll = function () {
    var y = window.scrollY;
    hdr.classList.toggle('is-scrolled', y > 10);
    if (fab) {
      var fr = finalSec.getBoundingClientRect().top;
      fab.classList.toggle('is-hidden', y < 500 || fr < window.innerHeight);
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var burger = document.querySelector('.burger');
  var mnav = document.querySelector('.mnav');
  var setMenu = function (open) {
    if (open) mnav.scrollTop = 0;
    root.classList.toggle('scroll-locked', open);
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    mnav.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (lenis) { open ? lenis.stop() : lenis.start(); }
  };
  burger.addEventListener('click', function () { setMenu(!document.body.classList.contains('menu-open')); });

  window.matchMedia('(min-width: 1081px)').addEventListener('change', function (event) {
    if (event.matches && document.body.classList.contains('menu-open')) setMenu(false);
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && document.body.classList.contains('menu-open')) setMenu(false);
  });

  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (id.length < 2) return;
      var el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      if (document.body.classList.contains('menu-open')) {
        setMenu(false);
        setTimeout(function () { scrollToEl(el); }, 250);
      } else scrollToEl(el);
    });
  });

  /* Появление */
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.reveal').forEach(function (el, i) {
    var sib = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
    el.style.transitionDelay = Math.min(sib, 5) * 70 + 'ms';
    io.observe(el);
  });

  /* Подбор объёма */
  var VOL = [
    { name: 'Стрелка', price: 1500, desc: '<b>Стрелка.</b> Ресницы удлиняются к внешнему уголку и вытягивают взгляд к виску.' },
    { name: '2D', price: 1900, desc: '<b>2D.</b> Две тонкие ресницы на одну свою: заметно, но естественно. Чаще берут на каждый день.' },
    { name: '3D', price: 2400, desc: '<b>3D.</b> Пушистый взгляд, с которым можно забыть о туши.' },
    { name: '4D', price: 2900, desc: '<b>4D.</b> Самый плотный объём для тех, кто любит эффектные глаза.' }
  ];
  var cur = 1;
  var previews = document.querySelectorAll('.vol__preview img');
  var desc = document.querySelector('.vol__desc');
  var totalEl = document.querySelector('.js-total');
  var volBtn = document.querySelector('.js-vol-book');
  var adds = Array.prototype.slice.call(document.querySelectorAll('.chk input'));
  var update = function () {
    var sum = VOL[cur].price, extra = [];
    adds.forEach(function (c) { if (c.checked) { sum += +c.dataset.p; extra.push(c.dataset.add); } });
    totalEl.textContent = (extra.length ? 'от ' : '') + fmt(sum);
    var msg = 'Здравствуйте! Хочу записаться: наращивание ресниц, ' + VOL[cur].name + ' (' + fmt(VOL[cur].price).replace(/ /g, ' ') + ')';
    if (extra.length) msg += ' + ' + extra.join(', ');
    msg += '. Ориентир по сумме: ' + (extra.length ? 'от ' : '') + fmt(sum).replace(/ /g, ' ') + '. Подскажите свободное время.';
    volBtn.href = WA + encodeURIComponent(msg);
    volBtn.target = '_blank';
    volBtn.rel = 'noopener';
  };
  var setVol = function (v) {
    cur = v;
    document.querySelectorAll('.vol__doll').forEach(function (b) { b.setAttribute('aria-checked', +b.dataset.v === v ? 'true' : 'false'); });
    desc.innerHTML = VOL[v].desc;
    previews.forEach(function (img, index) {
      img.classList.toggle('is-on', index === v);
    });
    update();
  };
  document.querySelectorAll('.vol__doll').forEach(function (b) {
    b.addEventListener('click', function () { setVol(+b.dataset.v); });
  });
  adds.forEach(function (c) { c.addEventListener('change', update); });
  setVol(1);

  /* Вкладки цен */
  document.querySelectorAll('.tab').forEach(function (t) {
    t.addEventListener('click', function () {
      document.querySelectorAll('.tab').forEach(function (x) { x.classList.toggle('is-on', x === t); });
      document.querySelectorAll('.plist').forEach(function (p) { p.classList.toggle('is-on', p.dataset.panel === t.dataset.tab); });
    });
  });

  /* Галерея работ */
  var viewer = document.querySelector('.viewer');
  var stage = viewer.querySelector('.viewer__stage');
  var counter = viewer.querySelector('.viewer__count');
  var works = Array.from(document.querySelectorAll('.work'));
  var photos = works.map(function (button) { return button.querySelector('img'); });
  var current = 0;
  var startX, startY;

  function showPhoto(index, direction) {
    current = (index + photos.length) % photos.length;
    var previous = stage.lastElementChild;
    var photo = photos[current].cloneNode();
    photo.loading = 'eager';
    photo.draggable = false;
    stage.replaceChildren(photo);
    counter.textContent = (current + 1) + ' / ' + photos.length;
    photos[(current + 1) % photos.length].loading = 'eager';
    photos[(current + photos.length - 1) % photos.length].loading = 'eager';
    if (!previous || reduce || !direction) return;

    previous.setAttribute('aria-hidden', 'true');
    stage.prepend(previous);
    var timing = { duration: 400, easing: 'cubic-bezier(.22,.8,.24,1)' };
    var center = { transform: 'translateX(0)' };
    var outgoing = previous.animate([center, { transform: 'translateX(' + (-direction * 100) + '%)' }], timing);
    outgoing.onfinish = function () { previous.remove(); };
    photo.animate([{ transform: 'translateX(' + (direction * 100) + '%)' }, center], timing);
  }

  function step(direction) { showPhoto(current + direction, direction); }
  works.forEach(function (button, index) {
    button.addEventListener('click', function () {
      if (lenis) lenis.stop();
      root.classList.add('scroll-locked');
      showPhoto(index, 0);
      viewer.showModal();
    });
  });
  viewer.querySelector('.viewer__prev').addEventListener('click', function () { step(-1); });
  viewer.querySelector('.viewer__next').addEventListener('click', function () { step(1); });
  viewer.querySelector('.viewer__close').addEventListener('click', function () { viewer.close(); });
  viewer.addEventListener('click', function (event) {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener('close', function () {
    stage.replaceChildren();
    root.classList.remove('scroll-locked');
    if (lenis) lenis.start();
  });
  viewer.addEventListener('keydown', function (event) {
    if (event.key === 'ArrowLeft') step(-1);
    if (event.key === 'ArrowRight') step(1);
  });
  stage.addEventListener('pointerdown', function (event) {
    if (!event.isPrimary || event.button !== 0) return;
    startX = event.clientX;
    startY = event.clientY;
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointerup', function (event) {
    if (!stage.hasPointerCapture(event.pointerId)) return;
    var dx = event.clientX - startX;
    var dy = event.clientY - startY;
    if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
  });

  /* Плавные аккордеоны */
  document.querySelectorAll('.acc__item').forEach(function (d) {
    var sum = d.querySelector('summary'), body = d.querySelector('.acc__body');
    sum.addEventListener('click', function (e) {
      e.preventDefault();
      if (d.dataset.anim) return;
      d.dataset.anim = '1';
      if (d.open) {
        var h = body.offsetHeight;
        var a = body.animate([{ height: h + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 380, easing: 'cubic-bezier(.22,.8,.24,1)' });
        d.classList.add('is-closing');
        a.onfinish = function () { d.open = false; d.classList.remove('is-closing'); delete d.dataset.anim; };
      } else {
        d.open = true;
        var h2 = body.offsetHeight;
        var b = body.animate([{ height: '0px', opacity: 0 }, { height: h2 + 'px', opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.22,.8,.24,1)' });
        b.onfinish = function () { delete d.dataset.anim; };
      }
    });
  });

  /* Карта */
  var mapEl = document.getElementById('map');
  if (mapEl && window.L) {
    var ll = [48.417466, 135.107612];
    var map = L.map(mapEl, { center: window.innerWidth < 820 ? [48.4171, 135.1083] : [48.4174, 135.1092], zoom: 16, scrollWheelZoom: false, dragging: !L.Browser.mobile, tap: false, attributionControl: true });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
    var icon = L.icon({ iconUrl: 'img/matreshka.webp', className: 'map-pin', iconSize: [52, 67], iconAnchor: [26, 67] });
    L.marker(ll, { icon: icon, alt: 'Матрёшка' }).addTo(map);
    map.attributionControl.setPrefix(false);
  }

  /* Курсор */
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var c = document.querySelector('.cursor');
    var dot = c.querySelector('.cursor__dot'), ring = c.querySelector('.cursor__ring');
    var mx = -100, my = -100, rx = -100, ry = -100;
    window.addEventListener('mousemove', function (e) {
      if (!e.clientX && !e.clientY) return;
      if (mx < -50) { rx = e.clientX; ry = e.clientY; } mx = e.clientX; my = e.clientY; c.classList.remove('is-off');
      dot.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
      var t = e.target;
      var link = t.closest && t.closest('a,button,label,summary');
      var photo = !link && t.closest && t.closest('.work,.svc__img,.team__photo,.chair__main,.chair__small,.gift__img,.nest');
      c.classList.toggle('is-link', !!link);
      c.classList.toggle('is-photo', !!photo);
    }, { passive: true });
    document.addEventListener('mouseleave', function () { c.classList.add('is-off'); });
    document.addEventListener('mouseenter', function () { c.classList.remove('is-off'); });
    var loop = function () {
      rx += (mx - rx) * 0.2; ry += (my - ry) * 0.2;
      ring.style.transform = 'translate(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px)';
      requestAnimationFrame(loop);
    };
    loop();
  }
})();
