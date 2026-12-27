'use strict';

const $ = (selector, node = document) => node.querySelector(selector);
const $$ = (selector, node = document) => [...node.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mast = $('.mast');
const menu = $('#navigation');
const menuButton = $('.menu-toggle');
const jump = $('.jump-toggle');
const sub = $('#subnav');
const sections = $$('main > section');
const nav = $$('.desktop a');
const root = document.documentElement;
const progress = $('.progress');
const rotor = $('.rotor');
const sweep = $('.sweep');
const small = matchMedia('(max-width:740px)');
let lenis;
let active;
let heroHeight;
let headerHeight;
let maxScroll;
let anchors;
let scheduled = false;
let lastAngle = null;

function measure() {
  headerHeight = mast.offsetHeight;
  heroHeight = $('.hero').offsetHeight;
  maxScroll = Math.max(1, root.scrollHeight - innerHeight);
  anchors = sections.map(el => Math.round(el.getBoundingClientRect().top + scrollY));
  lastAngle = null;
  refresh();
}

function renderScroll() {
  scheduled = false;
  const y = Math.max(0, scrollY);
  const ratio = Math.min(1, y / maxScroll);
  progress.style.transform = 'scaleX(' + ratio + ')';
  mast.classList.toggle('scrolled', y > 8);
  const angle = reduced.matches ? 0 : Math.min(1, y / heroHeight) * 55;
  if (angle !== lastAngle) {
    rotor.style.transform = 'rotate(' + angle + 'deg)';
    sweep.style.transform = 'rotate(' + (angle + (small.matches ? 41 : -33)) + 'deg)';
    lastAngle = angle;
  }
  const point = y + headerHeight + Math.min(180, innerHeight * .24);
  const current = ratio > .999 ? sections.at(-1) : sections[anchors.findLastIndex(top => top <= point)] || sections[0];
  if (current === active) return;
  active = current;
  for (const link of nav) {
    if (link.hash === '#' + current.id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  $('.jump').classList.toggle('current', current.matches('.service,#services'));
}

function refresh() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(renderScroll);
}

function motion() {
  lenis?.destroy();
  lenis = null;
  if (!reduced.matches && window.Lenis) {
    lenis = new Lenis({
      autoRaf: true, smoothWheel: true, syncTouch: false,
      lerp: .102, wheelMultiplier: .96, overscroll: true
    });
    if (!menu.inert) lenis.stop();
  }
  measure();
}
motion();
reduced.addEventListener('change', motion);
new ResizeObserver(measure).observe(document.body);
window.addEventListener('resize', measure);
window.addEventListener('scroll', refresh, {passive:true});
window.addEventListener('pageshow', measure);

function submenu(open) {
  jump.setAttribute('aria-expanded', String(open));
  sub.inert = !open;
}

function drawer(open) {
  if (open === !menu.inert) return;
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  menu.inert = !open;
  root.classList.toggle('menu-open', open);
  $('main').inert = open;
  $('.foot').inert = open;
  if (open) {
    submenu(false);
    menu.scrollTop = 0;
    lenis?.stop();
  } else {
    lenis?.start();
  }
}
menuButton.addEventListener('click', () => drawer(menu.inert));
jump.addEventListener('click', () => submenu(sub.inert));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    if (!menu.inert) { drawer(false); menuButton.focus(); }
    if (!sub.inert) { submenu(false); jump.focus(); }
  }
});
for (const eventName of ['pointerdown','focusin']) {
  document.addEventListener(eventName, event => {
    if (!sub.inert && !event.target.closest('.jump')) submenu(false);
  });
}

const choice = $('.topic');
const wa = $('.channels a[href^="https://wa.me/"]');
const email = $('.channels a[href^="mailto:"]');
const whatsappURL = wa.href;
const emailURL = email.href;

function choose(id) {
  choice.hidden = !id;
  wa.href = whatsappURL;
  email.href = emailURL;
  if (!id) return;
  const label = $('#' + id + ' .section-name').lastChild.textContent.trim();
  $('span', choice).textContent = label;
  const message = encodeURIComponent('Алена, добрый день! Меня интересует услуга «' + label + '».');
  wa.href += '?text=' + message;
  email.href += '?subject=' + encodeURIComponent(label) + '&body=' + message;
}
$('.topic button').addEventListener('click', () => {
  choose(null);
  $('.contact-link').focus({preventScroll:true});
});

// Use layout coordinates, unaffected by the entrance motion of section contents.
function navigate(target) {
  lenis?.resize();
  measure();
  const top = Math.min(maxScroll, Math.max(0, target.getBoundingClientRect().top + scrollY - headerHeight));
  const distance = Math.abs(top - scrollY);
  const finish = () => {
    if (target !== document.body) {
      target.setAttribute('tabindex', '-1');
      target.focus({preventScroll:true});
    } else $('.brand').focus({preventScroll:true});
  };
  if (lenis && distance > 1) {
    lenis.scrollTo(top, {
      duration: Math.min(1.6, .78 + Math.sqrt(distance) * .012),
      easing: t => t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t+2,3)/2,
      onComplete: finish
    });
  } else {
    window.scrollTo({top,behavior:reduced.matches ? 'instant' : 'smooth'});
    finish();
  }
}

document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  const target = document.getElementById(link.hash.slice(1));
  if (!target) return;
  event.preventDefault();
  drawer(false);
  submenu(false);
  if (target.id === 'contacts') choose(link.dataset.topic);
  if (location.hash !== link.hash) history.pushState(null,'',link.hash);
  navigate(target);
});
window.addEventListener('popstate', () => {
  submenu(false);
  drawer(false);
  choose(null);
});

// Each switch drives the technical drawing and its accessible description together.
for (const graph of $$('.graph')) {
  const control = $('.switch', graph);
  const buttons = $$('button', control);
  const notes = $$('figcaption span', graph);
  const marker = document.createElement('i');
  marker.className = 'marker';
  marker.setAttribute('aria-hidden','true');
  marker.style.width = '100px';
  control.prepend(marker);
  function mark() {
    const activeButton = buttons[Number(graph.dataset.state)];
    marker.style.transform = 'translateX(' + activeButton.offsetLeft + 'px) scaleX(' + activeButton.offsetWidth/100 + ')';
    control.classList.add('ready');
  }
  function select(index) {
    graph.dataset.state = index;
    buttons.forEach((btn,i) => {
      btn.setAttribute('aria-pressed', String(i === index));
      if (i === index) notes[i].removeAttribute('aria-hidden');
      else notes[i].setAttribute('aria-hidden','true');
    });
    mark();
  }
  buttons.forEach((btn,i) => {
    btn.addEventListener('click', () => select(i));
    btn.addEventListener('keydown', event => {
      if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 :
        (buttons.length + i + (event.key === 'ArrowRight' ? 1 : -1)) % buttons.length;
      buttons[next].focus();
      select(next);
    });
  });
  const resize = new ResizeObserver(mark);
  buttons.forEach(btn => resize.observe(btn));
  mark();
}

// Retarget an opening or closing disclosure from its current height on repeat input.
for (const details of $$('details')) {
  const full = $('.full', details);
  let anim;
  $('summary', details).addEventListener('click', event => {
    if (reduced.matches || !full.animate) return;
    event.preventDefault();
    const opening = !details.open || details.classList.contains('closing');
    const from = details.open ? full.getBoundingClientRect().height : 0;
    anim?.cancel();
    details.open = true;
    details.classList.toggle('closing', !opening);
    anim = full.animate([
      {height:from+'px', opacity:from ? 1 : 0},
      {height:(opening ? full.scrollHeight : 0)+'px', opacity:opening ? 1 : 0}
    ], {duration:opening ? 480 : 350,easing:'cubic-bezier(.22,.75,.24,1)'});
    anim.onfinish = () => {
      details.open = opening;
      details.classList.remove('closing');
      measure();
    };
  });
}

const reveal = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    const block = entry.target;
    block.classList.add('in');
    if (!reduced.matches) {
      const children = $$('.entry, .explain > *, .workflow li, .contact-link, .profile-layout > *',block);
      children.forEach((el,i) => el.animate([
        {opacity:.27, transform:'translateY(21px)'},
        {opacity:1, transform:'none'}
      ], {duration:680,delay:i*65,easing:'cubic-bezier(.22,.72,.15,1)',fill:'backwards'}));
    }
    reveal.unobserve(block);
  }
}, {rootMargin:'0px 0px -5% 0px'});
for (const block of $$('.catalog,.service,.graph,.profile,.workflow,.connect')) {
  if (block.classList.contains('graph')) block.classList.add('observing');
  reveal.observe(block);
}
