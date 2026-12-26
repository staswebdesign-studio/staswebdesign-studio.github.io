'use strict';

// Keep previously shared file links working, including their tab and anchor.
if (/^https?:$/.test(location.protocol) && location.pathname.endsWith('.html')) {
  const clean = location.pathname.replace(/(?:index)?\.html$/, '');
  history.replaceState(history.state, '', clean + location.search + location.hash);
}

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const masthead = document.querySelector('.masthead');
const navLinks = Array.from(masthead.querySelectorAll('nav a[href^="#"],nav a[data-section]'), link => ({
  link, section: document.querySelector(link.hash || '#' + link.dataset.section)
})).reverse();

// Measure on layout changes only. Pinning the bar never resizes the page.
let activeLink, pinned, limit, inset;
function updateHeader() {
  const y = scrollY;
  if (pinned !== (y > 12)) {
    pinned = y > 12;
    masthead.classList.toggle('pinned', pinned);
  }
  const current = navLinks.find(item => y >= item.start)?.link;
  if (current === activeLink) return;
  activeLink?.removeAttribute('aria-current');
  current?.setAttribute('aria-current', 'location');
  activeLink = current;
}
function measurePage() {
  inset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
  limit = Math.max(0, document.documentElement.scrollHeight - innerHeight);
  const threshold = Math.max(inset + 16, innerHeight * .34);
  for (const item of navLinks) item.start = item.section.offsetTop - threshold;
  updateHeader();
}
measurePage();
addEventListener('scroll', updateHeader, {passive:true});
addEventListener('resize', measurePage);
if ('ResizeObserver' in window) {
  const layout = new ResizeObserver(measurePage);
  layout.observe(document.body);
  for (const {section} of navLinks) layout.observe(section);
}

// Stage only offscreen content. Start the fade just before it crosses the viewport.
if (!reduced.matches && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      target.classList.remove('waiting');
    }
  }, {rootMargin:'0px 0px 36px'});
  const targets = '.sectionhead, .frame, .picks, #booking, .quotes, .review-controls, .address, .map-shell, .signature, .footer-row, .privacy > *';
  const below = [...document.querySelectorAll(targets)].filter(el => el.getBoundingClientRect().top >= innerHeight);
  for (const el of below) {
    el.classList.add('reveal', 'waiting');
    observer.observe(el);
  }
  reduced.addEventListener('change', () => {
    observer.disconnect();
    for (const el of below) el.classList.remove('waiting');
  }, {once:true});
}

// One scroll writer for wheel and in-page links. Native gestures can interrupt either.
let frame = 0;
let wheel;
function stopScroll() {
  cancelAnimationFrame(frame);
  frame = 0;
  wheel = null;
}
for (const type of ['pointerdown', 'touchstart', 'keydown', 'hashchange', 'popstate', 'resize', 'pagehide']) {
  addEventListener(type, stopScroll, {passive:true});
}
reduced.addEventListener('change', stopScroll);

function glide(now) {
  const s = wheel;
  // Critically damped motion. Keep subpixels and velocity across every notch.
  const dt = Math.min(40, Math.max(0, now - s.last)) / 94;
  s.last = now;
  s.goal = Math.min(s.goal, limit);
  const gap = s.goal - s.y;
  const decay = Math.exp(-dt);
  const change = (gap - s.speed) * dt;
  s.y = s.goal - (gap + change) * decay;
  s.speed = (s.speed + change) * decay;
  const done = Math.abs(s.goal - s.y) < .45;
  scrollTo({top:done ? s.goal : s.y, behavior:'instant'});
  if (done) stopScroll();
  else frame = requestAnimationFrame(glide);
}
addEventListener('wheel', event => {
  const {deltaMode, deltaX, deltaY, target} = event;
  if (reduced.matches || !event.cancelable || event.defaultPrevented || !deltaY ||
      Math.abs(deltaX) >= Math.abs(deltaY) || event.ctrlKey || event.metaKey || event.shiftKey ||
      target.closest('dialog, .popup, .category-list, select, textarea') || document.querySelector('dialog[open]')) {
    stopScroll();
    return;
  }
  event.preventDefault();
  if (!wheel || (wheel.goal - wheel.y) * deltaY < 0) {
    stopScroll();
    wheel = {goal:scrollY, y:scrollY, speed:0, last:performance.now()};
    frame = requestAnimationFrame(glide);
  }
  const unit = deltaMode === 1 ? 32 : deltaMode === 2 ? innerHeight : 1;
  wheel.goal = Math.max(0, Math.min(limit, wheel.goal + deltaY * unit));
}, {passive:false});

function goToSection(hash) {
  const section = document.getElementById(hash.slice(1));
  if (!section) return;
  stopScroll();
  measurePage();
  const start = scrollY;
  const end = Math.min(limit, Math.max(0, section.offsetTop - inset));
  const distance = end - start;
  const duration = Math.min(1260, 380 + Math.sqrt(Math.abs(distance)) * 12);
  const began = performance.now();
  if (location.hash !== hash) history.pushState(null, '', hash);
  function move(now) {
    const t = reduced.matches || !distance ? 1 : Math.min(1, Math.max(0, (now - began) / duration));
    scrollTo({top:start + distance * t * t * (3 - 2 * t), behavior:'instant'});
    if (t < 1) {
      frame = requestAnimationFrame(move);
    } else {
      frame = 0;
      if (!section.hasAttribute('tabindex')) {
        section.tabIndex = -1;
        section.addEventListener('blur', () => section.removeAttribute('tabindex'), {once:true});
      }
      section.focus({preventScroll:true});
    }
  }
  move(began);
}
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link?.hash || link.classList.contains('skip') || event.defaultPrevented || event.button ||
      event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  goToSection(link.hash);
});
