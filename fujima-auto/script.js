const menuButton = document.querySelector('.menu-toggle');
const menu = document.querySelector('#menu');

function setMenu(open) {
  menu.classList.toggle('is-open', open);
  menuButton.setAttribute('aria-expanded', String(open));
}

menuButton.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
menu.addEventListener('click', event => {
  if (event.target.closest('a')) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.classList.contains('is-open')) {
    setMenu(false);
    menuButton.focus();
  }
});
matchMedia('(max-width: 900px)').addEventListener('change', () => setMenu(false));

const calculator = document.querySelector('#calc');
const request = document.querySelector('#request-form');
const moneyInputs = Array.from(calculator.querySelectorAll('input[type="number"]'));
const total = document.querySelector('#total');
const totalLabel = document.querySelector('#total-label');
const expensesOutput = document.querySelector('#expenses');
const feeOutput = document.querySelector('#fee');
const note = document.querySelector('#calc-note');
const attachment = document.querySelector('#attached');
const currency = new Intl.NumberFormat('ru-RU', {style: 'currency', currency: 'RUB', maximumFractionDigits: 0});
let attachedEstimate = '';

function commissionFor(country, price) {
  if (country === 'Корея') return 10000;
  if (country !== 'Япония' || price > 2000000 || price <= 0) return null;
  return price < 500000 ? 30000 : 50000;
}

function estimate() {
  const country = calculator.elements.country.value;
  const invalid = moneyInputs.some(input => !input.validity.valid);
  const amounts = moneyInputs.map(input => input.valueAsNumber || 0);
  const [price] = amounts;
  const expenses = amounts.reduce((sum, amount) => sum + amount, 0);
  const fee = invalid ? null : commissionFor(country, price);
  const complete = moneyInputs.every(input => input.value !== '');
  return {country, invalid, amounts, expenses, fee, complete, total: expenses + (fee ?? 0)};
}

function updateEstimate() {
  const result = estimate();
  totalLabel.textContent = result.complete && result.fee !== null ? 'Расчёт под ключ' : 'Промежуточная сумма';
  total.textContent = result.invalid ? 'Введите цену' : currency.format(result.total);
  expensesOutput.textContent = result.invalid ? 'Нет суммы' : currency.format(result.expenses);
  feeOutput.textContent = result.fee === null ? 'Не включена' : currency.format(result.fee);

  if (result.invalid) {
    note.textContent = 'Укажите цену авто и проверьте остальные суммы.';
  } else if (result.fee === null) {
    note.textContent = 'Для этого заказа комиссия в прайсе не указана. Сумма включает только введённые расходы.';
  } else if (!result.complete) {
    note.textContent = 'Добавьте доставку, платежи и оформление для расчёта под ключ.';
  } else {
    note.textContent = 'Ориентир по введённым расходам. Итог согласуем по выбранному автомобилю.';
  }
}

calculator.addEventListener('input', updateEstimate);
calculator.addEventListener('submit', event => event.preventDefault());

document.querySelectorAll('[data-country]').forEach(link => {
  link.addEventListener('click', () => {
    calculator.elements.country.value = link.dataset.country;
    updateEstimate();
  });
});

function clearAttachment() {
  attachedEstimate = '';
  attachment.hidden = true;
}

document.querySelectorAll('[data-request-country], [data-model]').forEach(link => {
  link.addEventListener('click', () => {
    clearAttachment();
    if (link.dataset.requestCountry) request.elements.market.value = link.dataset.requestCountry;
    if (link.dataset.model) {
      request.elements.market.value = 'Япония';
      request.elements.model.value = link.dataset.model;
    }
  });
});

document.querySelector('#transfer').addEventListener('click', event => {
  if (!calculator.reportValidity()) {
    event.preventDefault();
    return;
  }
  const result = estimate();
  const lines = moneyInputs.map((input, index) => {
    const label = input.labels[0].firstChild.textContent.trim();
    return label + ': ' + (input.value === '' ? 'не указано' : currency.format(result.amounts[index]));
  });
  const totalName = result.complete && result.fee !== null ? 'Ориентир под ключ' : 'Промежуточная сумма';
  attachedEstimate = ['Расчёт на сайте, ' + result.country, ...lines,
    'Комиссия: ' + (result.fee === null ? 'не включена' : currency.format(result.fee)),
    totalName + ': ' + currency.format(result.total)].join('\n');
  request.elements.market.value = result.country;
  attachment.hidden = false;
});

document.querySelector('#detach').addEventListener('click', clearAttachment);
request.elements.market.addEventListener('change', clearAttachment);
request.addEventListener('submit', event => {
  event.preventDefault();
  const budget = currency.format(request.elements.budget.valueAsNumber);
  const market = request.elements.market.value;
  const model = request.elements.model.value.trim();
  const message = [
    'Здравствуйте! Хочу подобрать автомобиль.',
    'Общий бюджет: ' + budget,
    'Страна покупки: ' + market,
    model && 'Модель и пожелания: ' + model,
    attachedEstimate
  ].filter(Boolean).join('\n');
  const chat = new URL(request.action);
  chat.searchParams.set('text', message);
  window.location.assign(chat.href);
});

const mapButton = document.querySelector('#load-map');
const mapStatus = document.querySelector('#map-status');

mapButton.addEventListener('click', () => {
  mapButton.disabled = true;
  mapButton.textContent = 'Загружаем карту…';
  if (!document.querySelector('link[href="js/leaflet.css"]')) {
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = 'js/leaflet.css';
    document.head.append(style);
  }

  function mapUnavailable() {
    mapButton.disabled = false;
    mapButton.textContent = 'Повторить загрузку карты';
    mapStatus.hidden = false;
    mapStatus.textContent = 'Карта сейчас недоступна. Координаты офиса можно открыть по метке.';
  }

  function openMap() {
    const pin = [43.12656, 131.914381];
    const fallback = document.querySelector('.map-location');
    const container = document.querySelector('#map');
    const map = L.map(container, {scrollWheelZoom: false}).setView(pin, 16);
    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    });
    let timer;
    tiles.once('tileload', () => {
      clearTimeout(timer);
      fallback.hidden = true;
      mapStatus.hidden = true;
      mapButton.hidden = true;
    });
    tiles.addTo(map);
    L.marker(pin, {
      icon: L.divIcon({className: '', html: '<div class="map-pin"></div>', iconSize: [25, 25], iconAnchor: [12, 24]}),
      title: 'Fujima Auto'
    }).bindPopup('Fujima Auto, проспект Красного Знамени, 91').addTo(map);
    timer = setTimeout(() => {
      map.remove();
      mapUnavailable();
    }, 4200);
  }

  if (window.L) {
    openMap();
  } else {
    const script = document.createElement('script');
    script.src = 'js/leaflet.js';
    script.onload = openMap;
    script.onerror = mapUnavailable;
    document.head.append(script);
  }
});

updateEstimate();
