'use strict';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mobileLayout = matchMedia('(max-width: 1000px)');
const pageScroll = $('.page-scroll');
const waLink = (text) => 'https://wa.me/79949977759?text=' + encodeURIComponent(text);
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
  if (document.body.classList.contains('menu-open')) lenis.stop();
}
startScroll();
reduced.addEventListener('change', startScroll);
mobileLayout.addEventListener('change', startScroll);

const burger = $('#burger');
const menu = $('#mm');
function setMenu(open, restore = false, focusFirst = true) {
  if (open) {
    const bounds = burger.getBoundingClientRect();
    menu.style.setProperty('--menu-x', bounds.left + bounds.width / 2 + 'px');
    menu.style.setProperty('--menu-y', bounds.top + bounds.height / 2 + 'px');
    menu.scrollTop = 0;
  }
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
  if (!menu.inert) setMenu(false);
  const id = link.getAttribute('href');
  if (!id?.startsWith('#') || id.length < 2) return;
  const target = document.getElementById(id.slice(1));
  if (!target) return;
  event.preventDefault();
  if (location.hash !== id) {
    if (mobileLayout.matches) {
      history.replaceState({ ...history.state, pageTop: pageScroll.scrollTop }, '');
    }
    history.pushState(null, '', id);
  }
  target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
  scrollToSection(target);
});

function scrollToSection(target, instant = false) {
  const container = mobileLayout.matches ? pageScroll : window;
  // Ignore reveal transforms when measuring the anchor's layout position.
  let top = 0;
  for (let el = target; el && el !== container; el = el.offsetParent) top += el.offsetTop;
  top = Math.max(0, top - $('.head').offsetHeight);
  if (lenis) lenis.scrollTo(top, { duration: 1.05, force: true });
  else container.scrollTo({ top, behavior: instant || reduced.matches ? 'instant' : 'smooth' });
}
window.addEventListener('popstate', (event) => {
  if (!mobileLayout.matches) return;
  // The browser restores its fragment after popstate dispatch.
  requestAnimationFrame(() => {
    if (Number.isFinite(event.state?.pageTop)) {
      pageScroll.scrollTo({ top: event.state.pageTop, behavior: 'instant' });
      return;
    }
    const target = document.getElementById(location.hash.slice(1) || 'top');
    if (target) scrollToSection(target, true);
  });
});

function animateIn(element) {
  if (!reduced.matches) {
    element.animate(
      [
        { opacity: 0.45, transform: 'translateY(5px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 320, easing: 'ease-out' },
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
        gallery.insertBefore(image, $('#market-code'));
      }
    });
  }
  placePhotos();
  mobileLayout.addEventListener('change', placePhotos);
  buttons.forEach((button, index) =>
    button.addEventListener('click', () => {
      buttons.forEach((other) => {
        const active = other === button;
        other.closest('article').classList.toggle('active', active);
        other.setAttribute('aria-expanded', String(active));
        document.getElementById(other.getAttribute('aria-controls')).inert = !active;
      });
      toggleImage(images, index);
      $('#market-code').textContent = button.querySelector('small').textContent;
    }),
  );
}

const markets = {
  japan: {
    name: 'Япония',
    title: 'Предел ставки в Японии',
    rate: 0.522604,
    unit: '¥',
    step: 10000,
    logistics: Math.round(150000 * 0.522604),
  },
  korea: {
    name: 'Корея',
    title: 'Цена покупки в Корее до',
    rate: 0.0637162,
    unit: '₩',
    step: 100000,
    logistics: Math.round(1500000 * 0.0637162 + 95000),
  },
  china: {
    name: 'Китай',
    title: 'Цена покупки в Китае до',
    rate: 12.4939,
    unit: 'CNY',
    step: 1000,
    logistics: Math.round(9000 * 12.4939 + 150000),
  },
};
const eur = 91.0482;
const ageNames = { new: 'до 3 лет включительно', middle: 'старше 3 до 5 лет', old: 'старше 5 лет' };

// Ставки для бензиновых легковых автомобилей физлиц, таблица 2 приложения 2 к решению ЕЭК № 107.
function duty(value, cc, age) {
  if (age === 'new') {
    const bands = [
      [8500, 0.54, 2.5],
      [16700, 0.48, 3.5],
      [42300, 0.48, 5.5],
      [84500, 0.48, 7.5],
      [169000, 0.48, 15],
      [Infinity, 0.48, 20],
    ];
    const [, share, perCC] = bands.find(([max]) => value <= max * eur);
    return Math.max(value * share, cc * perCC * eur);
  }
  const rates = age === 'middle' ? [1.5, 1.7, 2.5, 2.7] : [3, 3.2, 3.5, 4.8];
  return cc * eur * rates[[1000, 1500, 1800, 2000].indexOf(cc)];
}
function costs(country, lot, cc, age) {
  const market = markets[country];
  const car = Math.round(lot * market.rate);
  const fees = [
    [200000, 1231],
    [450000, 2462],
    [1200000, 4924],
    [2700000, 13541],
    [Infinity, 18465],
  ];
  const reserve = country === 'china' || (country === 'japan' && (car === 500000 || car >= 2000000));
  const commission = country === 'korea' ? 10000 : country === 'japan' && car < 500000 ? 30000 : 50000;
  const rows = [
    ['Автомобиль', car],
    ['Логистика до Владивостока, ориентир', market.logistics],
    ['Пошлина', Math.round(duty(car, cc, age))],
    ['Утильсбор по льготе', age === 'new' ? 3400 : 5200],
    ['Таможенный сбор', fees.find(([max]) => car <= max)[1]],
    ['Брокер и оформление, ориентир', 70000],
    [reserve ? 'Резерв на комиссию' : 'Услуги Fujima', commission],
  ];
  return { rows, reserve, total: rows.reduce((sum, row) => sum + row[1], 0) };
}
// Ищем целое число шагов ставки, чтобы округление не вывело покупателя за предел бюджета.
function maxLot(country, budget, cc, age) {
  const { rate, step } = markets[country];
  let lo = 0;
  let hi = Math.floor(budget / (rate * step));
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (costs(country, mid * step, cc, age).total <= budget) lo = mid;
    else hi = mid - 1;
  }
  return lo * step;
}
function updateQuote() {
  const country = $('input[name=country]:checked').value;
  const market = markets[country];
  const budget = $('#budget');
  const value = Number(budget.value);
  const cc = Number($('input[name=engine]:checked').value);
  const age = $('input[name=age]:checked').value;
  const pref = $('#pref').checked;
  const lot = pref ? maxLot(country, value, cc, age) : 0;
  const receipt = $('#receipt');
  receipt.replaceChildren();
  budget.style.setProperty('--p', ((value - budget.min) / (budget.max - budget.min)) * 100 + '%');
  $('#budget-out').value = rub(value);
  $('#bid-label').textContent = market.title;
  $('#bid-rub').textContent = lot ? 'Около ' + rub(lot * market.rate) : '';
  let note;
  if (lot) {
    const quote = costs(country, lot, cc, age);
    $('#bid').textContent = lot.toLocaleString('ru-RU') + ' ' + market.unit;
    for (const [name, amount] of [...quote.rows, ['Итого до выдачи', quote.total]]) {
      const row = document.createElement('div');
      const term = document.createElement('dt');
      const price = document.createElement('dd');
      term.textContent = name;
      price.textContent = rub(amount);
      row.append(term, price);
      receipt.append(row);
    }
    note = quote.reserve
      ? 'В смете заложен резерв 50 000 ₽ на комиссию. Фактический тариф согласуем по выбранной машине.'
      : 'Ориентир до Владивостока. Доставку в другой город посчитаем отдельно.';
  } else {
    $('#bid').textContent = pref ? 'Мал бюджет' : 'Уточним сбор';
    note = pref
      ? 'При этих параметрах бюджета недостаточно даже для минимальной ставки. Измените объём, возраст или бюджет.'
      : 'Для ввоза без льготы нужна точная мощность и тип силовой установки. Отправьте параметры, чтобы получить персональную смету.';
  }
  $('#quote-note').textContent = note;
  const params = [
    market.name,
    rub(value) + ' до Владивостока',
    cc + ' см³',
    ageNames[age],
    pref ? 'личный ввоз по льготе' : 'без льготы',
  ];
  if (lot) params.push('ориентир покупки ' + $('#bid').textContent);
  $('#calc-ask').href = waLink('Здравствуйте! Прошу проверить расчёт подбора: ' + params.join(', ') + '.');
}
function setupStories() {
  const stories = [
    ['Выбор Татьяны', 'Toyota Passo', $('#story-desc').textContent],
    [
      'Выбор Дмитрия',
      'Toyota RAV4',
      'Первый заказ Дмитрия из Японии. До покупки он изучил фотографии и аукционный лист. При выдаче состояние кроссовера совпало с тем, что он увидел до торгов.',
    ],
    [
      'Выбор Михаила',
      'Suzuki Jimny Sierra',
      'Михаил выбрал компактный внедорожник и переживал за доставку. В дороге уточнял детали у команды, а на выдаче сверил состояние машины с договорённостями.',
    ],
  ];
  const buttons = $$('[data-story]');
  buttons.forEach((button, index) =>
    button.addEventListener('click', () => {
      buttons.forEach((other) => other.setAttribute('aria-pressed', String(other === button)));
      toggleImage($$('[data-story-photo]'), index);
      const [author, name, text] = stories[index];
      $('#story-author').textContent = author;
      $('#story-title').textContent = name;
      $('#story-desc').textContent = text;
      $('#story-ask').dataset.model = name;
      animateIn($('.story-body'));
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
    if (!mobile.matches) return;
    const active = index();
    const value = (active + 1) + ' / ' + cards.length;
    if (counter.textContent !== value) counter.textContent = value;
    previous.disabled = active === 0;
    next.disabled = active === cards.length - 1;
  }

  function go(delta) {
    list.scrollTo({ left: (index() + delta) * step(), behavior: reduced.matches ? 'instant' : 'smooth' });
  }

  previous.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
  list.addEventListener('scroll', sync, { passive: true });
  new ResizeObserver(sync).observe(list);
  mobile.addEventListener('change', sync);
  sync();
}
function setupMap() {
  const error = $('.map-error');
  if (!window.L) {
    error.hidden = false;
    return;
  }
  const coords = [43.12656, 131.914381];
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
  tile.on('tileload', () => {
    loaded = true;
    error.hidden = true;
  });
  tile.on('load', () => {
    error.hidden = loaded;
  });
  tile.addTo(map);
  const icon = L.divIcon({
    className: '',
    html: '<span class="pin-label">FUJIMA AUTO</span>',
    iconSize: [115, 38],
    iconAnchor: [0, 38],
  });
  L.marker(coords, { icon, title: 'Fujima Auto' })
    .addTo(map)
    .bindPopup('Fujima Auto<br>Проспект Красного Знамени, 91');
}
if ($('#calculator')) {
  setupMarkets();
  updateQuote();
  $('#calculator').addEventListener('input', (event) => {
    updateQuote();
    if (event.target.id !== 'budget') animateIn($('#bid'));
  });
  $$('.market-calc').forEach((link) =>
    link.addEventListener('click', () => {
      $('input[name=country][value=' + link.dataset.country + ']').checked = true;
      updateQuote();
    }),
  );
  setupStories();
  setupReviewSlider();
  $$('.questions button').forEach((button) =>
    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') !== 'true';
      button.setAttribute('aria-expanded', String(open));
      button.closest('article').classList.toggle('open', open);
      document.getElementById(button.getAttribute('aria-controls')).inert = !open;
    }),
  );
  const form = $('#brief');
  $$('[data-model]').forEach((link) =>
    link.addEventListener('click', () => {
      form.elements.model.value = link.dataset.model;
      form.elements.model.setCustomValidity('');
    }),
  );
  for (const field of [form.elements.city, form.elements.model]) {
    field.addEventListener('input', () =>
      field.setCustomValidity(field.value.trim() ? '' : 'Заполните поле.'),
    );
  }
  form.addEventListener('formdata', (event) => {
    const data = event.formData;
    const text = [
      'Здравствуйте! Хочу подобрать автомобиль.',
      'Модель: ' + data.get('model').trim(),
      'Бюджет: ' + data.get('wish'),
      'Город выдачи: ' + data.get('city').trim(),
    ].join('\n');
    for (const field of ['model', 'wish', 'city']) data.delete(field);
    data.set('text', text);
  });
  const mapObserver = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting) {
        mapObserver.disconnect();
        setupMap();
      }
    },
    { rootMargin: '650px' },
  );
  mapObserver.observe($('#map'));
  if (!reduced.matches) {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.remove('waiting');
            observer.unobserve(entry.target);
          }
        }),
      { threshold: 0.06 },
    );
    $$(
      '.section-head,.market-layout,.lot,.sheet,.notes article,.timeline li,.story-text,.fees>div,.news,.review-grid,.questions article,.contact-details,.request-grid>div,.cost-story>div,.wordmark',
    ).forEach((el) => {
      el.classList.add('reveal', 'waiting');
      observer.observe(el);
    });
  }
}
const cursor = $('#cursor');
if (cursor && matchMedia('(hover:hover) and (pointer:fine)').matches) {
  document.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      document.body.classList.add('has-cursor');
      cursor.className =
        'on' +
        (e.target.closest('a,button,label,input') ? ' link' : e.target.closest('img') ? ' photo' : '');
      cursor.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)';
    },
    { passive: true },
  );
  document.addEventListener('pointerleave', () => (cursor.className = ''));
}
