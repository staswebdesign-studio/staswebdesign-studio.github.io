'use strict';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const masthead = document.querySelector('.masthead');
const navLinks = Array.from(masthead.querySelectorAll('nav a'), link => ({
  link, section: document.querySelector(link.hash)
}));

let activeLink;
function updateHeader() {
  masthead.classList.toggle('pinned', scrollY > 12);
  const threshold = Math.max(masthead.firstElementChild.offsetHeight + 32, innerHeight * .34);
  const current = navLinks.filter(({section}) => section.getBoundingClientRect().top <= threshold).pop()?.link;
  if (current === activeLink) return;
  activeLink?.removeAttribute('aria-current');
  current?.setAttribute('aria-current', 'location');
  activeLink = current;
}
updateHeader();
addEventListener('scroll', updateHeader, {passive: true});
addEventListener('resize', updateHeader);

// Animate on entry only. All content remains visible without JS and on a jump to an anchor.
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (reduced.matches || target.matches(':focus-within')) continue;
      target.classList.add('enter');
      target.addEventListener('animationend', () => target.classList.remove('enter'), {once: true});
    }
  }, {rootMargin: '0px 0px -4% 0px'});
  const targets = '.sectionhead, .frame, .samples, .options, .terms, #booking, .quotes, .review-controls, .address, .map-shell, .signature, .footer-row, .privacy > *';
  for (const el of document.querySelectorAll(targets)) observer.observe(el);
}

// Ease coarse wheel notches only. Leave touch, precision scrolling and nested lists to the browser.
let frame, destination, lastTick;
function stopWheel() {
  cancelAnimationFrame(frame);
  frame = 0;
}
function easeWheel(now) {
  const dt = Math.max(1, Math.min(64, now - lastTick));
  lastTick = now;
  destination = Math.min(destination, document.documentElement.scrollHeight - innerHeight);
  const gap = destination - scrollY;
  const done = Math.abs(gap) < 2;
  const step = Math.sign(gap) * Math.max(1, Math.abs(gap) * (1 - Math.exp(-dt / 88)));
  scrollTo({top: done ? destination : scrollY + step, behavior: 'instant'});
  frame = done ? 0 : requestAnimationFrame(easeWheel);
}
addEventListener('wheel', event => {
  const {deltaX, deltaY, deltaMode, target} = event;
  if (reduced.matches || !event.cancelable || event.defaultPrevented || !deltaY || deltaX ||
      event.ctrlKey || event.metaKey || event.shiftKey || document.querySelector('dialog[open]') || target.closest('.popup, input, select') ||
      (deltaMode === 0 && (Math.abs(deltaY) < 80 || !Number.isInteger(deltaY)))) {
    stopWheel();
    return;
  }
  const amount = deltaY * (deltaMode === 1 ? 32 : deltaMode === 2 ? innerHeight : 1);
  const origin = frame && (destination - scrollY) * amount > 0 ? destination : scrollY;
  const limit = document.documentElement.scrollHeight - innerHeight;
  destination = Math.min(limit, Math.max(0, origin + amount));
  if (destination === scrollY) { stopWheel(); return; }
  event.preventDefault();
  if (!frame) {
    lastTick = performance.now();
    frame = requestAnimationFrame(easeWheel);
  }
}, {passive: false});
for (const type of ['pointerdown', 'touchstart', 'keydown', 'hashchange', 'resize']) {
  addEventListener(type, stopWheel, {passive: true});
}
reduced.addEventListener('change', stopWheel);
