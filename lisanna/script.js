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
  let x, y, left, top, pending;
  function follow() {
    left += (x - left) * .22;
    top += (y - top) * .22;
    cursor.style.transform = 'translate(' + left + 'px,' + top + 'px)';
    pending = Math.hypot(x - left, y - top) > .3 ? requestAnimationFrame(follow) : null;
  }
  window.addEventListener('mousemove', event => {
    if (!enabled.matches) return;
    x = event.clientX;
    y = event.clientY;
    if (!cursor.classList.contains('on')) {
      left = x;
      top = y;
      cursor.classList.add('on');
    }
    if (!pending) follow();
  });
  document.addEventListener('mouseover', event => {
    cursor.classList.toggle('link', !!event.target.closest('a,button,label'));
  });
  document.addEventListener('mouseleave', () => cursor.classList.remove('on'));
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
    const first = burger;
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
      list.tabIndex = mobile.matches ? 0 : -1;
      if (!mobile.matches) return;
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
    mobile.addEventListener('change', sync);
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
  const removal = {name:'Снятие чужой работы', price:300, icon:'lashes'};
  function extensions(prefix, prices) {
    const volumes = ['Классический объём 1D','Двойной объём 2D','Тройной объём 3D','Голливудский объём 4–5D','Экспресс-наращивание'];
    return volumes.map((label, index) => ({
      name:prefix + label, label, price:prices[index], icon:'lashes', group:'extension'
    }));
  }
  const architecture = {name:'Архитектура бровей', price:1000, icon:'brows'};
  const lamination = {name:'Ламинирование бровей', price:1500, icon:'brows'};
  const combo = {name:'Архитектура бровей + ламинирование', price:2000, icon:'brows'};
  const zones = [
    {label:'Одна зона', price:1000},
    {label:'Передняя часть головы', price:4000},
    {label:'Вся голова', price:6500}
  ].map(zone => ({...zone, name:'Восстановление волос · ' + zone.label, icon:'hair', group:'hair'}));
  const rates = [
    [...extensions('Ресницы · ', [1900,2000,2200,2400,2100]),
     {name:'Окрашивание ресниц', price:300, icon:'lashes'}, removal],
    [...extensions('LED · ', [2200,2500,2700,3000,2700]), removal],
    [architecture, combo, lamination,
     {name:'Окрашивание бровей', price:500, icon:'brows'},
     {name:'Коррекция бровей', price:500, icon:'brows'},
     {name:'Наращивание бровей', price:1200, icon:'brows'}],
    [{name:'Восстановление роста бровей', price:2000, icon:'brows'}, ...zones]
  ];
  const selected = new Set();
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
    selection.replaceChildren();
    for (const item of selected) {
      total += item.price;
      const label = item.name + ' · ' + rub(item.price);
      lines.push(label);
      const button = document.createElement('button');
      button.setAttribute('aria-label', 'Убрать ' + item.name);
      button.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-' + item.icon + '"/></svg><span>' + label + '</span><span aria-hidden="true">×</span>';
      button.addEventListener('click', () => {
        const index = [...selection.children].indexOf(button);
        choose(item);
        (selection.children[index] || selection.lastElementChild || link).focus({preventScroll:true});
      });
      selection.append(button);
    }
    if (!selected.size) selection.textContent = 'Отметьте услуги в прайсе, чтобы узнать общую стоимость.';
    bill.textContent = rub(total);
    const message = selected.size
      ? ['Здравствуйте! Хочу записаться в «Лисанну».', ...lines, 'Итого ' + rub(total) + '. Когда можно прийти?'].join('\n')
      : 'Здравствуйте! Помогите подобрать процедуру для первого визита.';
    link.href = waLink(message);
    link.firstChild.nodeValue = selected.size ? 'Обсудить в WhatsApp' : 'Помогите выбрать';
    animateIn(bill);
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

  function setupViewer() {
    const viewer = $('#viewer');
    const zoom = $('.zoom');
    const image = zoom.querySelector('img');
    function magnify(active) {
      zoom.setAttribute('aria-pressed', String(active));
      zoom.setAttribute('aria-label', active ? 'Уменьшить прайс' : 'Увеличить прайс');
    }
    $$('.sheets button').forEach(button => button.addEventListener('click', () => {
      const source = button.querySelector('img');
      image.src = source.src;
      image.alt = source.alt;
      lenis?.stop();
      viewer.showModal();
      viewer.append($('.cursor'));
    }));
    function origin(event) {
      const rect = zoom.getBoundingClientRect();
      const x = (event.clientX - rect.x) / rect.width;
      const y = (event.clientY - rect.y) / rect.height;
      image.style.transformOrigin = (x * 100) + '% ' + (y * 100) + '%';
    }
    zoom.addEventListener('pointermove', event => {
      origin(event);
      if (event.pointerType === 'mouse') zoom.classList.add('inspecting');
    });
    zoom.addEventListener('pointerleave', () => zoom.classList.remove('inspecting'));
    zoom.addEventListener('pointerdown', event => {
      if (event.pointerType === 'touch') zoom.setPointerCapture(event.pointerId);
    });
    zoom.addEventListener('click', event => {
      zoom.classList.remove('inspecting');
      if (event.detail) origin(event);
      else image.style.transformOrigin = 'center';
      magnify(zoom.getAttribute('aria-pressed') !== 'true');
    });
    $('.dismiss').addEventListener('click', () => viewer.close());
    viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close(); });
    viewer.addEventListener('close', () => {
      document.body.append($('.cursor'));
      zoom.classList.remove('inspecting');
      magnify(false);
      lenis?.start();
    });
  }

  function setupGallery() {
    const filters = $$('[data-filter]');
    const photos = $$('.work');
    const more = $('.more');
    function filter(category, all = false) {
      filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === category)));
      photos.forEach((photo, i) => {
        photo.hidden = category === '0' ? !all && i >= 6 : photo.dataset.category !== category;
        if (!photo.hidden) entrances?.observe(photo);
      });
      more.hidden = category !== '0';
      more.setAttribute('aria-expanded', String(all));
      more.firstChild.nodeValue = all ? 'Свернуть ' : 'Показать ещё ';
    }
    filters.forEach(button => button.addEventListener('click', () => filter(button.dataset.filter)));
    more.addEventListener('click', () => {
      const expand = more.getAttribute('aria-expanded') !== 'true';
      filter('0', expand);
      if (!expand) scrollToSection($('#gallery'));
    });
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
        target.querySelectorAll('.star').forEach((star, i) => {
          star.animate([
            {transform:'scale(.45) rotate(-25deg)', opacity:0},
            {transform:'scale(1) rotate(0)', opacity:1}
          ], {
            duration:480, delay:delay + 240 + i * 75, fill:'backwards',
            easing:'cubic-bezier(.2,.8,.3,1)'
          });
        });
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

    const targets = [
      '.heading', '.market-images', '.market article', '.look', '.rates', '.bill', '.originals',
      '.comparison', '.care-copy h2', '.care-copy p', '.zones a', '.filters', '.studio .photo',
      '.studio h2', '.studio li', '.review-card', '.faq > div:first-child', '.questions article',
      '.arrival > *', '.contacts > div', '.final h2', '.final p', '.invite', '.wordmark'
    ];
    $$(targets.join(',')).forEach(observe);
    return {observe};
  }
  const entrances = setupEntrances();
  setupGallery();
  setupViewer();
  setupPortrait();
}
