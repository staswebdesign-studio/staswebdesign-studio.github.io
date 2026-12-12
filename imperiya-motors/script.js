(() => {
  const WA = '79294033999';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const waLink = t => `https://wa.me/${WA}?text=${encodeURIComponent(t)}`;

  /* WhatsApp с готовым текстом */
  $$('.js-wa').forEach(a => { if (a.dataset.text) a.href = waLink(a.dataset.text); });

  /* Плавная прокрутка */
  let lenis = null;
  if (window.Lenis && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
  const goTo = id => {
    const el = $(id); if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: -72 }); else el.scrollIntoView({ behavior: 'smooth' });
  };
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    e.preventDefault(); closeMenu(); goTo(id);
  }));

  /* Шапка */
  const hdr = $('#hdr');
  const fab = $('.fab');
  const calc = $('.calc');
  if (fab && calc) {
    const calcObserver = new IntersectionObserver(([entry]) => {
      fab.classList.toggle('over-calc', entry.isIntersecting);
    });
    calcObserver.observe(calc);
  }
  const onScroll = () => { hdr.classList.toggle('solid', scrollY > 40); fab && fab.classList.toggle('hide', scrollY < innerHeight * .8); };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* Мобильное меню */
  const burger = $('#burger'), mm = $('#mm');
  function closeMenu() {
    document.body.classList.remove('menu-open');
    burger.setAttribute('aria-expanded', 'false'); mm.setAttribute('aria-hidden', 'true');
    lenis && lenis.start();
  }
  burger.addEventListener('click', () => {
    const open = !document.body.classList.contains('menu-open');
    if (!open) return closeMenu();
    mm.scrollTop = 0;
    document.body.classList.add('menu-open');
    burger.setAttribute('aria-expanded', 'true'); mm.setAttribute('aria-hidden', 'false');
    lenis && lenis.stop();
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

  /* Открыто сейчас (Хабаровск, UTC+10) */
  const h = (new Date().getUTCHours() + 10) % 24;
  const open = h >= 9 && h < 19;
  const dot = $('#dot'); if (dot && !open) dot.classList.add('off');
  const ho = $('.js-open'); if (ho) ho.textContent = open ? 'открыто до 19:00' : 'откроемся в 9:00';

  /* Появление при прокрутке */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  $$('.rv').forEach((el, i) => { el.style.transitionDelay = (i % 3) * 70 + 'ms'; io.observe(el); });

  /* Вкладки стран */
  const tabs = $$('.ctab');
  tabs.forEach(t => t.addEventListener('click', () => {
    tabs.forEach(x => {
      const on = x === t; x.setAttribute('aria-selected', on);
      $('#' + x.getAttribute('aria-controls')).hidden = !on;
    });
  }));

  /* Аккордеон */
  $$('.acc-q').forEach(q => q.addEventListener('click', () => {
    const it = q.parentElement, on = !it.classList.contains('open');
    it.classList.toggle('open', on); q.setAttribute('aria-expanded', on);
  }));

  /* ===== Калькулятор: бюджет под ключ → ставка на аукционе ===== */
  const RATE = { jp: 0.524668, kr: 0.0617181, cn: 12.3869, eur: 93.2316 };
  const CUR = { jp: '¥', kr: '₩', cn: 'юаней' };
  const NAME = { jp: 'Японии', kr: 'Кореи', cn: 'Китая' };
  const LOGI = { jp: { local: 110000, ship: 60000, way: 'Фрахт до Владивостока' },
                 kr: { local: 1500000, ship: 95000, way: 'Паром до Владивостока' },
                 cn: { local: 9000, ship: 150000, way: 'Доставка через границу' } };
  const FEE_BROKER = 45000, FEE_LAB = 30000, FEE_US = 50000, FEE_KHV = 35000;
  const fmt = v => Math.round(v).toLocaleString('ru-RU').replace(/\s/g, ' ');
  const rub = v => fmt(v) + ' ₽';

  function duty(valRub, cc, age) {
    const eur = valRub / RATE.eur;
    if (age === 0) {
      const t = [[8500, .54, 2.5], [16700, .48, 3.5], [42300, .48, 5.5], [84500, .48, 7.5], [169000, .48, 15], [Infinity, .48, 20]].find(r => eur <= r[0]);
      return Math.max(eur * t[1], cc * t[2]) * RATE.eur;
    }
    const tb = age === 3 ? [[1000, 1.5], [1500, 1.7], [1800, 2.5], [2300, 2.7], [3000, 3], [Infinity, 3.6]]
                         : [[1000, 3], [1500, 3.2], [1800, 3.5], [2300, 4.8], [3000, 5], [Infinity, 5.7]];
    return cc * tb.find(r => cc <= r[0])[1] * RATE.eur;
  }
  const custFee = v => [[200000, 1067], [450000, 2134], [1200000, 4269], [2700000, 11746], [4200000, 16524], [5500000, 21344], [7000000, 27540], [Infinity, 30000]].find(r => v <= r[0])[1];
  const util = (age, pref) => pref ? (age === 0 ? 3400 : 5200) : null;

  function breakdown(c, lot, cc, age, pref) {
    const val = lot * RATE[c];
    const L = [
      ['Лот на аукционе', val],
      ['Расходы в стране покупки', LOGI[c].local * RATE[c]],
      [LOGI[c].way, LOGI[c].ship],
      ['Таможенная пошлина', duty(val, cc, age)],
      ['Утильсбор', util(age, pref) ?? 0],
      ['Таможенный сбор', custFee(val)],
      ['Брокер, СВХ, лаборатория, ЭПТС', FEE_BROKER + FEE_LAB],
      ['Доставка до Хабаровска', FEE_KHV],
      ['Услуги Империя моторс', FEE_US]
    ];
    return { L, total: L.reduce((s, x) => s + x[1], 0) };
  }
  function maxLot(c, budget, cc, age, pref) {
    let lo = 0, hi = budget / RATE[c];
    if (breakdown(c, 0, cc, age, pref).total > budget) return null;
    for (let i = 0; i < 50; i++) {
      const mid = (lo + hi) / 2;
      breakdown(c, mid, cc, age, pref).total <= budget ? lo = mid : hi = mid;
    }
    const step = c === 'kr' ? 100000 : c === 'cn' ? 1000 : 10000;
    return Math.floor(lo / step) * step;
  }

  const st = { c: 'jp', cc: 1500, age: 3 };
  const bud = $('#k-budget'), hp = $('#k-hp');
  const ageTxt = { 0: 'до 3 лет', 3: 'от 3 до 5 лет', 5: 'старше 5 лет' };
  function seg(id, key, num) {
    $$('#' + id + ' button').forEach(b => b.addEventListener('click', () => {
      $$('#' + id + ' button').forEach(x => x.setAttribute('aria-pressed', x === b));
      st[key] = num ? +b.dataset.v : b.dataset.v; render();
    }));
  }
  seg('k-country', 'c'); seg('k-cc', 'cc', true); seg('k-age', 'age', true);
  bud.addEventListener('input', render); hp.addEventListener('change', render);

  function render() {
    const b = +bud.value, pref = hp.checked;
    bud.style.setProperty('--p', ((b - bud.min) / (bud.max - bud.min) * 100) + '%');
    $('#o-budget').textContent = rub(b);
    $('#co-l').textContent = 'Ставка на аукционе ' + NAME[st.c] + ' до';
    const warn = $('#co-warn');
    if (!pref) {
      $('#co-big').textContent = 'по расчёту';
      $('#co-rub').textContent = 'утильсбор по мощности';
      $('#co-list').innerHTML = '';
      warn.hidden = false;
      warn.textContent = 'Свыше 160 л.с. утильсбор считается по мощности и может составить сотни тысяч рублей. Посчитаем вручную под конкретную модель.';
    } else {
      const lot = maxLot(st.c, b, st.cc, st.age, pref);
      if (lot === null || lot <= 0) {
        $('#co-big').textContent = 'мало';
        $('#co-rub').textContent = 'бюджета не хватит на расходы';
        $('#co-list').innerHTML = '';
        warn.hidden = false;
        warn.textContent = 'Для машины до 3 лет или с этим объёмом нужен бюджет больше. Попробуйте другой возраст или посмотрите машины в зале.';
      } else {
        warn.hidden = true;
        const r = breakdown(st.c, lot, st.cc, st.age, pref);
        $('#co-big').textContent = fmt(lot) + ' ' + CUR[st.c];
        $('#co-rub').textContent = rub(lot * RATE[st.c]);
        $('#co-list').innerHTML = r.L.map(x => `<li><span>${x[0]}${x[0] === 'Утильсбор' ? ' (льготный)' : ''}</span><b>${rub(x[1])}</b></li>`).join('')
          + `<li class="tot"><span>Итого под ключ</span><b>${rub(r.total)}</b></li>`;
      }
    }
    const ccTxt = st.cc === 1000 ? 'до 1,0 л' : (st.cc / 1000).toFixed(1).replace('.', ',') + ' л';
    $('#co-btn').href = waLink(`Здравствуйте! Хочу авто с аукциона ${NAME[st.c]} под ключ за ${fmt(b).replace(/ /g, ' ')} ₽. Объём ${ccTxt}, возраст ${ageTxt[st.age]}${pref ? ', до 160 л.с.' : ', мощнее 160 л.с.'} Подберёте варианты?`);
  }
  render();

  /* Форма заявки → WhatsApp */
  $('#form').addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const t = ['Здравствуйте! Заявка на подбор авто.',
      f.get('name') && 'Имя: ' + f.get('name'),
      f.get('phone') && 'Телефон: ' + f.get('phone'),
      'Откуда: ' + f.get('country'),
      'Бюджет под ключ: ' + f.get('budget'),
      f.get('wish') && 'Пожелания: ' + f.get('wish')].filter(Boolean).join('\n');
    window.open(waLink(t), '_blank', 'noopener');
  });

  /* Карта OSM */
  if (window.L && $('#map')) {
    const pos = [48.41447, 135.110215];
    const map = L.map('map', { scrollWheelZoom: false, zoomControl: true, attributionControl: true }).setView(pos, 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
    const icon = L.icon({
      iconUrl: 'favicon.svg?v=2',
      className: 'pin',
      iconSize: [48, 48],
      iconAnchor: [24, 24],
      popupAnchor: [0, -26]
    });
    L.marker(pos, { icon, alt: 'Империя моторс' }).addTo(map).bindPopup('<b>Империя моторс</b><br>Краснореченская, 90 лит 5А<br>Ежедневно с 9:00 до 19:00');
    map.attributionControl.setPrefix(false);
  }

  /* Курсор */
  const cur = $('#cur');
  if (matchMedia('(hover:hover) and (pointer:fine)').matches && cur) {
    document.body.classList.add('has-cur');
    addEventListener('mousemove', e => {
      cur.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
      cur.classList.add('on');
      const t = e.target;
      const photo = t.closest && t.closest('[data-cur=photo]') && !t.closest('a,button,.route');
      const link = t.closest && t.closest('a,button,input,select,textarea,label');
      cur.classList.toggle('photo', !!photo);
      cur.classList.toggle('link', !photo && !!link);
    }, { passive: true });
    document.addEventListener('mouseleave', () => cur.classList.remove('on'));
  }
})();
