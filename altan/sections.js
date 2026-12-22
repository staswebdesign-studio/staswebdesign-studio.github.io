(() => {
  'use strict';
  const find = (selector, root = document) => root.querySelector(selector);
  const items = (selector, root = document) => [...root.querySelectorAll(selector)];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const svgIcon = name => '<svg class="icon" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  const directions = [
    ['Трёхфазная мойка', 'Выберите мойку кузова или комплекс с уборкой салона. Мойку днища и двигателя с консервацией можно добавить отдельно.'],
    ['Химчистка и уход за салоном', 'Для комплексной уборки — химчистка с разбором салона. Для отдельных задач — озонация, реставрация кожи и пластика, керамика для кожаных элементов.'],
    ['Кузов, оптика и стёкла', 'В прайсе есть полировка кузова и фар, удаление металлических вкраплений, жидкое стекло, керамика и тонировка.']
  ];
  function setupCare() {
    const buttons = items('[data-care]');
    const description = find('.care-description');
    const drawing = find('.care-visual');
    let active = 0;
    buttons.forEach((button, index) => {
      button.addEventListener('click', () => {
        if (index === active) return;
        active = index;
        buttons.forEach((item, i) => item.setAttribute('aria-pressed', String(i === active)));
        const [title, detail] = directions[active];
        find('h3', description).textContent = title;
        find('p', description).textContent = detail;
        drawing.dataset.view = active;
        if (!reducedMotion.matches) description.animate([{transform:'translateY(4px)',opacity:.75},{transform:'none',opacity:1}], {duration:200});
      });
    });
    find('.care-link').addEventListener('click', () => {
      const categories = items('#catalog details');
      categories.forEach((category, i) => { category.open = i === active; });
    });
  }

  function setupFaq() {
    items('.faq-items button').forEach(button => button.addEventListener('click', () => {
      const expanded = button.getAttribute('aria-expanded') === 'true';
      button.setAttribute('aria-expanded', String(!expanded));
      document.getElementById(button.getAttribute('aria-controls')).inert = expanded;
    }));
  }

  function arrowButton(iconName, label) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'circle';
    button.setAttribute('aria-label', label);
    button.innerHTML = svgIcon(iconName);
    return button;
  }

  function setupReviews() {
    const track = find('.responses');
    const cards = [...track.children];
    const slider = document.createElement('div');
    slider.className = 'review-slider';
    track.before(slider);
    slider.append(track);
    track.tabIndex = 0;
    track.setAttribute('role','region');
    track.setAttribute('aria-label','Отзывы водителей, листайте стрелками');
    const pager = document.createElement('div');
    pager.className = 'review-paging';
    const previous = arrowButton('left', 'Предыдущий отзыв');
    const next = arrowButton('arrow', 'Следующий отзыв');
    const counter = document.createElement('output');
    pager.append(previous, counter, next);
    slider.append(pager);
    cards.forEach(card => items('.stars .icon', card).forEach((star,i) => star.style.setProperty('--n',i)));
    function index() {
      const step = cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : track.clientWidth;
      return Math.max(0, Math.min(cards.length-1, Math.round(track.scrollLeft / (step || 1))));
    }
    function visibleCount() {
      return Math.max(1,Math.round((track.clientWidth + 16) / (cards[0].offsetWidth + 16)));
    }
    function sync() {
      const current = index();
      const end = Math.min(cards.length, current + visibleCount());
      cards.forEach((card, i) => card.classList.toggle('active-review', i >= current && i < end));
      const height = Math.max(...cards.slice(current,end).map(card => card.offsetHeight));
      track.style.height = height + 'px';
      const range = visibleCount() > 1 ? '–' + end : '';
      counter.value = (current + 1) + range + ' / ' + cards.length;
      previous.disabled = current === 0;
      next.disabled = end === cards.length;
    }
    function navigate(step) {
      const target = cards[Math.max(0, Math.min(cards.length - 1, index() + step))];
      track.scrollTo({left:target.offsetLeft - cards[0].offsetLeft, behavior:reducedMotion.matches ? 'instant' : 'smooth'});
    }
    previous.addEventListener('click', () => navigate(-1));
    next.addEventListener('click', () => navigate(1));
    track.addEventListener('keydown', event => {
      if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      navigate(event.key === 'ArrowLeft' ? -1 : 1);
    });
    track.addEventListener('scroll',sync,{passive:true});
    const sizes = new ResizeObserver(sync);
    cards.forEach(card => sizes.observe(card));
    sync();
  }

  function setupWorks() {
    const section = find('#works');
    const tiles = items('.work-tile',section);
    if (!tiles.length) return;
    const more = find('.work-more', section);
    const extra = find('.work-extra', section);
    const filters = items('.work-filters button', section);
    const first = find('.work-first', section);
    const rest = find('.work-rest', section);
    let matching = tiles;
    function filterWorks(button) {
      matching = button === filters[0] ? tiles : tiles.filter(tile => tile.dataset.category === button.textContent);
      filters.forEach(item => item.setAttribute('aria-pressed',String(item === button)));
      first.replaceChildren(...matching.slice(0,3));
      rest.replaceChildren(...matching.slice(3));
      first.dataset.count = Math.min(3, matching.length);
      extra.inert = true;
      more.setAttribute('aria-expanded','false');
      find('span',more).textContent = 'Показать ещё';
      more.hidden = matching.length <= 3;
    }
    filters.forEach(button => button.addEventListener('click',() => filterWorks(button)));
    filterWorks(filters[0]);
    more.addEventListener('click', () => {
      const expanding = extra.inert;
      const buttonTop = more.getBoundingClientRect().top;
      extra.inert = !expanding;
      if (!expanding && buttonTop > 0 && buttonTop < innerHeight) {
        const until = performance.now() + (reducedMotion.matches ? 24 : 460);
        function followButton() {
          const delta = more.getBoundingClientRect().top - buttonTop;
          if (Math.abs(delta) > 1) window.scrollBy({top:delta,behavior:'instant'});
          if (performance.now() < until) requestAnimationFrame(followButton);
        }
        requestAnimationFrame(followButton);
      }
      more.setAttribute('aria-expanded', String(expanding));
      find('span',more).textContent = expanding ? 'Свернуть' : 'Показать ещё';
    });

    const viewer = document.createElement('dialog');
    viewer.className = 'work-viewer';
    viewer.setAttribute('aria-label','Фотографии работ');
    viewer.innerHTML = '<div class="viewer-head"><b>Алтан в деталях</b></div><div class="viewer-frame"><img alt="" draggable="false"></div><div class="viewer-foot"><p aria-live="polite"><span></span><small></small></p></div>';
    document.body.append(viewer);
    const close = arrowButton('close','Закрыть фото');
    const previous = arrowButton('left','Предыдущее фото');
    const next = arrowButton('arrow','Следующее фото');
    find('.viewer-head',viewer).append(close);
    const foot = find('.viewer-foot',viewer);
    foot.prepend(previous);
    foot.append(next);
    const frame = find('.viewer-frame',viewer);
    const image = find('img',frame);
    let active = 0, scrollY = 0, opener, version = 0;

    function display(index) {
      const request = ++version;
      active = (index + matching.length) % matching.length;
      const preview = find('img',matching[active]);
      const nextImage = new Image();
      nextImage.src = preview.currentSrc || preview.src;
      const selected = active;
      nextImage.decode().catch(() => {}).then(() => {
        if (request !== version || !viewer.open) return;
        image.src = nextImage.src;
        image.alt = preview.alt;
        find('span',foot).textContent = find('span',matching[selected]).textContent;
        find('small',foot).textContent = (selected + 1) + ' из ' + matching.length;
        if (!reducedMotion.matches) image.animate([{opacity:.7},{opacity:1}],{duration:180});
      });
      const neighbor = new Image();
      neighbor.src = find('img', matching[(active+1)%matching.length]).src;
    }

    tiles.forEach(tile => tile.addEventListener('click', () => {
      opener = tile;
      scrollY = window.scrollY;
      document.body.style.setProperty('--freeze',-scrollY + 'px');
      viewer.showModal();
      previous.disabled = next.disabled = matching.length < 2;
      display(matching.indexOf(tile));
      close.focus({preventScroll:true});
    }));
    close.addEventListener('click', () => viewer.close());
    previous.addEventListener('click', () => display(active - 1));
    next.addEventListener('click', () => display(active + 1));
    viewer.addEventListener('click', event => {
      if (event.target !== viewer) return;
      const box = viewer.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) viewer.close();
    });
    viewer.addEventListener('close', () => {
      version++;
      document.body.style.removeProperty('--freeze');
      window.scrollTo({top:scrollY,behavior:'instant'});
      opener.focus({preventScroll:true});
    });
    viewer.addEventListener('keydown', event => {
      if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      display(active + (event.key === 'ArrowRight' ? 1 : -1));
    });
    let drag;
    frame.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      drag = [event.clientX,event.clientY,event.pointerId];
      frame.setPointerCapture(event.pointerId);
    });
    frame.addEventListener('pointercancel', () => {drag = null;});
    frame.addEventListener('pointerup', event => {
      if (!drag || drag[2] !== event.pointerId) return;
      const dx = event.clientX - drag[0], dy = event.clientY - drag[1];
      drag = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)*1.3) display(active + (dx < 0 ? 1 : -1));
    });
  }
  setupCare();
  setupReviews();
  setupFaq();
  setupWorks();
})();
