'use strict';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mobileLayout = matchMedia('(max-width: 1000px)');
// Keyboard navigation should move focus immediately, including during a transition.
const keyboard = () => document.documentElement.classList.contains('keyboard');
document.addEventListener('keydown', () => document.documentElement.classList.add('keyboard'), true);
document.addEventListener('pointerdown', () => document.documentElement.classList.remove('keyboard'), true);
function setupPointer() {
  const cursor = $('.cursor');
  const enabled = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  document.addEventListener('pointermove', event => {
    if (!enabled.matches || event.pointerType === 'touch') return;
    cursor.style.transform = 'translate3d(' + event.clientX + 'px,' + event.clientY + 'px,0)';
    cursor.classList.add('on');
    cursor.classList.toggle('link', !!event.target.closest('a,button,label'));
  }, {passive:true});
  document.addEventListener('mouseleave', () => cursor.classList.remove('on'));
  window.addEventListener('blur', () => cursor.classList.remove('on'));
}
setupPointer();


if ($('#top')) setupStudio();

function setupStudio() {
  const pageScroll = $('.page-scroll');
  const waLink = (text) => 'https://wa.me/79146059458?text=' + encodeURIComponent(text);
  const rub = (value) => Math.round(value).toLocaleString('ru-RU') + ' ₽';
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
    $('.skip').inert = open;
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    if (open) {
      menu.scrollTo({top:0, behavior:'instant'});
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
    const first = $('.head .brand');
    const last = menu.querySelector('.pair a:last-child');
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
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
    instant ||= keyboard() || reduced.matches;
    if (lenis) lenis.scrollTo(top, { duration: .8, force: true, immediate: instant });
    else container.scrollTo({ top, behavior: instant ? 'instant' : 'smooth' });
  }
  window.addEventListener('popstate', (event) => {
    if (!menu.inert) setMenu(false);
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
    element.getAnimations().forEach(animation => animation.cancel());
    if (!reduced.matches && !keyboard()) {
      element.animate(
        [
          { opacity: 0.45, transform: 'translateY(5px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 220, easing: 'cubic-bezier(.23,1,.32,1)' },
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
    const gallery = $('.market-images');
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
      button.addEventListener('click', event => {
        const before = button.getBoundingClientRect().top;
        const current = $('.market .active .fold');
        const shift = event.isTrusted && mobileLayout.matches && current && current.getBoundingClientRect().bottom <= before + 2 ? current.offsetHeight : 0;
        const opening = button.getAttribute('aria-expanded') !== 'true';
        buttons.forEach((other) => {
          const active = opening && other === button;
          other.closest('article').classList.toggle('active', active);
          other.setAttribute('aria-expanded', String(active));
          document.getElementById(other.getAttribute('aria-controls')).inert = !active;
        });
        toggleImage(images, index);
        if (opening && index < 2) selectLooks(index === 0 ? 'lashes' : 'brows');
        if (shift && before - shift < $('.head').offsetHeight) {
          const destination = window.scrollY + before - shift - $('.head').offsetHeight - 8;
          window.scrollTo({top: Math.max(0,destination),behavior: reduced.matches || keyboard() ? 'instant' : 'smooth'});
        }
      }),
    );
  }
  const mobileReviews = matchMedia('(max-width: 720px)');

  function animateStars(target, delay) {
    if (reduced.matches) return;
    target.querySelectorAll('.star').forEach((star, i) => {
      star.getAnimations().forEach(animation => animation.cancel());
      star.animate([
        {transform:'scale(.45) rotate(-25deg)', opacity:0},
        {transform:'scale(1) rotate(0)', opacity:1}
      ], {
        duration:480, delay:delay + i * 65, fill:'backwards',
        easing:'cubic-bezier(.2,.8,.3,1)'
      });
    });
  }

  function setupReviewSlider() {
    const list = $('#review-list');
    const cards = [...list.children];
    const pager = $('.review-pager');
    const [previous, next] = pager.querySelectorAll('button');
    const counter = pager.querySelector('.review-index');

    function step() {
      return cards[1].offsetLeft - cards[0].offsetLeft;
    }

    function index() {
      return Math.max(0, Math.min(cards.length - 1, Math.round(list.scrollLeft / step())));
    }

    function sync() {
      pager.hidden = !mobileReviews.matches;
      list.tabIndex = mobileReviews.matches ? 0 : -1;
      if (!mobileReviews.matches) return;
      const active = index();
      const value = (active + 1) + ' / ' + cards.length;
      if (counter.textContent !== value) counter.textContent = value;
      previous.disabled = active === 0;
      next.disabled = active === cards.length - 1;
    }

    function go(delta) {
      list.scrollTo({ left: (index() + delta) * step(), behavior: reduced.matches || keyboard() ? 'instant' : 'smooth' });
    }

    list.addEventListener('keydown', event => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      go(event.key === 'ArrowRight' ? 1 : -1);
    });
    previous.addEventListener('click', () => go(-1));
    next.addEventListener('click', () => go(1));
    list.addEventListener('scroll', sync, { passive: true });
    new ResizeObserver(sync).observe(list);
    mobileReviews.addEventListener('change', sync);
    sync();
  }
  function setupMap() {
    const guide = $('.map-guide');
    const canvas = $('#map');
    if (!window.L || navigator.onLine === false) {
      return;
    }
    const coords = [50.328899, 127.525394];
    const map = L.map('map', {
      scrollWheelZoom: false,
      dragging: !matchMedia('(pointer:coarse)').matches,
    }).setView(coords, 17);
    map.attributionControl.setPrefix(false);
    const tile = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    });
    let loaded = false;
    tile.on('tileerror', event => {
      event.tile.src = L.Util.emptyImageUrl;
    });
    tile.on('tileload', event => {
      if (event.tile.src.startsWith('data:')) return;
      loaded = true;
    });
    tile.on('load', () => {
      if (!loaded) return;
      guide.hidden = true;
      canvas.inert = false;
    });
    tile.addTo(map);
    const icon = L.divIcon({
      className: '',
      html: '<span class="pin-label"><img src="img/logo.svg" alt="Лисанна"></span>',
      iconSize: [116, 56],
      iconAnchor: [58, 63],
    });
    L.marker(coords, { icon, title: 'Лисанна' })
      .addTo(map)
      .bindPopup('Лисанна<br>Центральная, Л 42, кабинет 108');
  }
  setupMarkets();
  setupReviewSlider();
  $$('.questions button').forEach(button => {
    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') !== 'true';
      button.setAttribute('aria-expanded', String(open));
      button.closest('article').classList.toggle('open', open);
      document.getElementById(button.getAttribute('aria-controls')).inert = !open;
    });
  });
  const mapObserver = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) {
      mapObserver.disconnect();
      setupMap();
    }
  }, { rootMargin: '650px' });
  mapObserver.observe($('#map'));

  const updateHeader = () => document.body.classList.toggle('scrolled', scrollY > 18);
  window.addEventListener('scroll', updateHeader, {passive:true});
  updateHeader();

  function setupPortrait() {
    const root = $('[data-ares-scene]');
    const light = $('.sunlight');
    const dust = $('.dust');
    for (let i = 0; i < 24; i++) {
      const glint = document.createElement('i');
      glint.style.left = (i % 2 ? 72 + Math.random() * 27 : 8 + Math.random() * 24) + '%';
      glint.style.top = (10 + Math.random() * 87) + '%';
      glint.style.animationDelay = (-Math.random() * 9) + 's';
      glint.style.animationDuration = (5 + Math.random() * 6) + 's';
      dust.append(glint);
    }
    root.addEventListener('pointermove', event => {
      if (reduced.matches || event.pointerType !== 'mouse') return;
      const dx = event.clientX / innerWidth - .5;
      const dy = event.clientY / innerHeight - .5;
      light.style.translate = dx * 30 + '% ' + dy * 25 + '%';
      dust.style.translate = dx * -42 + 'px ' + dy * -32 + 'px';
    });
    root.addEventListener('pointerleave', () => {
      light.style.translate = '';
      dust.style.translate = '';
    });
    const subjects = [
      ['Ваш взгляд', 'в деталях', 'Наращивание ресниц, восстановление бровей и\u00a0волос рядом с\u00a0Благовещенском.'],
      ['Лёгкие', 'ресницы', 'Наращивание с плавным изгибом и акцентом у внешнего уголка глаза.', 'наращивание ресниц'],
      ['Линия', 'бровей', 'Архитектура, окрашивание и ламинирование с учётом вашей формы бровей.', 'оформление бровей'],
      ['Уход', 'за волосами', 'Аппаратное восстановление волос без инъекций. Начнём с консультации.', 'консультацию по восстановлению волос']
    ];
    const details = $$('.detail');
    const buttons = $$('[data-focus]');
    const booking = $('.primary');
    const original = booking.href;
    const secondary = $('.intro .outline');
    const person = $('.subject');
    const bookingIcon = booking.querySelector('svg');
    function openService(index) {
      const target = $('[data-market="' + index + '"]');
      if (target.getAttribute('aria-expanded') !== 'true') target.click();
      else if (index < 3) selectLooks(index === 1 ? 'lashes' : 'brows');
    }
    secondary.addEventListener('click', () => {
      if (current) openService(current);
    });
    let current = 0;
    function show(index) {
      current = index;
      const [title, accent, text, service] = subjects[index];
      root.classList.toggle('focused', !!index);
      buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(index === i)));
      toggleImage(details, index-1);
      $('h1').firstChild.nodeValue = title;
      $('h1 em').textContent = accent;
      $('.subject p').textContent = text;
      booking.href = index ? waLink('Здравствуйте! Хочу записаться на ' + service + '. Подскажите, какое время свободно?') : original;
      booking.setAttribute('aria-label', index ? 'Записаться на ' + service + ' в WhatsApp' : 'Записаться в DIKIDI');
      bookingIcon.setAttribute('class', index ? 'ic wa' : 'ic arrow');
      bookingIcon.querySelector('use').setAttribute('href', index ? '#i-wa' : '#i-arrow');
      secondary.href = index ? '#services' : '#prices';
      secondary.firstChild.nodeValue = index ? 'Об услуге' : 'Цены';
      if (index) openService(index);
      if (!reduced.matches) animateIn(person);
    }
    function step(delta) {
      show((current + delta + subjects.length) % subjects.length);
    }
    buttons.forEach((button, i) => button.addEventListener('click', () => show(i)));
    $('.focus .prev').addEventListener('click', () => step(-1));
    $('.focus .next').addEventListener('click', () => step(1));
    root.addEventListener('keydown', event => {
      if (event.key === 'Escape') show(0);
      if (!event.target.matches('[data-focus]')) return;
      if (['ArrowRight','ArrowLeft'].includes(event.key)) {
        event.preventDefault();
        step(event.key === 'ArrowRight' ? 1 : -1);
        buttons[current].focus({preventScroll:true});
      }
    });
    let start;
    root.addEventListener('touchstart', event => {start = event.touches[0];}, {passive:true});
    root.addEventListener('touchend', event => {
      if (!start || event.touches.length) return;
      const dx = event.changedTouches[0].clientX - start.clientX;
      const dy = event.changedTouches[0].clientY - start.clientY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.6) step(dx < 0 ? 1 : -1);
    }, {passive:true});
  }
  // The same removal service is listed in both lash price sheets.
  const removal = {name:'Снятие чужой работы', price:300, icon:'remove'};
  function extensions(prefix, prices) {
    const volumes = ['Классический объём 1D','Двойной объём 2D','Тройной объём 3D','Голливудский объём 4–5D','Экспресс-наращивание'];
    return volumes.map((label, index) => ({
      name:prefix + label, label, price:prices[index], icon:(prefix.startsWith('LED') ? 'led' : 'lash') + index, group:'extension'
    }));
  }
  const architecture = {name:'Архитектура бровей', price:1000, icon:'design'};
  const lamination = {name:'Ламинирование бровей', price:1500, icon:'lift'};
  const combo = {name:'Архитектура бровей + ламинирование', price:2000, icon:'package'};
  const zones = [
    {label:'Одна зона', price:1000},
    {label:'Передняя часть головы', price:4000},
    {label:'Вся голова', price:6500}
  ].map((zone, i) => ({...zone, name:'Восстановление волос · ' + zone.label, icon:['spot','front','whole'][i], group:'hair'}));
  const rates = [
    [...extensions('Ресницы · ', [1900,2000,2200,2400,2100]),
     {name:'Окрашивание ресниц', price:300, icon:'dye'}, removal],
    [...extensions('LED · ', [2200,2500,2700,3000,2700]), removal],
    [architecture, combo, lamination,
     {name:'Окрашивание бровей', price:500, icon:'browTint'},
     {name:'Коррекция бровей', price:500, icon:'shape'},
     {name:'Наращивание бровей', price:1200, icon:'fibres'}],
    [{name:'Восстановление роста бровей', price:2000, icon:'growth'}, ...zones]
  ];
  const selected = new Set();
  const rows = new Map();
  const seenIcons = new Set();
  let category = 0;
  const rateButtons = $$('[data-rate]');

  function choose(item) {
    if (selected.has(item)) {
      selected.delete(item);
    } else {
      if (item.group) {
        for (const other of selected) {
          if (item.group === other.group) selected.delete(other);
        }
      }
      if (item === architecture || item === lamination) {
        selected.delete(combo);
        if (selected.has(item === architecture ? lamination : architecture)) item = combo;
      }
      if (item === combo) {
        selected.delete(architecture);
        selected.delete(lamination);
      }
      selected.add(item);
    }
    updateBill();
  }

  function showCategory(index) {
    category = index;
    rateButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    const list = $('#options');
    list.replaceChildren();
    rates[index].forEach(item => {
      const row = document.createElement('button');
      row.className = 'option';
      row.innerHTML = '<span>' + (item.label || item.name) + '</span><b>' + rub(item.price) + '</b><span class="toggle" aria-hidden="true"></span>';
      row.addEventListener('click', () => choose(item));
      list.append(row);
    });
    const note = document.createElement('p');
    note.className = 'note';
    note.textContent = [
      'Выберите один объём наращивания. Снятие можно добавить отдельно.',
      'Цены на LED-наращивание. Выбор объёма заменит предыдущее наращивание.',
      'Архитектура и ламинирование вместе стоят 2 000 ₽. Комплекс применяется автоматически.',
      'Цена за одну процедуру. Передняя часть головы включает пробор, виски и краевую линию.'
    ][index];
    list.append(note);
    updateBill();
    animateIn(list);
  }

  function updateBill() {
    $$('#options button').forEach((button, i) => {
      button.setAttribute('aria-pressed', String(selected.has(rates[category][i])));
    });
    const selection = $('#selection');
    const bill = $('.bill output');
    const link = $('.bill .btn');
    const lines = [];
    let total = 0;
    if (!rows.size) selection.textContent = '';
    for (const [item, row] of rows) {
      if (selected.has(item)) continue;
      row.remove();
      rows.delete(item);
    }
    for (const item of selected) {
      total += item.price;
      const label = item.name + ' · ' + rub(item.price);
      lines.push(label);
      if (rows.has(item)) continue;
      const button = document.createElement('button');
      button.setAttribute('aria-label', 'Убрать ' + item.name);
      button.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-' + item.icon + '"/></svg><span>' + label + '</span><span aria-hidden="true">×</span>';
      button.addEventListener('click', () => {
        const index = [...selection.children].indexOf(button);
        choose(item);
        (selection.children[index] || selection.lastElementChild || link).focus({preventScroll:true});
      });
      rows.set(item, button);
      selection.append(button);
      if (!reduced.matches && !seenIcons.has(item.icon)) {
        button.querySelector('svg').animate([
          {strokeDasharray:'0 140', opacity:0},
          {strokeDasharray:'140 140', opacity:1}
        ], {duration:680, easing:'ease-out'});
      }
      seenIcons.add(item.icon);
    }
    if (!selected.size) selection.textContent = 'Отметьте услуги в прайсе, чтобы узнать общую стоимость.';
    const changed = bill.textContent !== rub(total);
    bill.textContent = rub(total);
    const message = selected.size
      ? ['Здравствуйте! Хочу записаться в «Лисанну».', ...lines, 'Итого ' + rub(total) + '. Когда можно прийти?'].join('\n')
      : 'Здравствуйте! Помогите подобрать процедуру для первого визита.';
    link.href = waLink(message);
    link.firstChild.nodeValue = selected.size ? 'Обсудить в WhatsApp' : 'Помогите выбрать';
    if (changed) animateIn(bill);
  }
  rateButtons.forEach((button, i) => button.addEventListener('click', () => showCategory(i)));
  showCategory(0);
  zones.forEach(item => {
    const link = document.createElement('a');
    link.href = '#prices';
    link.innerHTML = '<span>' + item.label + '</span><b>' + rub(item.price) + ' ↗</b>';
    link.addEventListener('click', () => {
      if (!selected.has(item)) choose(item);
      showCategory(3);
    });
    $('.zones').append(link);
  });

  function setupGallery() {
    const filters = $$('[data-filter]');
    const photos = $$('.work');
    const more = $('.more');
    const viewer = $('#viewer');
    const image = viewer.querySelector('img');
    let current;

    function display(photo) {
      current = photo;
      const source = photo.querySelector('img');
      image.src = source.src;
      image.alt = source.alt;
      viewer.querySelector('figcaption').textContent = source.alt;
      animateIn(image);
    }
    function step(delta) {
      const shown = photos.filter(photo => !photo.hidden);
      display(shown[(shown.indexOf(current) + delta + shown.length) % shown.length]);
    }
    photos.forEach(photo => photo.addEventListener('click', () => {
      display(photo);
      lenis?.stop();
      viewer.showModal();
      viewer.append($('.cursor'));
    }));
    async function closeViewer() {
      if (!viewer.open || viewer.classList.contains('closing')) return;
      if (!reduced.matches) {
        viewer.classList.add('closing');
        await Promise.allSettled(viewer.getAnimations().map(animation => animation.finished));
      }
      viewer.close();
      viewer.classList.remove('closing');
    }
    viewer.addEventListener('cancel', event => {
      event.preventDefault();
      closeViewer();
    });
    $('.dismiss').addEventListener('click', closeViewer);
    $('.gallery-prev').addEventListener('click', () => step(-1));
    $('.gallery-next').addEventListener('click', () => step(1));
    viewer.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft') step(-1);
      if (event.key === 'ArrowRight') step(1);
    });
    let start;
    image.addEventListener('touchstart', event => {
      start = event.touches.length === 1 ? event.touches[0] : null;
    }, {passive:true});
    image.addEventListener('touchend', event => {
      if (!start) return;
      const dx = event.changedTouches[0].clientX - start.clientX;
      const dy = event.changedTouches[0].clientY - start.clientY;
      if (Math.abs(dx) > Math.max(45, Math.abs(dy))) step(dx < 0 ? 1 : -1);
      start = null;
    }, {passive:true});
    viewer.addEventListener('click', event => {
      if (event.target === viewer) closeViewer();
    });
    viewer.addEventListener('close', () => {
      document.body.append($('.cursor'));
      lenis?.start();
    });

    const grid = $('.works');
    let fold;
    function filter(category, all = false) {
      fold?.cancel();
      fold = null;
      grid.classList.remove('folding');
      filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === category)));
      photos.forEach((photo, i) => {
        const hidden = category === '0' ? !all && i >= 6 : photo.dataset.category !== category;
        if (photo.hidden === hidden) return;
        photo.hidden = hidden;
        if (!hidden) entrances?.observe(photo);
      });
      more.hidden = category !== '0';
      more.setAttribute('aria-expanded', String(all));
      more.firstChild.nodeValue = all ? 'Свернуть ' : 'Показать ещё ';
    }
    filters.forEach(button => button.addEventListener('click', () => filter(button.dataset.filter)));
    more.addEventListener('click', () => {
      if (fold) return;
      if (more.getAttribute('aria-expanded') !== 'true') {
        filter('0', true);
        return;
      }
      scrollToSection($('#gallery'));
      if (reduced.matches || !grid.animate) {
        filter('0');
        return;
      }
      // Measure the last retained row before hiding the extra photos.
      const last = photos[5];
      const height = last.offsetTop + last.offsetHeight - photos[0].offsetTop;
      grid.classList.add('folding');
      fold = grid.animate(
        [{maxHeight:grid.offsetHeight + 'px'}, {maxHeight:height + 'px'}],
        {duration:540, easing:'cubic-bezier(.4,0,.2,1)', fill:'forwards'}
      );
      fold.onfinish = () => filter('0');
    });
    photos.slice(0, 6).forEach(photo => entrances?.observe(photo));
    filter('0');
  }
  const styleButtons = $$('[data-pick]');
  function selectLooks(kind) {
    styleButtons.forEach(button => button.setAttribute('aria-pressed',String(button.dataset.pick === kind)));
    $$('[data-kind]').forEach(look => look.hidden = look.dataset.kind !== kind);
    animateIn($('.looks-grid'));
  }
  styleButtons.forEach(button => button.addEventListener('click', () => selectLooks(button.dataset.pick)));


  function setupEntrances() {
    if (!window.IntersectionObserver || !Element.prototype.animate || reduced.matches) return;

    const observer = new IntersectionObserver(entries => {
      let stagger = 0;
      for (const {target, isIntersecting} of entries) {
        if (!isIntersecting || target.hidden) continue;
        observer.unobserve(target);
        target.classList.remove('awaiting-entry');
        if (reduced.matches || keyboard()) continue;

        const delay = Math.min(stagger * 70, 210);
        stagger++;
        target.animate([
          {opacity:0, translate:'0 38px'},
          {opacity:1, translate:'0 0'}
        ], {
          id:'entrance', duration:880, delay, fill:'backwards',
          easing:'cubic-bezier(.22,.61,.25,1)'
        });
        animateStars(target, delay + 240);
      }
    }, {rootMargin:'0px 0px -24px 0px'});

    // Keep the resting layout for anchors, and hide each card before its first visible frame.
    function observe(element) {
      if (reduced.matches) return;
      if (element.matches('.work') && !element.classList.contains('awaiting-entry')) {
        element.getAnimations().find(animation => animation.id === 'entrance')?.cancel();
      }
      element.classList.add('awaiting-entry');
      observer.observe(element);
    }

    // A neighbouring slide peeks out by 10px. Start once as its content enters,
    // independently of the pager switching at the midpoint of the swipe.
    const reviews = $$('.review-card');
    const slides = new IntersectionObserver(entries => {
      for (const {target, intersectionRatio} of entries) {
        if (!mobileReviews.matches) return;
        if (intersectionRatio < .06) {
          target.getAnimations({subtree:true}).forEach(animation => animation.cancel());
          target.classList.add('awaiting-entry');
          continue;
        }
        if (!target.classList.contains('awaiting-entry')) continue;
        target.classList.remove('awaiting-entry');
        if (reduced.matches) continue;
        animateStars(target, 0);
        target.querySelectorAll('blockquote, figcaption').forEach((part, i) => {
          part.animate([
            {opacity:0, translate:'0 10px'},
            {opacity:1, translate:'0 0'}
          ], {duration:500, delay:i * 65, fill:'backwards', easing:'cubic-bezier(.22,.61,.25,1)'});
        });
      }
    }, {threshold:.06});

    function observeReviews() {
      slides.disconnect();
      for (const card of reviews) {
        observer.unobserve(card);
        if (mobileReviews.matches) {
          card.getAnimations({subtree:true}).forEach(animation => animation.cancel());
          card.classList.add('awaiting-entry');
          slides.observe(card);
        } else {
          card.classList.remove('awaiting-entry');
          observe(card);
        }
      }
    }
    mobileReviews.addEventListener('change', observeReviews);
    observeReviews();

    const targets = [
      '.heading', '.market-images', '.market article', '.look', '.rates', '.bill',
      '.comparison', '.care-copy h2', '.care-copy p', '.zones a', '.filters', '.lotus-scene',
      '.studio h2', '.studio li', '.faq > div:first-child', '.questions article',
      '.contacts > div', '.final h2', '.final p', '.invite', '.wordmark'
    ];
    $$(targets.join(',')).forEach(observe);
    return {observe};
  }
  const entrances = setupEntrances();
  setupGallery();
  setupPortrait();
}
