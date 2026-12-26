(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = matchMedia('(hover: hover) and (pointer: fine)');
  let smooth, frame;
  function configureScroll() {
    cancelAnimationFrame(frame);
    smooth?.destroy();
    smooth = null;
    if (reduced.matches || !mouse.matches || !window.Lenis) return;
    smooth = new Lenis({
      lerp: .125,
      prevent: el => el.matches('dialog, [role="listbox"]'),
      virtualScroll: ({ event }) => !event.ctrlKey && !event.shiftKey
    });
    const tick = time => {
      smooth.raf(time);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }
  configureScroll();
  mouse.addEventListener('change', configureScroll);
  reduced.addEventListener('change', configureScroll);
  document.addEventListener('click', event => {
    if (!smooth || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]');
    const target = link && document.getElementById(link.hash.slice(1));
    if (!target) return;
    event.preventDefault();
    const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop);
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    smooth.scrollTo(target, {offset: -padding - margin, duration: .86, easing: t => 1 - (1 - t) ** 4});
    if (!target.hasAttribute('tabindex') && target.tabIndex < 0) {
      target.tabIndex = -1;
      target.addEventListener('blur', () => target.removeAttribute('tabindex'), {once:true});
    }
    target.focus({preventScroll: true});
  });

  if (reduced.matches || !('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      target.classList.add('arrived');
      observer.unobserve(target);
    }
  }, {rootMargin: '0px 0px -4% 0px'});
  const reveal = (selector, delay = 0) => {
    document.querySelectorAll(selector).forEach(el => {
      el.style.setProperty('--wait', delay + 'ms');
      el.classList.add('reveal');
      observer.observe(el);
    });
  };
  reveal('.mast-row, .location, .tape-inner, h2:not(#gallery-title), .gallery-head, .choices, .contact-copy, .signature, .foot, .legal h1');
  reveal('.poster span:first-child, .courses, .guide-shot, .lead, #map-panel, .legal p, .legal main .btn', 90);
  reveal('.poster span + span, .guide-link, .draft, .album-progress', 175);
  reveal('.intro p, .slide-bar', 240);
  reveal('.actions, .gallery-more', 305);
  for (let i = 1; i <= 4; i++) {
    reveal(`.tips li:nth-child(${i}), .album .photo:nth-child(${i})`, i * 85);
  }
  reduced.addEventListener('change', () => {
    observer.disconnect();
    document.querySelectorAll('.reveal').forEach(el => el.classList.add('arrived'));
  }, {once:true});
})();
