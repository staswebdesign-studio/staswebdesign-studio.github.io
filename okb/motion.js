'use strict';
(() => {
  const cursor = document.querySelector('.cursor');
  const pointer = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  const hide = () => cursor.classList.remove('on');

  document.addEventListener('pointermove', event => {
    if (!pointer.matches || event.pointerType !== 'mouse') {
      hide();
      return;
    }
    cursor.style.transform = 'translate3d(' + event.clientX + 'px,' + event.clientY + 'px,0)';
    cursor.classList.toggle('link', Boolean(event.target.closest('a,button,label,summary')));
    cursor.classList.add('on');
  }, {passive:true});
  document.addEventListener('pointerout', event => {
    if (!event.relatedTarget) hide();
  });
  document.addEventListener('pointercancel', hide);
  window.addEventListener('blur', hide);
  pointer.addEventListener('change', hide);
  document.addEventListener('visibilitychange', hide);

  if (!('IntersectionObserver' in window)) return;
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const element = entry.target;
      element.classList.add(element.matches('.star-row') ? 'lit' : 'seen');
      reveal.unobserve(element);
    }
  }, {threshold:0});
  document.querySelectorAll('[data-reveal],.star-row').forEach(element => reveal.observe(element));
})();
