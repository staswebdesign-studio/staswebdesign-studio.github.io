(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var NS = 'http://www.w3.org/2000/svg';
  var fmt = function (n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); };
  var el = function (tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  var WA = 'https://wa.me/79940960096?text=';

  /* ---------- final strands ---------- */
  var fs = $('#finalStrands');
  if (fs) {
    var cols = ['#5e3d2e', '#8f5d3e', '#c79d6a', '#d8cdba', '#3b2c2e', '#ecb9c9', '#c56a3c'];
    for (var i = 0; i < 64; i++) {
      var x = 12 + i * (1176 / 63);
      var h = 40 + ((i * 37) % 90);
      el('path', { d: 'M' + x + ' 0 C' + (x - 1) + ' ' + h * .5 + ' ' + (x + 2) + ' ' + h * .8 + ' ' + (x + 1) + ' ' + h, stroke: cols[i % cols.length], 'stroke-width': 4, 'stroke-linecap': 'round', fill: 'none', opacity: .45 }, fs);
    }
  }

  /* ---------- prices ---------- */
  var CATS = [
    ['ext', 'Наращивание'], ['color', 'Окрашивание'], ['care', 'Уход и восстановление'], ['cut', 'Стрижки'], ['other', 'Покупка волос, сертификаты']
  ];
  var P = {
    ext: [
      ['Консультация', 'Оценка плотности и структуры волос, подбор прядей, 30 минут', 'бесплатно'],
      ['Горячее наращивание (капсульное)', 'Цена за прядь, около 3 часов', 'от 40 ₽'],
      ['Коррекция горячего наращивания', 'Цена за прядь, от 100 прядей от 50 ₽', 'от 65 ₽'],
      ['Снятие наращённых волос', 'Цена за прядь', '10 ₽'],
      ['Снятие наращённых волос от другого мастера', 'Цена за прядь', '15 ₽'],
      ['Капсуляция донорских прядей', 'Цена за прядь', 'от 10 ₽'],
      ['Цветные пряди', 'Цена за прядь', 'от 200 ₽'],
      ['Распутывание колтунов', '', 'от 700 до 900 ₽'],
      ['Кератиновое выпрямление донорских волос', '', 'от 3 000 ₽'],
      ['Тонирование наращённых волос', '', 'от 3 000 ₽'],
      ['Окрашивание донорских волос', 'Подбор оттенка донорских прядей под ваш цвет', 'от 3 500 ₽']
    ],
    color: [
      ['Консультация перед окрашиванием', '', 'бесплатно'],
      ['Окрашивание тон в тон, корни 2 или 3 см', '', 'от 2 500 ₽'],
      ['Окрашивание тон в тон, до плеч', '', 'от 3 500 ₽'],
      ['Окрашивание тон в тон, ниже плеч', '', 'от 4 500 ₽'],
      ['Окрашивание тон в тон, по лопатки', '', 'от 5 500 ₽'],
      ['Окрашивание тон в тон, по талию', '', 'от 7 000 ₽'],
      ['Окрашивание тон в тон, по поясницу', '', 'от 8 500 ₽'],
      ['Тонирование волос', '', 'от 2 500 ₽'],
      ['Осветление волос (total blonde)', 'Равномерный светлый оттенок по всей длине', 'от 2 800 ₽'],
      ['Скрытое окрашивание', 'Цветные пряди спрятаны под основной цвет', 'от 3 500 ₽'],
      ['Мелирование, техника вуаль', '', 'от 5 000 ₽'],
      ['Сложное окрашивание', 'Многотональная техника с мягкими переходами', 'от 6 000 ₽'],
      ['Мелирование волос', '', 'от 7 000 ₽'],
      ['Смывка тёмного цвета и окрашивание тон в тон', '', 'от 8 000 ₽'],
      ['Окрашивание в технике AirTouch', 'Воздушные переходы и естественное сияние', 'от 9 000 ₽']
    ],
    care: [
      ['Кератиновое выпрямление, чёлка', '', '1 700 ₽'],
      ['Кератиновое выпрямление, до плеч', '', 'от 5 000 ₽'],
      ['Кератиновое выпрямление, ниже плеч', '', 'от 6 000 ₽'],
      ['Кератиновое выпрямление, по лопатки', '', 'от 7 000 ₽'],
      ['Кератиновое выпрямление, по талию', '', 'от 8 500 ₽'],
      ['Кератиновое выпрямление, по поясницу', '', 'от 10 000 ₽'],
      ['Ботокс для волос, до плеч', '', 'от 5 000 ₽'],
      ['Ботокс для волос, ниже плеч', '', 'от 6 000 ₽'],
      ['Ботокс для волос, по лопатки', '', 'от 7 000 ₽'],
      ['Ботокс для волос, по талию', '', 'от 8 500 ₽'],
      ['Ботокс для волос, по поясницу', '', 'от 10 000 ₽'],
      ['Коллагеновое восстановление волос', 'Для повреждённых и истончённых волос', 'от 2 500 ₽'],
      ['Коллаген и подравнивание', 'Комплекс', 'от 3 300 ₽'],
      ['Коллаген и пилинг кожи головы, до плеч', '', 'от 3 500 ₽'],
      ['Коллаген и пилинг кожи головы, ниже плеч', '', 'от 4 000 ₽'],
      ['Коллаген и пилинг кожи головы, по лопатки', '', 'от 4 500 ₽'],
      ['Коллаген и пилинг кожи головы, по талию', '', 'от 6 000 ₽'],
      ['Коллаген и пилинг кожи головы, по поясницу', '', 'от 7 500 ₽'],
      ['Холодное восстановление', 'Глубокий уход без высоких температур', 'от 3 500 ₽'],
      ['Уходовое мытьё и укладка', '', 'от 2 000 ₽']
    ],
    cut: [
      ['Подравнивание волос', 'Обновление кончиков без изменения формы и длины', '800 ₽'],
      ['Стрижка женская, до плеч', 'С учётом типа лица, структуры и густоты', '1 500 ₽'],
      ['Стрижка женская, ниже плеч', '', '2 000 ₽']
    ],
    other: [
      ['Покупка волос', 'Пришлите фото волос в WhatsApp, назовём цену', 'от 5 000 до 100 000 ₽'],
      ['Подарочный сертификат', 'На любую услугу студии', '1 000 ₽'],
      ['Подарочный сертификат', '', '2 000 ₽'],
      ['Подарочный сертификат', '', '5 000 ₽']
    ]
  };
  var tabsEl = $('#plTabs'), listEl = $('#plList'), search = $('#plSearch');
  var cur = 'ext';
  function renderPrices() {
    var q = (search.value || '').trim().toLowerCase();
    var html = '';
    var cats = q ? CATS : CATS.filter(function (c) { return c[0] === cur; });
    var found = 0;
    cats.forEach(function (c) {
      var rows = P[c[0]].filter(function (r) { return !q || (r[0] + ' ' + r[1]).toLowerCase().indexOf(q) > -1; });
      if (!rows.length) return;
      found += rows.length;
      html += '<div class="pl__group">' + c[1] + '</div>';
      rows.forEach(function (r) {
        html += '<div class="pl__row"><div><b>' + r[0] + '</b>' + (r[1] ? '<small>' + r[1] + '</small>' : '') + '</div><span>' + r[2].replace(/ (?=\d{3}\b)/g, ' ') + '</span></div>';
      });
    });
    listEl.innerHTML = found ? html : '<p class="pl__empty">Ничего не нашлось. Попробуйте другое слово или напишите в WhatsApp.</p>';
    $$('.pl__tab', tabsEl).forEach(function (b) { b.classList.toggle('on', !q && b.dataset.c === cur); b.setAttribute('aria-selected', !q && b.dataset.c === cur); });
  }
  if (tabsEl) {
    CATS.forEach(function (c) {
      var b = document.createElement('button');
      b.className = 'pl__tab'; b.dataset.c = c[0]; b.setAttribute('role', 'tab');
      b.innerHTML = c[1] + '<span>' + P[c[0]].length + '</span>';
      b.addEventListener('click', function () { cur = c[0]; search.value = ''; renderPrices(); });
      tabsEl.appendChild(b);
    });
    search.addEventListener('input', renderPrices);
    renderPrices();
    $$('[data-tab]').forEach(function (a) { a.addEventListener('click', function () { cur = a.dataset.tab; search.value = ''; renderPrices(); }); });
  }

  /* ---------- calculator ---------- */
  var st = { mode: 'ext', n: 100, rm: 0, color: 0 };
  var range = $('#n');
  function calc() {
    var rate = st.mode === 'ext' ? 40 : (st.n >= 100 ? 50 : 65);
    var lines = [];
    lines.push([(st.mode === 'ext' ? 'Наращивание' : 'Коррекция') + ', ' + st.n + ' × ' + rate + ' ₽', st.n * rate]);
    if (st.mode === 'ext' && st.rm) lines.push(['Снятие старых прядей, ' + st.n + ' × ' + st.rm + ' ₽', st.n * st.rm]);
    $$('.js-add').forEach(function (c) { if (c.checked) lines.push([c.dataset.name, +c.dataset.p]); });
    if (st.color) lines.push(['Цветные пряди, ' + st.color + ' × 200 ₽', st.color * 200]);
    var total = lines.reduce(function (s, l) { return s + l[1]; }, 0);
    $('#billList').innerHTML = lines.map(function (l) { return '<li><span>' + l[0] + '</span><span>' + fmt(l[1]) + ' ₽</span></li>'; }).join('');
    $('#total').textContent = 'от ' + fmt(total) + ' ₽';
    $('#mini').textContent = 'от ' + fmt(total) + ' ₽';
    $('#time').textContent = st.mode === 'ext' ? 'Около 3 часов в кресле' : 'Около 3,5 часа в кресле';
    $('#rate').textContent = rate + ' ₽ за прядь' + (st.mode === 'cor' && st.n < 100 ? ', от 100 прядей 50 ₽' : '');
    $('#nOut').textContent = st.n;
    range.style.setProperty('--p', ((st.n - 20) / 280 * 100) + '%');
    $('#removeCtl').classList.toggle('hide', st.mode !== 'ext');
    $$('#presets .chip').forEach(function (c) { c.classList.toggle('on', +c.dataset.n === st.n); });
    var msg = 'Здравствуйте! Посчитала на сайте:\n' + lines.map(function (l) { return '• ' + l[0] + ': ' + fmt(l[1]) + ' ₽'; }).join('\n') + '\nИтого от ' + fmt(total) + ' ₽ за работу. Хочу записаться на консультацию.';
    $('#sendWa').href = WA + encodeURIComponent(msg.replace(/ /g, ' '));
  }
  if (range) {
    range.addEventListener('input', function () { st.n = +range.value; calc(); });
    $$('#presets .chip').forEach(function (c) { c.addEventListener('click', function () { st.n = +c.dataset.n; range.value = st.n; calc(); }); });
    $$('#mode button').forEach(function (b) {
      b.addEventListener('click', function () {
        st.mode = b.dataset.mode;
        $$('#mode button').forEach(function (x) { x.classList.toggle('on', x === b); });
        calc();
      });
    });
    $$('input[name=rm]').forEach(function (r) {
      r.addEventListener('change', function () {
        st.rm = +r.value;
        $$('input[name=rm]').forEach(function (x) { x.closest('.opt').classList.toggle('is-on', x.checked); });
        calc();
      });
    });
    $$('.js-add').forEach(function (c) { c.addEventListener('change', function () { c.closest('.opt').classList.toggle('is-on', c.checked); calc(); }); });
    $$('#colorOpt button').forEach(function (b) {
      b.addEventListener('click', function () {
        st.color = Math.max(0, Math.min(30, st.color + (+b.dataset.d)));
        $('#colorN').textContent = st.color;
        $('#colorOpt').classList.toggle('is-on', st.color > 0);
        calc();
      });
    });
    calc();
  }

  /* ---------- length ---------- */
  var LEN = ['До плеч', 'Ниже плеч', 'По лопатки', 'По талию', 'По поясницу'];
  var LROWS = [
    ['Окрашивание тон в тон', 'один оттенок по всей длине', [3500, 4500, 5500, 7000, 8500]],
    ['Кератиновое выпрямление', 'гладкость и блеск', [5000, 6000, 7000, 8500, 10000]],
    ['Ботокс для волос', 'плотность, меньше пушистости', [5000, 6000, 7000, 8500, 10000]],
    ['Коллаген и пилинг кожи головы', 'восстановление и чистая кожа головы', [3500, 4000, 4500, 6000, 7500]]
  ];
  var marks = $('#lenMarks'), rowsEl = $('#lenRows');
  function setLen(i) {
    $$('button', marks).forEach(function (b, k) { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', k === i); });
    rowsEl.innerHTML = LROWS.map(function (r) {
      return '<div class="len__row"><div><b>' + r[0] + '</b><span>' + r[1] + '</span></div><span class="price">от ' + fmt(r[2][i]) + ' ₽</span></div>';
    }).join('');
  }
  if (marks) {
    LEN.forEach(function (length, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = length;
      b.addEventListener('click', function () { setLen(i); });
      marks.appendChild(b);
    });
    setLen(2);
  }

  /* ---------- gallery ---------- */
  $$('#filters button').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('#filters button').forEach(function (x) { x.classList.toggle('on', x === b); });
      var f = b.dataset.f;
      $$('#gal figure').forEach(function (fig) { fig.classList.toggle('out', f !== 'all' && fig.dataset.c !== f); });
    });
  });
  var lb = $('#lb'), photo = $('.lb__photo', lb);
  var galleryItems = [], galleryIndex = 0, swipeStart = null;
  var photoRequest = 0;
  function showPhoto(index, direction) {
    var request = ++photoRequest;
    galleryIndex = (index + galleryItems.length) % galleryItems.length;
    var img = galleryItems[galleryIndex].querySelector('img');
    var next = direction ? new Image() : photo;
    next.className = 'lb__photo' + (img.classList.contains('strands-crop') ? ' strands-crop' : '');
    next.alt = img.alt;
    next.src = img.src;
    [-1, 1].forEach(function (step) {
      var neighbor = (galleryIndex + step + galleryItems.length) % galleryItems.length;
      galleryItems[neighbor].querySelector('img').loading = 'eager';
    });
    if (!direction) return;
    next.decode().then(function () {
      if (request !== photoRequest || !lb.open || next.src === photo.src) return;
      var previous = photo;
      var leaving = $('.lb__photo--out', lb);
      if (leaving) leaving.remove();
      previous.after(next);
      photo = next;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        previous.remove();
        return;
      }
      lb.style.setProperty('--slide-offset', direction > 0 ? '48px' : '-48px');
      previous.setAttribute('aria-hidden', 'true');
      previous.classList.remove('lb__photo--in');
      previous.classList.add('lb__photo--out');
      previous.addEventListener('animationend', function () { previous.remove(); }, { once: true });
      next.classList.add('lb__photo--in');
    }).catch(function () {
      if (request === photoRequest) {
        galleryIndex = galleryItems.findIndex(function (fig) { return $('img', fig).src === photo.src; });
      }
    });
  }
  function stepPhoto(direction) {
    showPhoto(galleryIndex + direction, direction);
  }
  $$('#gal figure').forEach(function (fig) {
    $('button', fig).addEventListener('click', function () {
      galleryItems = $$('#gal figure:not(.out)');
      showPhoto(galleryItems.indexOf(fig));
      lb.showModal();
      if (lenis) lenis.stop();
    });
  });
  $('.lb__prev', lb).addEventListener('click', function () { stepPhoto(-1); });
  $('.lb__next', lb).addEventListener('click', function () { stepPhoto(1); });
  $('.lb__close', lb).addEventListener('click', function () { lb.close(); });
  lb.addEventListener('click', function (e) {
    if (e.target === lb) lb.close();
  });
  lb.addEventListener('close', function () {
    ++photoRequest;
    var leaving = $('.lb__photo--out', lb);
    if (leaving) leaving.remove();
    swipeStart = null;
    if (lenis) lenis.start();
  });
  lb.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    stepPhoto(e.key === 'ArrowLeft' ? -1 : 1);
  });
  lb.addEventListener('touchstart', function (e) {
    swipeStart = e.target === photo && e.touches.length === 1 ? e.touches[0] : null;
  }, { passive: true });
  lb.addEventListener('touchcancel', function () { swipeStart = null; });
  lb.addEventListener('touchend', function (e) {
    if (!swipeStart) return;
    var dx = e.changedTouches[0].clientX - swipeStart.clientX;
    var dy = e.changedTouches[0].clientY - swipeStart.clientY;
    swipeStart = null;
    if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy)) {
      stepPhoto(dx < 0 ? 1 : -1);
    }
  }, { passive: true });

  /* ---------- accordion ---------- */
  $$('.acc__q').forEach(function (q) {
    q.addEventListener('click', function () {
      var it = q.parentNode, on = !it.classList.contains('on');
      it.classList.toggle('on', on);
      q.setAttribute('aria-expanded', on);
    });
  });

  /* ---------- header, menu, fab ---------- */
  var hdr = $('#hdr'), fab = $('#fab'), body = document.body, burger = $('#burger');
  function onScroll() {
    var y = window.scrollY;
    hdr.classList.toggle('is-solid', y > 20);
    fab.classList.toggle('on', y > 500);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  function closeMenu() {
    body.classList.remove('menu-open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Открыть меню');
    $('#mnav').setAttribute('aria-hidden', 'true');
    if (lenis) lenis.start();
  }
  burger.addEventListener('click', function () {
    var open = !body.classList.contains('menu-open');
    if (!open) return closeMenu();
    body.classList.add('menu-open');
    $('#mnav').scrollTop = 0;
    burger.setAttribute('aria-label', 'Закрыть меню');
    burger.setAttribute('aria-expanded', 'true');
    $('#mnav').setAttribute('aria-hidden', 'false');
    if (lenis) lenis.stop();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && body.classList.contains('menu-open')) {
      closeMenu();
      burger.focus();
    }
  });
  matchMedia('(max-width:1020px)').addEventListener('change', function (e) {
    if (!e.matches && body.classList.contains('menu-open')) closeMenu();
  });

  /* ---------- smooth scroll ---------- */
  var lenis = null;
  if (window.Lenis && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
  }
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      var t = id === '#top' ? document.body : $(id);
      if (!t) return;
      e.preventDefault();
      var wasOpen = body.classList.contains('menu-open');
      closeMenu();
      var off = -70;
      if (lenis) lenis.scrollTo(id === '#top' ? 0 : t, { offset: off, duration: wasOpen ? 1 : 1.4 });
      else window.scrollTo({ top: id === '#top' ? 0 : t.getBoundingClientRect().top + window.scrollY + off, behavior: 'smooth' });
    });
  });

  /* ---------- reveal ---------- */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    $$('.rv-in').forEach(function (x) { io.observe(x); });
  } else $$('.rv-in').forEach(function (x) { x.classList.add('in'); });

  /* ---------- map ---------- */
  var mapEl = $('#map');
  if (mapEl && window.L) {
    var pos = [50.547712, 137.024535];
    var map = L.map(mapEl, { scrollWheelZoom: false, zoomControl: true, attributionControl: true }).setView(pos, 16);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
    L.marker(pos, { icon: L.divIcon({ className: '', html: '<div class="pin"><span>ВС</span></div>', iconSize: [48, 48], iconAnchor: [24, 52] }), alt: 'Все свои' }).addTo(map);
    map.attributionControl.setPrefix(false);
  }

  /* ---------- cursor ---------- */
  var c = $('#cur');
  if (c && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    body.classList.add('has-cur');
    var mx = 0, my = 0, cx = 0, cy = 0;
    document.addEventListener('mousemove', function (e) {
      mx = e.clientX; my = e.clientY; c.classList.add('vis');
      var t = e.target;
      c.classList.toggle('is-img', !!t.closest('.gal figure'));
      c.classList.toggle('is-btn', !!t.closest('.btn, input, .range'));
      c.classList.toggle('is-link', !t.closest('.btn') && !!t.closest('a, button, label'));
    });
    document.addEventListener('mouseleave', function () { c.classList.remove('vis'); });
    (function loop() {
      cx += (mx - cx) * 0.22; cy += (my - cy) * 0.22;
      c.style.transform = 'translate(' + cx + 'px,' + cy + 'px)';
      requestAnimationFrame(loop);
    })();
  }
})();
