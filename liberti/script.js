(() => {
  'use strict';
  const find = (selector, parent = document) => parent.querySelector(selector);
  const list = (selector, parent = document) => Array.from(parent.querySelectorAll(selector));
  const smallMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const easing = 'cubic-bezier(.23,1,.32,1)';
  let keyboard = false;
  addEventListener('keydown', () => { keyboard = true; }, true);
  addEventListener('pointerdown', () => { keyboard = false; }, true);
  const animate = (element, frames, duration, curve = easing) => {
    if (smallMotion.matches || keyboard || !element.animate) return;
    element.getAnimations().forEach(a => {
      if (!a.transitionProperty) a.cancel();
    });
    return element.animate(frames, { duration, easing:curve });
  };
  const indexText = n => String(n).padStart(2, '0');
  const menu = find('#menu');
  const toggle = find('[data-ares-menu]');
  const viewer = find('#viewer');
  let returnFocus;
  function show(dialog, source) {
    returnFocus = source;
    dialog.showModal();
    dialog.scrollTop = 0;
    find('.close', dialog).focus({preventScroll: true});
    if (dialog === menu) {
      toggle.setAttribute('aria-expanded', 'true');
      animate(dialog, [{transform:'translateY(-20px)',opacity:.2},{transform:'none',opacity:1}], 240);
    } else {
      animate(dialog, [{opacity:.1},{opacity:1}], 180);
    }
  }
  function hide(dialog) {
    dialog.close();
    toggle.setAttribute('aria-expanded', 'false');
    if (returnFocus && returnFocus.isConnected) returnFocus.focus({preventScroll:true});
    returnFocus = null;
  }
  toggle.addEventListener('click', () => show(menu,toggle));
  [menu, viewer].forEach(dialog => {
    find('.close',dialog).addEventListener('click', () => hide(dialog));
    dialog.addEventListener('cancel', e => { e.preventDefault(); hide(dialog); });
  });
  menu.addEventListener('click', e => {
    if (e.target.closest('a')) hide(menu);
  });

  // A horizontal flick changes just one photograph. Vertical scrolling stays native.
  function carousel(node, step) {
    find('.prev',node).addEventListener('click', () => step(-1, keyboard));
    find('.next',node).addEventListener('click', () => step(1, keyboard));
    node.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        step(e.key === 'ArrowRight' ? 1 : -1, true);
      }
    });
    let origin, skipClick = 0;
    node.addEventListener('touchstart', e => {
      skipClick = 0;
      origin = e.touches.length === 1 ? e.touches[0] : null;
    }, {passive:true});
    node.addEventListener('touchcancel', () => {origin = null;}, {passive:true});
    node.addEventListener('touchend', e => {
      if (!origin || !e.changedTouches[0]) return;
      const x = e.changedTouches[0].clientX - origin.clientX;
      const y = e.changedTouches[0].clientY - origin.clientY;
      origin = null;
      if (Math.abs(x) > 42 && Math.abs(x) > Math.abs(y)*1.5) {
        skipClick = performance.now() + 350;
        step(x > 0 ? -1 : 1);
      }
    }, {passive:true});
    node.addEventListener('click', e => {
      if (e.detail && performance.now() < skipClick) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
  }
  function imageNode(key, alt) {
    const img = new Image();
    img.draggable = false;
    img.alt = alt;
    img.src = 'img/' + key + '.webp';
    return img;
  }
  function display(node, key, alt, direction) {
    const img = imageNode(key, alt);
    const prior = node.lastElementChild;
    if (!prior || !direction || smallMotion.matches || keyboard || !img.animate) {
      node.replaceChildren(img);
      return;
    }
    // Each new print covers the previous one, even on successive taps.
    prior.setAttribute('aria-hidden','true');
    node.append(img);
    const incoming = animate(img, [
      {transform:'translateX('+(direction*102)+'%)'},
      {transform:'translateX(0)'}
    ], 296, 'cubic-bezier(.32,.72,0,1)');
    incoming.onfinish = () => prior.remove();
  }

  const tiles = list('.tile');
  const title = tile => find('.caption',tile).textContent.trim();
  const frames = [
    ['portrait','Либерти','Портрет с нежно-розовыми розами'],
    ['roses','Маникюр','Перламутровый маникюр с рисунком роз'],
    ['lashes','Ресницы','Наращивание ресниц с мягким изгибом'],
    ['brows','Брови','Чёткий контур бровей']
  ];
  const cover = find('.album-cover');
  const print = find('.print',cover);
  const openWork = find('.cover-work',cover);
  frames.slice(2).forEach(([key,,alt]) => imageNode(key,alt));
  let slide = 0;
  function advance(direction, instant, entry = direction) {
    slide = (slide + direction + frames.length) % frames.length;
    const [key,,alt] = frames[slide];
    const [next, name] = frames[(slide + 1) % frames.length];
    display(find('.picture',cover),key,alt,instant ? 0 : entry);
    find('.number',cover).textContent = indexText(slide+1);
    find('.cover-status',cover).textContent = 'Кадр '+(slide+1)+' из '+frames.length+'. '+alt;
    const tile = tiles.find(t => t.dataset.id === key);
    if (!tile && document.activeElement === openWork) cover.focus({preventScroll:true});
    openWork.hidden = !tile;
    if (tile) openWork.setAttribute('aria-label','Открыть работу в альбоме. '+title(tile));
    find('.thumbnail',print).replaceChildren(imageNode(next,''));
    find('em',print).textContent = name;
    print.setAttribute('aria-label','Следующий кадр, '+name.toLowerCase());
    if (!instant) animate(print,[{opacity:.65,transform:'translateY(8px) rotate(3deg) scale(.98)'},{opacity:1,transform:'none'}],240);
  }
  carousel(cover,advance);
  print.addEventListener('click', () => advance(1, keyboard, narrow.matches ? 1 : -1));
  const filters = list('.filters button');
  let current, group = [];
  function filter(button) {
    filters.forEach(b => b.setAttribute('aria-pressed',String(b === button)));
    tiles.forEach(tile => {tile.hidden = tile.dataset.kind !== button.textContent;});
    group = tiles.filter(tile => !tile.hidden);
  }
  filter(filters[0]);
  filters.forEach(button => button.addEventListener('click', () => {
    filter(button);
    animate(find('.tiles'),[{opacity:.35,transform:'translateY(6px)'},{opacity:1,transform:'none'}],230);
  }));
  function view(i, direction = 0) {
    current = (i+group.length) % group.length;
    const tile = group[current];
    display(find('.zoom-view'),tile.dataset.id,find('img',tile).alt,direction);
    find('.photo-meta h3').textContent = title(tile);
    find('.photo-meta p').textContent = tile.dataset.kind;
    find('.counter',viewer).lastChild.textContent = indexText(group.length);
    find('.number',viewer).textContent = indexText(current+1);
    find('.viewer-status',viewer).textContent = (current+1)+' из '+group.length+'. '+title(tile);
    [-1,1].forEach(n => find('img',group[(current+n+group.length)%group.length]).loading='eager');
  }
  openWork.addEventListener('click', () => {
    const tile = tiles.find(t => t.dataset.id === frames[slide][0]);
    if (!tile) return;
    filter(filters.find(b => b.textContent === tile.dataset.kind));
    view(group.indexOf(tile));
    show(viewer,openWork);
  });
  tiles.forEach(tile => tile.addEventListener('click', () => {
    view(group.indexOf(tile));
    show(viewer,tile);
  }));
  carousel(viewer, (dir,instant) => view(current+dir,instant ? 0 : dir));
  viewer.addEventListener('click', e => {
    if (e.target.classList.contains('viewer-in')) hide(viewer);
  });

  const buttons = list('.service');
  const sections = list('.group');
  const categories = list('.categories button');
  const choice = find('[data-ares-input]');
  const summary = find('#visit');
  const result = find('[data-ares-result]');
  const picked = find('.picked');
  const idea = find('.idea');
  const confirmation = find('.choice-confirm');
  const reset = find('.reset');
  const shortcut = find('.visit-shortcut');
  const booking = list('[data-book]');
  const defaultChat = booking[0].href;
  const selected = new Set();
  let work = null;
  function category(i) {
    categories.forEach((b,j) => b.setAttribute('aria-pressed',String(i===j)));
    sections.forEach(section => {section.hidden = +section.dataset.cat !== i;});
    const groups = sections.filter(s => !s.hidden);
    if (!groups.some(s => s.open)) groups[0].open = true;
  }
  categories.forEach((b,i) => b.addEventListener('click', () => {
    category(i);
    animate(find('.catalog'),[{opacity:.35},{opacity:1}],200);
  }));
  function removeControl(label,handler) {
    const button = document.createElement('button');
    button.type = 'button';
    button.append(find('.i-close').cloneNode(true));
    button.setAttribute('aria-label','Убрать из визита. '+label);
    button.onclick = handler;
    return button;
  }
  function rubles(amount, from) {
    return (from ? 'от ' : '') + String(amount).replace(/\B(?=(\d{3})+(?!\d))/g,'\u00a0')+'\u00a0₽';
  }
  function total() {
    let cost = 0, from = false;
    for (const i of selected) {
      cost += Number(buttons[i].dataset.cost);
      if (buttons[i].hasAttribute('data-from')) from = true;
    }
    return rubles(cost,from);
  }
  function message(sum) {
    if (!selected.size && !work) return defaultChat;
    const lines = ['Здравствуйте! Хочу записаться в салон «Либерти».'];
    if (work) {
      lines.push('Понравилась работа из альбома. '+work.dataset.kind+', «'+title(work)+'».');
      if (location.protocol === 'https:') lines.push(location.origin+location.pathname+'#look-'+work.dataset.id);
    }
    for (const i of selected) lines.push('• '+buttons[i].dataset.label+' ('+find('b',buttons[i]).textContent+')');
    if (selected.size) lines.push('По прайсу '+sum+' без скидки.');
    lines.push('Подскажите, пожалуйста, итоговую стоимость и ближайшее свободное время.');
    return 'https://wa.me/79147067471?text='+encodeURIComponent(lines.join('\n'));
  }
  function update() {
    const savedScroll = picked.scrollTop;
    picked.replaceChildren();
    for (const i of selected) {
      const row = document.createElement('div');
      row.className = 'line-item';
      const name = buttons[i].dataset.label;
      const span = document.createElement('span');
      span.textContent = name;
      row.append(span,find('b',buttons[i]).cloneNode(true),removeControl(name, () => {
        toggleItem(i);
        choice.focus({preventScroll:true});
      }));
      picked.append(row);
    }
    picked.scrollTop = savedScroll;
    idea.hidden = confirmation.hidden = !work;
    confirmation.replaceChildren();
    idea.replaceChildren();
    if (work) {
      const text = document.createElement('span');
      const label = document.createElement('small');
      label.textContent = 'Идея из альбома';
      text.append(label,title(work));
      const saved = document.createElement('span');
      saved.textContent = 'Вы выбрали работу «'+title(work)+'». Укажем её в сообщении мастеру.';
      confirmation.append(imageNode(work.dataset.id,title(work)),saved,removeControl(title(work), () => {
        work = null;
        update();
        find('.categories button').focus({preventScroll:true});
      }));
      idea.append(imageNode(work.dataset.id,title(work)),text,removeControl(title(work), () => {
        work = null;
        update();
        choice.focus({preventScroll:true});
      }));
    }
    const sum = total();
    result.textContent = sum;
    reset.hidden = !selected.size && !work;
    const chat = message(sum);
    booking.forEach(a => {a.href=chat;});
    find('span',shortcut).textContent = selected.size ? sum : 'Идея выбрана';
    shortcutVisibility();
    animate(result,[{opacity:.45,transform:'translateY(4px)'},{opacity:1,transform:'none'}],160);
  }
  function toggleItem(i) {
    if (selected.has(i)) selected.delete(i);
    else selected.add(i);
    buttons[i].setAttribute('aria-pressed',String(selected.has(i)));
    choice.options[i+1].disabled = selected.has(i);
    update();
    if (selected.has(i)) picked.scrollTop = picked.scrollHeight;
  }
  buttons.forEach((button,i) => button.addEventListener('click', () => toggleItem(i)));
  choice.addEventListener('change', () => {
    const i = choice.value;
    choice.value = '';
    if (i !== '' && !selected.has(+i)) toggleItem(+i);
  });
  reset.addEventListener('click', () => {
    selected.clear();
    work = null;
    buttons.forEach((button,i) => {
      button.setAttribute('aria-pressed','false');
      choice.options[i+1].disabled = false;
    });
    choice.value = '';
    update();
    choice.focus({preventScroll:true});
  });
  find('.take').addEventListener('click', () => {
    work = group[current];
    hide(viewer);
    const nails = work.dataset.kind === 'Маникюр';
    category(nails ? 0 : 1);
    const service = sections[nails ? 0 : (work.dataset.kind === 'Ресницы' ? 4 : 6)];
    sections.filter(s => !s.hidden).forEach(s => {s.open = s === service;});
    update();
    find('#prices').scrollIntoView({block:'start',behavior:keyboard ? 'instant' : 'auto'});
    categories[nails ? 0 : 1].focus({preventScroll:true});
  });
  const narrow = matchMedia('(max-width:760px)');
  const priceBlock = find('.prices');
  function shortcutVisibility() {
    shortcut.hidden = !narrow.matches || reset.hidden ||
      priceBlock.getBoundingClientRect().top > innerHeight * .75 ||
      summary.getBoundingClientRect().top < innerHeight;
  }
  let ticking = false;
  function later() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {shortcutVisibility();ticking=false;});
  }
  addEventListener('scroll',later,{passive:true});
  addEventListener('resize',later);
  sections.forEach(s => s.addEventListener('toggle',later));
  function openLinkedWork() {
    const tile = tiles.find(t => '#look-'+t.dataset.id === location.hash);
    if (!tile || viewer.open) return;
    const tab = filters.find(b => b.textContent===tile.dataset.kind);
    filter(tab);
    find('#album').scrollIntoView({behavior:'instant'});
    tile.click();
  }
  openLinkedWork();
  addEventListener('hashchange',openLinkedWork);

  // Load local Leaflet only after the visitor explicitly asks to open the map.
  const area = find('.map-area');
  const mapNode = find('#map');
  const coverImage = find('.map-photo');
  const mapButton = find('.toggle-map');
  const status = find('.map-note');
  let map;
  function mapView(open) {
    mapNode.hidden = !open;
    coverImage.hidden = open;
    mapButton.setAttribute('aria-expanded',String(open));
    find('span',mapButton).textContent = open ? 'Вернуть фото' : 'Показать карту';
    if (open && map) map.invalidateSize();
  }
  function failMap() {
    mapButton.disabled = false;
    status.hidden = false;
    mapView(false);
  }
  function startMap() {
    mapButton.disabled = false;
    mapView(true);
    const center = [43.111407,131.937233];
    const L = window.L;
    map = L.map(mapNode,{scrollWheelZoom:false,dragging:!L.Browser.mobile,attributionControl:true}).setView(center,16);
    const layer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
      attribution:'© <a href="https://www.openstreetmap.org/copyright" rel="noopener" target="_blank">OpenStreetMap</a>',maxZoom:19
    });
    let loaded = false;
    layer.on('tileload', () => {loaded = true;});
    layer.on('load', () => {
      if (!loaded) {
        map.remove();
        map=null;
        failMap();
      }
    });
    layer.addTo(map);
    const pin = L.icon({iconUrl:'favicon.svg',className:'map-logo',iconSize:[40,40],iconAnchor:[20,20],tooltipAnchor:[0,-24]});
    L.marker(center,{icon:pin,alt:'Либерти'}).addTo(map).bindTooltip('Либерти<br>Луговая, 18',{permanent:true,direction:'top'});
  }
  mapButton.addEventListener('click', () => {
    status.hidden = true;
    if (map) return mapView(mapNode.hidden);
    if (window.L) return startMap();
    mapButton.disabled = true;
    find('span',mapButton).textContent = 'Загрузка карты';
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = 'js/leaflet.css';
    style.onerror = failMap;
    style.onload = () => {
      const script = document.createElement('script');
      script.src = 'js/leaflet.js';
      script.onload = startMap;
      script.onerror = failMap;
      document.head.append(script);
    };
    document.head.append(style);
  });
})();
