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
    let index = 0;
    let request = 0;

    function render(animate) {
      const shown = expanded ? matching : matching.slice(0,pageSize);
      grid.dataset.count = String(shown.length);
      cards.forEach(card => {
        card.hidden = !shown.includes(card);
        card.classList.toggle('featured',card === shown[0] && (shown.length === pageSize || shown.length === 12));
        if (!card.hidden && animate && !reduced.matches) {
          card.animate([{opacity:.55},{opacity:1}],{duration:220,easing:'ease-out'});
        }
      });
      more.hidden = matching.length <= pageSize;
      more.setAttribute('aria-expanded',String(expanded));
      more.textContent = expanded ? 'Свернуть галерею' : 'Ещё фото (' + (matching.length - shown.length) + ')';
    }
    filters.forEach(button => button.addEventListener('click',() => {
      if (button.getAttribute('aria-pressed') === 'true') return;
      filters.forEach(filter => filter.setAttribute('aria-pressed',String(filter === button)));
      const category = button.dataset.filter;
      matching = cards.filter(card => category === 'all' || card.dataset.category === category);
      expanded = false;
      render(true);
    }));
    more.addEventListener('click',() => {
      expanded = !expanded;
      render(false);
      if (expanded) {
        const firstAdded = matching[pageSize];
        firstAdded.focus({preventScroll:true});
        firstAdded.scrollIntoView({block:'nearest',behavior:'instant'});
      } else {
        const activeFilter = filters.find(button => button.getAttribute('aria-pressed') === 'true');
        activeFilter.focus({preventScroll:true});
        gallery.querySelector('.gallery-head').scrollIntoView({block:'start',behavior:'instant'});
      }
    });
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
    render(false);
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
      for (const entry of entries) {
        if (!entry.isIntersecting || reduced.matches) continue;
        entry.target.querySelectorAll('.stars svg').forEach((star,i) => {
          star.animate([
            {opacity:.25,transform:'translateY(3px) scale(.8)'},
            {opacity:1,transform:'none'}
          ],{duration:240,delay:i*48,easing:'ease-out',fill:'backwards'});
        });
      }
    },{threshold:.55});
    cards.forEach(card => stars.observe(card));
    sync();
  }
})();
