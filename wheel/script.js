'use strict';
(() => {
  const one = (q, root = document) => root.querySelector(q);
  const all = (q, root = document) => Array.from(root.querySelectorAll(q));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let keys = false;
  const inputMode = keyboard => {
    keys = keyboard;
    document.documentElement.classList.toggle('keyboard', keys);
  };
  document.addEventListener('keydown', () => inputMode(true), true);
  document.addEventListener('pointerdown', () => inputMode(false), true);
  const reveal = (node, y = 6, duration = 210) => {
    if (reduced.matches || keys || !node.animate) return;
    node.getAnimations().forEach(a => a.cancel());
    node.animate([{opacity:.4, transform:'translateY('+y+'px)'},{opacity:1, transform:'none'}],
      {duration,easing:'cubic-bezier(.23,1,.32,1)'});
  };

  // Horizontal gestures leave the page's native vertical scrolling enabled.
  function swipe(el, advance) {
    let start;
    el.addEventListener('touchstart', e => {
      start = e.touches.length === 1 && !e.target.closest('button,a') ? e.touches[0] : null;
    }, {passive:true});
    el.addEventListener('touchcancel', () => start = null);
    el.addEventListener('touchend', e => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.clientX;
      const dy = e.changedTouches[0].clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > 44 && Math.abs(dx) > 1.6 * Math.abs(dy)) advance(dx < 0 ? 1 : -1);
    }, {passive:true});
  }

  const scene = one('.scene');
  const postButtons = all('.posts button');
  const photos = all('.photos > img');
  const upstairs = one('.upstairs');
  const title = one('h1');
  const subtitle = one('.slide-text p');
  const sourceSwitch = one('.source-switch');
  const sourceButtons = all('button', sourceSwitch);
  const priceLink = one('.hero-actions a');
  const rates = all('.rate>label input');
  const motor = one('[name=motor]');
  const vehicle = one('#car-kind');
  const oil = all('input[name=source]');
  const slides = [
    {title:title.innerHTML, intro:subtitle.textContent, rate:motor, label:'Замена в двигателе'},
    {title:'Развал-схождение<br>на Hunter 3D<span>.</span>', intro:'Машину уводит в сторону или шины стираются неравномерно?',
      rate:one('[name=align]'), label:'Развал-схождение', terms:'Проверим и отрегулируем углы установки колёс.'},
    {title:'Диагностика<br>ходовой<span>.</span>', intro:'Осмотрим подвеску и выясним, откуда при движении появляется стук.',
      rate:one('[name=check]'), label:'Диагностика', terms:'Ремонт ходовой и стоек считаем отдельно после осмотра.'},
    {title:'Масла<br>и фильтры<span>.</span>', intro:'Вход по красной лестнице. Масла продаём в канистрах и на розлив.',
      label:'Магазин Wheel', detail:'2 этаж', terms:'Для подбора укажите марку, модель, год и объём двигателя.', subject:'Подбор масла и расходников'}
  ];
  let post = 0;
  function updateOffer() {
    const slide = slides[post];
    const source = oil[1].checked ? 1 : 0;
    sourceButtons.forEach((b,n) => b.setAttribute('aria-pressed', String(n === source)));
    sourceSwitch.hidden = post !== 0;
    upstairs.classList.toggle('visible', post === 3 || (post === 0 && source === 1));
    if (post !== 3) photos.forEach((image,n) => image.classList.toggle('active', n === post));
    const car = vehicle.value;
    const quote = one('.quote');
    const amount = slide.detail || one('b',slide.rate.parentNode).textContent;
    if (one('span',quote).textContent !== slide.label) one('span',quote).textContent = slide.label;
    if (one('strong',quote).textContent !== amount) one('strong',quote).textContent = amount;
    const terms = slide.terms || (car === 'euro' ? 'Европейский легковой. Снятие и установка защиты отдельно.' :
      car === 'truck' ? 'Грузовой автомобиль. Стоимость зависит от модели.' :
      'Для легковых, кроме европейских. Масло и фильтр отдельно.');
    if (one('.terms').textContent !== terms) one('.terms').textContent = terms;
    one('span',priceLink).textContent = !slide.rate ? 'В магазин' :
      slide.rate.checked ? 'Все цены' : 'В расчёт';
    priceLink.href = slide.rate ? '#prices' : '#station';
  }

  // Browsing posts may change the initial suggestion, never a hand-picked order.
  function pickRate() {
    const rate = slides[post].rate;
    if (!rate) return;
    if (!changed) rates.forEach(c => c.checked = c === rate);
    else rate.checked = true;
    estimate();
  }
  priceLink.addEventListener('click', () => {
    if (slides[post].rate && !slides[post].rate.checked) pickRate();
  });
  sourceButtons.forEach((button,i) => button.onclick = () => {
    oil[i].checked = true;
    pickRate();
  });
  function showPost(i) {
    i = (i + slides.length) % slides.length;
    if (i === post) return;
    post = i;
    postButtons.forEach((button,n) => button.setAttribute('aria-pressed', String(n === post)));
    title.classList.toggle('long', post === 1);
    title.innerHTML = slides[post].title;
    subtitle.textContent = slides[post].intro;
    one('[data-post]').firstChild.textContent = post === 3 ? 'Подобрать масло ' : 'Записаться на СТО ';
    if (!changed && slides[post].rate) pickRate();
    else updateOffer();
  }
  postButtons.forEach((button,i) => button.addEventListener('click', () => showPost(i)));
  one('.prev', scene).onclick = () => showPost(post-1);
  one('.next', scene).onclick = () => showPost(post+1);
  scene.onkeydown = e => {
    if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    if (sourceButtons.includes(e.target)) {
      const button = sourceButtons[Number(e.key === 'ArrowRight')];
      button.focus({preventScroll:true});
      button.click();
      return;
    }
    showPost(post + (e.key === 'ArrowRight' ? 1 : -1));
    if (postButtons.includes(e.target)) postButtons[post].focus({preventScroll:true});
  };
  swipe(scene, dir => showPost(post + dir));
  all('details').forEach(d => d.ontoggle = () => { if (d.open) reveal(one('p',d)); });

  const burger = one('.burger');
  const menu = one('#menu');
  const booking = one('#booking');
  const viewer = one('#viewer');
  let returnTo, lockedY;
  function keepPosition() {
    if (lockedY !== undefined && Math.abs(scrollY - lockedY) > 1) scrollTo({top:lockedY,behavior:'instant'});
  }
  window.addEventListener('resize', () => {
    if (lockedY !== undefined) requestAnimationFrame(keepPosition);
  });
  function openDialog(el, trigger) {
    lockedY = scrollY;
    returnTo = trigger;
    el.showModal();
    el.scrollTop = 0;
    if (el === menu) burger.setAttribute('aria-expanded', 'true');
    if (!keys && !reduced.matches && el.animate) {
      const start = el === menu ? 'translateY(-18px)' : 'translateY(12px) scale(.985)';
      el.animate([{opacity:0,transform:start},{opacity:1,transform:'none'}],
        {duration:240,easing:'cubic-bezier(.23,1,.32,1)'});
    }
  }
  function closeDialog(el, restore = true) {
    el.close();
    keepPosition();
    lockedY = undefined;
    if (el === menu) burger.setAttribute('aria-expanded','false');
    if (restore && returnTo) returnTo.focus({preventScroll:true});
  }
  burger.onclick = () => openDialog(menu,burger);
  all('dialog').forEach(el => {
    one('.close',el).onclick = () => closeDialog(el);
    el.oncancel = e => { e.preventDefault(); closeDialog(el); };
    el.onclick = e => {
      if (e.target !== el) return;
      const rect = el.getBoundingClientRect();
      if (el === viewer || e.clientX < rect.left || e.clientX > rect.right ||
          e.clientY < rect.top || e.clientY > rect.bottom) closeDialog(el);
    };
  });
  all('a',menu).forEach(a => a.addEventListener('click', () => closeDialog(menu,false)));

  const result = one('[data-ares-result]');
  const reset = one('#reset');
  const formatter = new Intl.NumberFormat('ru-RU');
  const rub = n => formatter.format(n) + '\u00a0₽';
  const price = (low,high) => high === null ? 'от ' + rub(low) :
    low === high ? rub(low) : 'от ' + formatter.format(low) + ' до ' + rub(high);
  let summary = '', changed = false, lastSelection = '';
  const selection = () => [vehicle.value, oil[1].checked, ...rates.map(c => c.checked)].join('|');
  const quick = one('.quick-total');
  let editing = false, nearTotal = false;
  function showQuick() {
    quick.hidden = !(changed && editing && !nearTotal && summary);
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.target.id === 'estimate-total') nearTotal = entry.isIntersecting;
        else editing = entry.isIntersecting;
      }
      showQuick();
    }, {rootMargin:'-76px 0px 0px'});
    observer.observe(one('.rates'));
    observer.observe(one('#estimate-total'));
  }
  function estimate(animate = true) {
    lastSelection = selection();
    const shop = oil[1].checked;
    const kind = vehicle.value;
    const [min,max] = kind === 'euro' ? [2000,2000] : kind === 'truck' ? [1500,null] :
      shop ? [0,0] : [1000,3000];
    one('#motor-rate').textContent = price(min,max);
    one('#condition').textContent = kind === 'euro' ?
      'Для европейских машин замена стоит 2 000 ₽. Снятие и установка защиты двигателя оплачиваются отдельно.' :
      kind === 'truck' ? 'Для грузовых машин замена стоит от 1 500 ₽. Итог зависит от автомобиля.' :
      'При покупке масла в Wheel сама замена бесплатна. Для европейских авто работа стоит 2 000 ₽, для грузовых от 1 500 ₽.';
    const list = one('#selected');
    list.replaceChildren();
    const lines = [], extra = [];
    let low = 0, high = 0, priced = 0;
    rates.filter(c => c.checked).forEach(c => {
      const label = c.nextElementSibling.textContent;
      const item = document.createElement('li');
      const name = document.createElement('span');
      name.textContent = label;
      item.append(name);
      list.append(item);
      if (c.name === 'gear') {
        const amount = document.createElement('small');
        amount.textContent = 'По модели';
        item.append(amount);
        lines.push(label + '. Уточните стоимость работы и жидкости.');
        extra.push('Замену в коробке и жидкость посчитаем по модели.');
        return;
      }
      const from = c === motor ? min : Number(c.dataset.low);
      const to = c === motor ? max : Number(c.dataset.high || c.dataset.low);
      low += from;
      high = (high === null || to === null) ? null : high + to;
      priced++;
      const sum = document.createElement('small');
      sum.textContent = price(from,to);
      item.append(sum);
      let text = label + ', ' + sum.textContent + ' за работу';
      if (c === motor) {
        text += '. ' + (kind === 'car' ? 'Легковой автомобиль, не европейский' : vehicle.selectedOptions[0].textContent) + ', ' + (shop ? 'масло куплю у вас' : 'масло своё');
        extra.push(shop ? 'Масло и фильтр оплачиваются отдельно.' : 'Фильтр в сумму не входит.');
        extra.push('Уточните доплату за снятие и установку защиты двигателя.');
      }
      if (c.name === 'pads') extra.push('Колодки оплачиваются отдельно.');
      if (c.name === 'ac') extra.push('Фреон оплачивается отдельно.');
      lines.push(text + '.');
    });
    const total = priced ? price(low,high) : lines.length ? 'Расчёт по модели' : 'Нет выбранных работ';
    result.textContent = total;
    one('.bottom-line').textContent = priced ? (lines.length > priced ? 'За работу без замены в коробке' : 'За работу') : 'Ваш выбор';
    one('#extras').textContent = extra.join(' ') || (priced ? 'В сумму включена только работа.' : 'Отметьте нужные работы или опишите задачу при записи.');
    summary = lines.join('\n');
    if (priced && lines.length > 1) summary += '\n' + one('.bottom-line').textContent + ' ' + total + '.';
    one('span',quick).textContent = (priced && priced < lines.length ? 'Без КПП ' : '') + total;
    showQuick();
    updateOffer();
    if (changed && animate) reveal(result,4);
  }
  one('.rates').addEventListener('change', e => {
    changed = true;
    if (e.target === vehicle || oil.includes(e.target)) motor.checked = true;
    estimate();
  });
  reset.onclick = () => {
    changed = true;
    rates.forEach(c => c.checked = false);
    vehicle.selectedIndex = 0;
    oil[0].checked = true;
    estimate();
  };
  estimate();
  // History navigation can restore form fields after the initial calculation.
  window.addEventListener('pageshow', () => {
    setTimeout(() => {
      if (selection() === lastSelection) return;
      changed = true;
      estimate(false);
    }, 0);
  });

  const subject = one('#subject');
  const model = one('#model');
  const note = one('#note');
  function draft() {
    const fromEstimate = subject.value === 'total';
    const store = subject.value === slides[3].subject;
    one('#book-heading').textContent = store ? 'Подбор масла' : 'Запись на СТО';
    one('#booking>p').textContent = store ?
      'Укажите машину и объём двигателя. Наличие и стоимость уточним в WhatsApp.' :
      'Выберите услугу и напишите, когда удобно приехать. Время согласуем в WhatsApp.';
    one('#order-summary').hidden = !fromEstimate;
    one('#order-summary').textContent = fromEstimate ? summary : '';
    let message = 'Здравствуйте! Хочу обратиться в Wheel на Фадеева, 42 ст3.\n';
    message += fromEstimate ? summary : subject.value + '.';
    if (model.value.trim()) message += '\nМоя машина ' + model.value.trim();
    if (note.value.trim()) message += '\n' + note.value.trim();
    message += store ? '\nПодскажите, что есть в наличии и сколько стоит?' :
      '\nПодтвердите, пожалуйста, стоимость работы и материалов отдельно. На какое время можно записаться?';
    one('#send').href = 'https://wa.me/79147060686?text=' + encodeURIComponent(message);
  }
  one('#order').oninput = draft;
  one('#order').onchange = draft;
  one('#order').onsubmit = e => {e.preventDefault(); draft(); one('#send').click();};
  all('.book').forEach(button => button.onclick = () => {
    const fromMenu = menu.open;
    if (fromMenu) closeDialog(menu,false);
    const fromCalc = button.hasAttribute('data-estimate');
    const fromScene = button.hasAttribute('data-post');
    const slide = slides[post];
    if (fromScene && slide.rate && !slide.rate.checked) pickRate();
    subject.options[0].disabled = subject.options[0].hidden = !summary;
    const store = !slide.rate && (fromScene || (!changed && !fromCalc));
    subject.value = store ? slide.subject : summary ? 'total' : 'Другая работа';
    draft();
    openDialog(booking,fromMenu ? burger : button);
  });

  const pictures = all('.album img');
  const large = one('#enlarged');
  let current = 0;
  function showPhoto(i) {
    current = (i+pictures.length) % pictures.length;
    const pic = pictures[current];
    large.src = pic.src;
    large.alt = pic.alt;
    one('figcaption span',viewer).textContent = pic.alt;
    for (const offset of [1,-1]) pictures[(current+offset+pictures.length)%pictures.length].loading = 'eager';
    reveal(large,4);
  }
  pictures.forEach((img,i) => img.parentNode.onclick = () => {showPhoto(i); openDialog(viewer,img.parentNode);});
  one('.prev',viewer).onclick = () => showPhoto(current-1);
  one('.next',viewer).onclick = () => showPhoto(current+1);
  viewer.onkeydown = e => {
    if (e.key === 'ArrowRight') showPhoto(current+1);
    if (e.key === 'ArrowLeft') showPhoto(current-1);
  };
  swipe(large, delta => showPhoto(current+delta));

  // Request ordinary public map tiles only after an explicit request to see the map.
  const mapEl = one('#map'), toggle = one('#map-toggle'), status = one('#map-message');
  const coords = [43.099472,131.963812];
  let map, layer, timer;
  function displayMap(visible) {
    mapEl.hidden = !visible;
    toggle.setAttribute('aria-expanded',String(visible));
    one('span',toggle).textContent = visible ? 'Фото въезда' : 'Показать на карте';
    one('use',toggle).setAttribute('href',visible ? '#close' : '#pin');
    status.hidden = true;
    clearTimeout(timer);
  }
  function mapError() {
    if (mapEl.hidden) return;
    displayMap(false);
    status.textContent = 'Карта не загрузилась. Можно открыть адрес в 2ГИС.';
    status.hidden = false;
  }
  toggle.onclick = () => {
    if (!mapEl.hidden) {displayMap(false); return;}
    displayMap(true);
    if (!window.L) {mapError();return;}
    if (!map) {
      map = L.map(mapEl,{scrollWheelZoom:false,dragging:!L.Browser.mobile,zoomAnimation:!reduced.matches,
        fadeAnimation:!reduced.matches,attributionControl:true}).setView(coords,16);
      map.attributionControl.setPrefix(false);
      L.marker(coords,{title:'Wheel, Фадеева, 42 ст3',alt:'Wheel',icon:L.divIcon({
        className:'marker',html:'<img src="img/wheel.svg" alt="Wheel">',iconSize:[84,49],iconAnchor:[42,56]
      })}).addTo(map).bindPopup('СТО Wheel<br>ул. Фадеева, 42 ст3');
      new ResizeObserver(() => {if (!mapEl.hidden) map.invalidateSize();}).observe(mapEl);
    }
    map.invalidateSize().setView(coords,16);
    if (layer) map.removeLayer(layer);
    let loaded = false;
    timer = setTimeout(mapError,10000);
    layer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
      maxZoom:19,minZoom:13,attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>'
    });
    layer.on('tileload', () => {loaded=true; clearTimeout(timer);});
    layer.once('load', () => {if(!loaded) mapError();});
    layer.addTo(map);
  };
})();
