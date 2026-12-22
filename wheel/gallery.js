(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const gallery = document.querySelector('#gallery');
  const viewer = document.querySelector('#viewer');
  if (gallery && viewer) setupGallery();
  const track = document.querySelector('.review-track');
  if (track) setupReviews();

  function setupGallery() {
    const grid = gallery.querySelector('.gallery-grid');
    const cards = [...grid.querySelectorAll('.gallery-shot')];
    const filters = [...gallery.querySelectorAll('[data-filter]')];
    const more = gallery.querySelector('.gallery-more');
    const image = viewer.querySelector('#enlarged');
    const caption = viewer.querySelector('figcaption span');
    const previous = viewer.querySelector('.prev');
    const next = viewer.querySelector('.next');
    const prepared = new Map();
    const pageSize = 5;
    let matching = cards;
    let expanded = false;
    let activeCategory = 'all';
    let index = 0;
    let request = 0;

    // Keep the disclosure control anchored below the original five pictures.
    const deck = document.createElement('div');
    const panel = document.createElement('div');
    const clip = document.createElement('div');
    const extra = document.createElement('div');
    const fold = document.createElement('button');
    deck.className = 'gallery-deck';
    panel.className = 'gallery-panel';
    panel.id = 'gallery-additional';
    panel.hidden = true;
    clip.className = 'gallery-clip';
    extra.className = 'gallery-grid gallery-extra';
    fold.type = 'button';
    fold.className = 'gallery-fold';
    fold.textContent = 'Свернуть галерею';
    more.setAttribute('aria-controls',panel.id);
    fold.setAttribute('aria-controls',panel.id);
    grid.before(deck);
    deck.append(grid,more,panel);
    panel.append(clip);
    clip.append(extra,fold);

    let revision = 0;
    const thumbnails = new Map();
    function loadThumb(card) {
      if (!thumbnails.has(card)) {
        const thumb = card.querySelector('img');
        thumb.loading = 'eager';
        thumbnails.set(card,thumb.decode().catch(() => thumbnails.delete(card)));
      }
      return thumbnails.get(card);
    }

    // Reserve the layout before decoding. A picture enters only once it can paint.
    const appearances = new IntersectionObserver(entries => {
      for (const {target,isIntersecting} of entries) {
        if (!isIntersecting) continue;
        appearances.unobserve(target);
        loadThumb(target).then(() => target.classList.remove('shot-pending'));
      }
    },{rootMargin:'32px 0px'});
    function watch(card) {
      card.classList.toggle('shot-pending',!reduced.matches);
      appearances.observe(card);
    }
    function label() {
      more.hidden = matching.length <= pageSize;
      more.setAttribute('aria-expanded',String(expanded));
      more.textContent = expanded ? 'Свернуть галерею' : 'Ещё фото (' + Math.max(0,matching.length-pageSize) + ')';
    }
    function arrange(initial = false) {
      const first = matching.slice(0,pageSize);
      const rest = matching.slice(pageSize);
      panel.hidden = true;
      panel.inert = true;
      panel.classList.remove('is-open');
      grid.dataset.count = String(first.length);
      extra.dataset.count = String(rest.length);
      cards.forEach(card => {
        appearances.unobserve(card);
        card.hidden = !matching.includes(card);
        card.classList.toggle('featured',card === first[0] && first.length === pageSize);
        (rest.includes(card) ? extra : grid).append(card);
      });
      first.forEach(card => {
        const rect = card.getBoundingClientRect();
        // A deep link may already have painted this picture before the script ran.
        if (initial && rect.bottom > 0 && rect.top < innerHeight) loadThumb(card);
        else watch(card);
      });
      label();
    }
    function stopDeckMotion() {
      deck.getAnimations().forEach(animation => animation.cancel());
    }
    async function filter(button) {
      const current = ++revision;
      stopDeckMotion();
      filters.forEach(item => item.setAttribute('aria-pressed',String(item === button)));
      const category = button.dataset.filter;
      const selection = cards.filter(card => category === 'all' || card.dataset.category === category);
      const ready = Promise.all(selection.slice(0,pageSize).map(loadThumb));
      await ready;
      if (current !== revision) return;
      const height = deck.offsetHeight;
      if (!reduced.matches) {
        const fade = deck.animate([{opacity:1},{opacity:0}],{duration:120,fill:'forwards'});
        await fade.finished.catch(() => {});
        if (current !== revision) return;
        fade.cancel();
      }
      activeCategory = category;
      matching = selection;
      expanded = false;
      arrange();
      if (!reduced.matches) {
        deck.animate([{height:height+'px',opacity:0},{height:deck.offsetHeight+'px',opacity:1}],
          {duration:320,easing:'cubic-bezier(.2,.7,.25,1)'});
      }
    }
    filters.forEach(button => button.addEventListener('click',() => {
      if (button.getAttribute('aria-pressed') !== 'true') filter(button);
    }));

    async function toggle(wantOpen,fromBottom = false,byKeyboard = false) {
      const current = ++revision;
      stopDeckMotion();
      // A filter whose images are still loading may have been interrupted.
      filters.forEach(item => item.setAttribute('aria-pressed',String(
        item.dataset.filter === activeCategory
      )));
      expanded = wantOpen;
      label();
      const rest = matching.slice(pageSize);
      if (wantOpen) {
        await Promise.all(rest.map(loadThumb));
        if (current !== revision) return;
        const wasHidden = panel.hidden;
        panel.hidden = false;
        panel.inert = false;
        if (wasHidden) rest.forEach(watch);
        panel.getBoundingClientRect();
        panel.classList.add('is-open');
        if (byKeyboard) rest[0].focus({preventScroll:true});
        // Only move the viewport when the new row would otherwise open below it.
        if (more.getBoundingClientRect().bottom > innerHeight - 120) {
          more.scrollIntoView({block:'center',behavior:reduced.matches ? 'instant' : 'smooth'});
        }
      } else {
        if (fromBottom) {
          more.focus({preventScroll:true});
          more.scrollIntoView({block:'center',behavior:reduced.matches ? 'instant' : 'smooth'});
          if (!reduced.matches) {
            // Keep the photographs in place while scrolling back to the control.
            const deadline = performance.now() + 1400;
            while (current === revision && more.getBoundingClientRect().top < 0 && performance.now() < deadline) {
              await new Promise(requestAnimationFrame);
            }
          }
        }
        if (current !== revision) return;
        panel.inert = true;
        panel.classList.remove('is-open');
        await Promise.all(panel.getAnimations().map(anim => anim.finished.catch(() => {})));
        if (current === revision) panel.hidden = true;
      }
    }
    more.addEventListener('click',event => toggle(!expanded,false,event.detail === 0));
    fold.addEventListener('click',() => toggle(false,true));
    const nearby = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        nearby.disconnect();
        cards.forEach(loadThumb);
      }
    },{rootMargin:'320px 0px'});
    nearby.observe(grid);
    function prepare(card) {
      if (!prepared.has(card)) {
        const source = card.querySelector('img');
        const nextImage = new Image();
        nextImage.src = source.currentSrc || source.src;
        prepared.set(card,nextImage.decode().then(() => nextImage,() => null));
      }
      return prepared.get(card);
    }
    async function display(delta) {
      const current = ++request;
      const count = matching.length;
      index = (index + delta + count) % count;
      previous.disabled = next.disabled = count < 2;
      const card = matching[index];
      const neighbours = [card,matching[(index+1)%count],matching[(index+count-1)%count]];
      for (const key of prepared.keys()) {
        if (!neighbours.includes(key)) prepared.delete(key);
      }
      const ready = prepare(card);
      neighbours.forEach(prepare);
      const photo = await ready;
      if (current !== request || !viewer.open) return;
      image.hidden = !photo;
      let description = 'Не удалось загрузить фото';
      if (photo) {
        image.src = photo.src;
        image.alt = card.querySelector('img').alt;
        description = card.querySelector('.shot-caption').textContent.trim();
        if (!reduced.matches) image.animate([
          {opacity:.55,transform:'translateX('+Math.sign(delta)*9+'px)'},
          {opacity:1,transform:'translateX(0)'}
        ],{duration:200,easing:'ease-out'});
      } else {
        prepared.delete(card);
      }
      caption.textContent = (index+1)+' / '+count+' · '+description;
    }
    cards.forEach(card => card.addEventListener('click',() => {
      index = matching.indexOf(card);
      image.hidden = true;
      caption.textContent = 'Загрузка фото…';
      window.wheelUI.openDialog(viewer,card);
      display(0);
    }));
    previous.addEventListener('click',() => display(-1));
    next.addEventListener('click',() => display(1));
    viewer.addEventListener('keydown',event => {
      if (!['ArrowRight','ArrowLeft'].includes(event.key)) return;
      event.preventDefault();
      display(event.key === 'ArrowRight' ? 1 : -1);
    });
    window.wheelUI.swipe(viewer.querySelector('figure'),display);
    viewer.addEventListener('close',() => {
      request++;
      prepared.clear();
    });
    arrange(true);
  }

  function setupReviews() {
    const section = track.closest('section');
    const cards = [...track.querySelectorAll('figure')];
    const prev = section.querySelector('.previous');
    const next = section.querySelector('.following');
    const counter = section.querySelector('.review-count');

    function step() {
      return cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : track.clientWidth;
    }
    function sync() {
      const width = step();
      if (!width) return;
      const start = Math.round(track.scrollLeft / width);
      const perView = Math.max(1,Math.round(track.clientWidth / width));
      const end = Math.min(start + perView,cards.length);
      const position = (start + 1) + (perView > 1 ? '–' + end : '') + ' из ' + cards.length;
      if (counter.textContent !== position) counter.textContent = position;
      prev.disabled = track.scrollLeft < 2;
      next.disabled = track.scrollLeft >= track.scrollWidth - track.clientWidth - 2;
    }
    function go(delta) {
      const width = step();
      const left = (Math.round(track.scrollLeft / width) + delta) * width;
      track.scrollTo({left,behavior:reduced.matches ? 'instant' : 'smooth'});
    }
    prev.addEventListener('click',() => go(-1));
    next.addEventListener('click',() => go(1));
    track.addEventListener('keydown',event => {
      if (!['ArrowRight','ArrowLeft'].includes(event.key)) return;
      event.preventDefault();
      go(event.key === 'ArrowRight' ? 1 : -1);
    });
    track.addEventListener('scroll',sync,{passive:true});
    new ResizeObserver(sync).observe(track);
    const stars = new IntersectionObserver(entries => {
      for (const {target,isIntersecting} of entries) {
        if (!isIntersecting) continue;
        stars.unobserve(target);
        target.classList.remove('stars-pending');
      }
    },{threshold:.1});
    cards.forEach(card => {
      const rect = card.getBoundingClientRect();
      if (!reduced.matches && (rect.top >= innerHeight || rect.bottom <= 0 || rect.left >= innerWidth)) {
        card.classList.add('stars-pending');
      }
      stars.observe(card);
    });
    sync();
  }
})();
