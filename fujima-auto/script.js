'use strict';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let lenis;
function syncScrolling() {
  lenis?.destroy();
  lenis = !reducedMotion.matches && window.Lenis
    ? new Lenis({ lerp: 0.1, smoothWheel: true, autoRaf: true })
    : null;
  if (document.body.classList.contains('mopen')) lenis?.stop();
}
syncScrolling();
reducedMotion.addEventListener('change', syncScrolling);

// Механика меню и блокировки прокрутки адаптирована из reuse/krasota/index.html.
const burger = $('#burger');
const drawer = $('#mm');
function lock(on) {
  if (lenis) on ? lenis.stop() : lenis.start();
  document.body.style.overflow = on ? 'hidden' : '';
}
function menu(open, restoreFocus = true) {
  document.body.classList.toggle('mopen', open);
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  drawer.inert = !open;
  $('main').inert = open;
  $('footer').inert = open;
  lock(open);
  if (open) drawer.querySelector('nav a').focus({ preventScroll: true });
  else if (restoreFocus) burger.focus({ preventScroll: true });
}
burger.addEventListener('click', () => menu(!document.body.classList.contains('mopen')));
window.addEventListener('resize', () => {
  if (window.innerWidth > 950 && document.body.classList.contains('mopen')) menu(false, false);
});
document.addEventListener('keydown', (event) => {
  if (!document.body.classList.contains('mopen')) return;
  if (event.key === 'Escape') menu(false);
  if (event.key !== 'Tab') return;
  const last = drawer.querySelector('.phone');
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
  if (!link) return;
  if (document.body.classList.contains('mopen')) menu(false, false);
  const id = link.getAttribute('href');
  if (id && id.startsWith('#') && id.length > 1) {
    const target = document.getElementById(id.slice(1));
    if (!target) return;
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    if (lenis) {
      event.preventDefault();
      if (location.hash !== id) history.pushState(null, '', id);
      lenis.scrollTo(target, { offset: -12, duration: 0.45, immediate: event.detail === 0 });
    }
  }
});

const money = (value) => new Intl.NumberFormat('ru-RU').format(value) + ' ₽';
const marketNames = { japan: 'Япония', korea: 'Корея', china: 'Китай' };
const whatsapp = 'https://wa.me/79949977759?text=';
function commission(market, price) {
  if (market === 'korea') return 10000;
  if (market !== 'japan') return null;
  if (price < 500000) return 30000;
  if (price > 500000 && price < 2000000) return 50000;
  return null;
}
function updateQuote() {
  const priceField = $('#purchase');
  const market = $('input[name="market"]:checked').value;
  const price = priceField.valueAsNumber;
  const expenses = $$('.expense');
  const quoteLink = $('#calc-ask');
  const rateNotes = {
    japan: 'Комиссия 30 000 ₽ при цене ниже 500 тыс. ₽ и 50 000 ₽ при цене выше 500 тыс. и ниже 2 млн ₽. Для остальных сумм уточним тариф.',
    korea: 'Комиссия за подбор и организацию привоза из Кореи фиксированная, 10 000 ₽.',
    china: 'Для Китая комиссия в прайсе не указана. Уточним её по выбранному автомобилю.'
  };
  $('#rate-note').textContent = rateNotes[market];
  const invalid = !priceField.value || !priceField.validity.valid || expenses.some(input => !input.validity.valid);
  if (invalid) {
    $('#fee').textContent = '…';
    $('#total').textContent = '…';
    $('#sum-label').textContent = 'Расчёт';
    $('#calc-note').textContent = 'Введите цену авто от 1 до 999 999 999 ₽ и проверьте расходы. Все суммы указываются в целых рублях.';
    quoteLink.removeAttribute('href');
    quoteLink.setAttribute('aria-disabled', 'true');
    return;
  }
  quoteLink.removeAttribute('aria-disabled');
  const fee = commission(market, price);
  const filled = expenses.filter(input => input.value !== '');
  const sum = price + (fee || 0) + filled.reduce((acc, input) => acc + input.valueAsNumber, 0);
  const complete = fee !== null && filled.length === expenses.length;
  const label = complete ? 'Ориентир под ключ' : (fee !== null && !filled.length ? 'Авто с комиссией' : 'Учтённая сумма');
  $('#fee').textContent = fee === null ? 'Уточним по машине' : money(fee);
  $('#total').textContent = money(sum);
  $('#sum-label').textContent = label;
  const pending = expenses.filter(input => !input.value).map(input => input.dataset.item);
  if (fee === null) pending.unshift('комиссия');
  $('#calc-note').textContent = complete
    ? 'По введённым суммам. Проверим все расходы по выбранному автомобилю.'
    : 'Отдельно в расчёте нужно учесть: ' + pending.join(', ') + '.';
  const lines = ['Здравствуйте! Хочу обсудить расчёт автомобиля.', 'Страна: ' + marketNames[market],
    'Цена авто: ' + money(price), 'Комиссия: ' + (fee === null ? 'нужно уточнить' : money(fee))];
  for (const input of filled) lines.push(input.dataset.item + ': ' + money(input.valueAsNumber));
  lines.push(label + ': ' + money(sum));
  if (pending.length) lines.push('Прошу уточнить: ' + pending.join(', ') + '.');
  quoteLink.href = whatsapp + encodeURIComponent(lines.join('\n'));
}
if ($('#calculator')) {
  const items = ['перевозка', 'таможенные платежи и утильсбор', 'лаборатория и документы'];
  $$('.expense').forEach((input, index) => input.dataset.item = items[index]);
  $('#calculator').addEventListener('input', updateQuote);
  $$('[data-market]').forEach(link => link.addEventListener('click', () => {
    $('input[value="' + link.dataset.market + '"]').checked = true;
    updateQuote();
  }));
  updateQuote();
}
const brief = $('#brief');
if (brief) {
  for (const field of [brief.elements.model, brief.elements.city]) {
    field.addEventListener('input', () => field.setCustomValidity(field.value.trim() ? '' : 'Заполните поле.'));
  }
  brief.addEventListener('formdata', (event) => {
    const data = event.formData;
    const text = ['Здравствуйте! Хочу подобрать автомобиль.', 'Модель: ' + data.get('model').trim(),
      'Бюджет под ключ: ' + money(Number(data.get('budget'))), 'Город выдачи: ' + data.get('city').trim()].join('\n');
    for (const key of ['model', 'budget', 'city']) data.delete(key);
    data.set('text', text);
  });
}
const mapButton = $('#show-map');
if (mapButton) {
  let map;
  mapButton.addEventListener('click', () => {
    const panel = $('#map');
    const cover = $('#map-cover');
    if (!window.L) {
      $('#map-status').textContent = 'Расположение офиса доступно по ссылке «Маршрут в 2ГИС».';
      return;
    }
    cover.hidden = true;
    panel.hidden = false;
    if (map) map.remove();
    const coords = [43.12656, 131.914381];
    map = L.map(panel, { scrollWheelZoom: false }).setView(coords, 16);
    map.attributionControl.setPrefix(false);
    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map);
    let loaded = 0;
    tiles.on('tileload', () => loaded++);
    tiles.once('load', () => {
      if (loaded) return;
      panel.hidden = true;
      cover.hidden = false;
      $('#map-status').textContent = 'Карта недоступна. Можно открыть маршрут в 2ГИС.';
      mapButton.textContent = 'Загрузить ещё раз';
      mapButton.focus({preventScroll:true});
    });
    L.marker(coords, {title:'Fujima Auto',icon:L.divIcon({className:'map-marker',iconSize:[18,18],iconAnchor:[9,9]})}).addTo(map).bindPopup('Fujima Auto<br>Проспект Красного Знамени, 91');
  });
}

const cars = {
  passo: {name:'Toyota Passo', text:'Для городских поездок Татьяна выбрала компактную Passo 2022 года. Среди четырёх вариантов ей подошёл автомобиль с литровым мотором, передним приводом и аукционной оценкой 4,5.'},
  rav4: {name:'Toyota RAV4', text:'Дмитрий впервые заказывал авто из Японии. Перед покупкой он посмотрел фотографии и аукционный лист. В отзыве о своём RAV4 отметил, что состояние при выдаче совпало с ожиданиями.'},
  jimny: {name:'Suzuki Jimny Sierra', text:'Михаил заказывал Jimny Sierra и переживал за доставку. В пути он уточнял детали у команды, а при выдаче осмотрел внедорожник и убедился, что машина соответствует договорённостям.'}
};
if ($('#cars')) {
  const selectors = $$('[data-car]');
  let selected = 'passo';
  for (const button of selectors) {
    button.addEventListener('click', () => {
      selected = button.dataset.car;
      const car = cars[selected];
      $('#car-name').textContent = car.name;
      $('#car-text').textContent = car.text;
      $('#car-img').src = 'img/' + selected + '.webp';
      $('#car-img').alt = car.name;
      selectors.forEach(option => option.setAttribute('aria-pressed', String(option === button)));
    });
  }
  $('#car-ask').addEventListener('click', () => {
    brief.elements.model.value = cars[selected].name;
    brief.elements.model.setCustomValidity('');
  });
}
